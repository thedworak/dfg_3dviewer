# Standalone conversion worker

Runs the existing model → glTF conversion + thumbnail-rendering pipeline
(`scripts/convert.py`, `scripts/render_thumbnails.py`, Blender, the Python converters)
in a container, behind a small HTTP API - no Drupal required.

This is additive: the Drupal-integrated path (`ConvertWorker` queue plugin →
`scripts/worker.py` → `drush` → `convert.py`) is untouched and keeps working
exactly as before for the existing instance. This worker is a second, generic
front door onto the same conversion scripts.

### Using this worker from the Drupal module

`ConvertProcessService` (used by the `ConvertWorker` queue plugin) can
optionally delegate conversion/rendering to this worker container instead of
running `scripts/convert.py`/`render_thumbnails.py` directly on the Drupal host - useful
when you don't want Blender installed next to Drupal. This is opt-in and
fully backward compatible:

- Default (`conversion_backend` unset or `local`): behaviour is unchanged -
  `ConvertProcessService` runs the local scripts exactly as before.
- Set `dfg_3dviewer_conversion_backend` to `docker` and
  `dfg_3dviewer_worker_url` to this worker's base URL (e.g. `http://worker:8080`
  on the same Docker network, or a remote `https://` URL) in the module's
  admin form (`/admin/config/.../dfg-3dviewer`, "Conversion backend" section)
  to have Drupal upload files to `POST /api/model/create`, poll
  `GET /api/model/status/<id>`, and download the resulting model/thumbnails
  back onto the Drupal filesystem at the same paths the local scripts would
  have produced. `ConvertWorker.php` and the entity field logic are
  unmodified either way - only where the actual Blender/Python work happens
  changes.
- With the `docker` backend, archive extraction (`zip`/`rar`/`tar`/`gz`/`xz`)
  also happens inside the worker container - Drupal uploads the raw archive
  as-is and never runs `ZipArchive` or `scripts/uncompress.py` locally, so no
  archive-tool dependencies (`unzip`, `unrar`, `7z`, `tar`) need to be
  installed next to Drupal. With the `local` backend, extraction still runs
  on the Drupal host exactly as before.
- This worker's pipeline always attempts thumbnail rendering (controlled
  server-side by `WORKER_SKIP_RENDER`, not per-request), so the "Lightweight"
  module setting simply causes Drupal to skip downloading/using the
  thumbnails rather than telling the worker not to render them.

## Run it

```bash
docker compose up --build
```

This starts:
- `worker` on `:8080` - the conversion API described below. Shared by all
  three viewer services below - there is only ever one worker.
- `viewer-test` on `:3000` - static `dist/test` build (`npm run build:test`).
- `viewer-dev` on `:3001` - static `dist/dev` build (`npm run build:dev`).
- `viewer-sandbox` on `:3002` - the same `dist/test` build as `viewer-test`,
  but with `viewer.sandboxMode` baked into its `viewer-settings.json` (see
  `Dockerfile.viewer`'s `SANDBOX_MODE` build arg), so it opens straight into
  the drag-and-drop upload mode (`viewer/sandbox.js`, normally reached via
  `?sandbox=1` on any build) without needing the query param.

Each viewer service is nginx fronting its static build, reverse-proxying
`/api/` and `/files/` to `worker` (see `docker/nginx.conf`). This keeps each
viewer and the API on the same origin, so `viewer/status-poller.js` and the
"Upload & convert" panel (`viewer/ui/upload-panel.js`) can use plain relative
`fetch()` calls - exactly like the existing Drupal integration does. To build
a `dist/prod` variant the same way, add a fourth service in
`docker-compose.yml` copying one of the existing `viewer-*` blocks with
`BUILD_TARGET: prod` and a free host port.

The worker's `:8080` port is still published directly too, for calling the
API from outside the viewer (curl, scripts, etc).

### Base image

The worker image is split in two so that code changes do not reinstall Blender:

- `worker/Dockerfile.base` - Ubuntu, system packages, Python libraries (trimesh, cascadio, ifcopenshell, py3dtiles, ...), Blender, gltfpack and PotreeConverter (built from source). Built by the `worker-base` service in `docker-compose.yml`, which is never started (`scale: 0`).
- `worker/Dockerfile` - `FROM worker-base` (the service's image, passed in through `additional_contexts`), adds only `scripts/` and `worker/*.py`.

`docker compose build` / `up --build` builds the base first. The first time that downloads Blender; afterwards every base layer comes from the local build cache, so a code change only rebuilds the thin worker layer. Editing `Dockerfile.base` invalidates just the layers from the edit onwards - no tags to bump.

- `.github/workflows/worker-base.yml` publishes the base to `ghcr.io/thedworak/dfg-3dviewer-worker-base:latest` with inline cache metadata whenever `Dockerfile.base` changes; compose uses it as `cache_from`, so machines without a local cache (GitHub runners, a new server) skip the Blender download too. Make the GHCR package public after its first publish (or log the machine in to `ghcr.io`); until then the base is simply built locally - a missing cache image is only a warning.
- `scripts/docker.py base` rebuilds the base from scratch (`--no-cache --pull`), e.g. to pick up Ubuntu security updates.
- By hand: `docker build -f worker/Dockerfile.base -t dfg-3dviewer-worker-base worker`, then `docker build -f worker/Dockerfile --build-context worker-base=docker-image://dfg-3dviewer-worker-base -t dfg-3dviewer-worker .`

### Exposing this on a real domain

`docker-compose.yml` only publishes plain host ports (`:3000`/`:3001`/`:3002`/`:8080`).
For a real deployment, put a host-level nginx (running directly on the
server, outside Docker - not the same file as `docker/nginx.conf` above,
which runs *inside* each viewer container) in front of it to terminate
HTTPS and route real (sub)domains to those ports, plus Drupal itself if it
runs on the same server. See
[`docker/host-nginx.example.conf`](../docker/host-nginx.example.conf) for a
ready-to-adjust template (separate `test.`/`dev.`/`sandbox.` subdomains,
Let's Encrypt/certbot-shaped HTTPS blocks, and a standard Drupal + PHP-FPM
block) - it has placeholders (`<MAIN_DOMAIN>`, the Drupal docroot, the
PHP-FPM socket) that need filling in for your actual server, and hasn't
been syntax-checked against a real nginx install (`nginx -t` before
reloading).

The template's `server` blocks each set `client_max_body_size 100M;` to
match `WORKER_MAX_UPLOAD_BYTES`'s default - but that's only in the example
file. If you copied an older version of it, or wrote your own host-level
config from scratch, check that directive is actually present: nginx's own
built-in default is just **1 MB**, so without it every upload above 1 MB is
rejected by your host nginx before the request ever reaches the containers
(`docker/nginx.conf`'s own `100m` and the worker's own limit never come into
play). Raise it in every `server` block that proxies to a viewer subdomain,
then `sudo nginx -t && sudo systemctl reload nginx`.

That template deliberately leaves the worker's `:8080` API off the public
domains - each viewer's own `docker/nginx.conf` already reverse-proxies
`/api/` and `/files/` to it, which is all a browser needs. Docker still
publishes `:8080` directly on the host's network interface either way
(`"8080:8080"` in `docker-compose.yml`), so it stays reachable from the
public internet on that raw port unless you also bind it to loopback via
`docker-compose.override.yml` (see
[`docker-compose.override.example.yml`](../docker-compose.override.example.yml)):

```yaml
services:
  worker:
    ports: !override
      - "127.0.0.1:8080:8080"
```

### Local overrides (ports, GPU, etc.)

For machine-specific tweaks - a different host port because `:3000` is
already taken, enabling GPU passthrough, or similar - don't edit
`docker-compose.yml` itself. Copy `docker-compose.override.example.yml` to
`docker-compose.override.yml` (gitignored) and uncomment/edit only the keys
you need:

```bash
cp docker-compose.override.example.yml docker-compose.override.yml
```

The example file is entirely commented out, so copying it as-is is a safe
no-op - `docker compose config` will just show the unchanged base file. To
actually override something, uncomment **both** the `services:` line and
the specific example block underneath it; a `services:` key left with
nothing but comments under it parses as empty/null, which Compose rejects
with `services must be a mapping` (a real error message you'll get if you
uncomment an example without also uncommenting the `services:` line above
it - easy to hit if only skimming the file).

`docker compose up`/`docker compose build` read and merge
`docker-compose.override.yml` on top of `docker-compose.yml` automatically,
no extra flags needed. This keeps `docker-compose.yml` itself untouched, so
pulling in upstream changes (new services, etc.) never conflicts with local
setup - only the specific keys you actually overrode in your local file
differ from the tracked one.

One gotcha worth knowing if you add your own overrides beyond the provided
examples: Compose's default merge behavior for list-valued keys (`ports`,
`volumes`, ...) is to **concatenate** the base file's list with the
override's, not replace it - overriding `ports: ["3010:3000"]` without
anything else would leave the service published on both `:3000` (from
`docker-compose.yml`) and `:3010`. Use the `!override` tag to replace
instead of merge (see the port-remap example in
`docker-compose.override.example.yml`) - this doesn't apply to
`environment`, which Compose treats as a key-value map even when written as
a list, so a repeated variable name there already overrides cleanly without
needing the tag.

## API

- `POST /api/model/create` - multipart upload, one file field (any name,
  first file part wins). Accepts, plus `.zip` archives containing one of them:
  - Blender importers via `scripts/convert.py`: `abc dae fbx obj ply stl wrl x3d usd usda usdc usdz ifc blend gml glb`
  - converted without Blender by `scripts/convert_mesh.py` (needs `cascadio`, `trimesh`, `networkx`, `openskp`, installed in the image): `step stp iges igs 3mf skp` (SketchUp, read by OpenSKP)
  - kept as uploaded and served as-is, no GLB and no thumbnails (the viewer loads them itself): `gltf 3ds pcd xyz amf kmz vox lwo`, Gaussian splats `spz splat ksplat sog rad` and a `.ply` of splats (`f_dc_0`/`scale_0`/`rot_0` vertex properties), audio files `wav wave bwf mp3 ogg oga opus flac m4a aac weba` (played and drawn as a spectrogram by the viewer, `docs/audio.md`), a single 2D image `jpg jpeg png webp avif gif bmp` (`docs/images.md`; a `.zip` of images is converted as a volume's slices)
  - `.one4d` containers (`docs/one-format.md`; `.one` too) are checked by `worker/one4d.py` - a ZIP whose first entry is `one.json`, a manifest of a version the server reads (0.2: ZIP64, over 4 GB), safe names, entries adding up to at most `WORKER_ONE4D_MAX_TOTAL_BYTES` (64 GiB), every file the manifest names present with the size and SHA-256 it gives - and refused with the reason when something is wrong (a damaged upload is not served); the manifest's `preview` becomes the main thumbnail (`_side45`) and its `views` the others (`_side0` … `_top`), and its `title`, `units` and `metadata` (creator, rights, date...) the model's metadata unless the upload's form gave some (`docs/one-format.md`, *In the repository*). Served as uploaded: the viewer reads the parts it needs by range
  - Gaussian splats (other than `.rad`) also get a level-of-detail tree, `<name>-lod.rad` next to the upload, built by Spark's `build-lod` (`worker/splats.py`, in the image); `modelUrl` points to it. Without `build-lod`, or when it fails, the upload is served as it is and the viewer builds the tree on loading. Uploads without a tree (from before `build-lod`, or where it failed) get one with `docker compose exec worker python3 /app/worker/server.py admin rebuild-splats`; `--force` rebuilds the existing trees too (new `build-lod` or `WORKER_SPLAT_LOD_ARGS`, cached copies purged from Cloudflare when `WORKER_PUBLIC_HOSTS` is set), job ids limit it to those jobs. No restart needed: the model list reads the jobs from disk
  - Gaussian splats in `.splat`, `.spz` or a 3DGS `.ply` also get a voxel volume of their surface, `<model>.light` next to the model served (e.g. `Angel-lod.rad.light`), built with numpy by `worker/splat_volume.py`: the viewer reads normals, occlusion and shadows from it when the splats are lit by the scene's lights (Lights > Gaussian splats). `admin rebuild-splats` builds the missing ones too, also without `build-lod`
  - image stacks - Leica `.lif`, TIFF / OME-TIFF / Zeiss LSM (`tif tiff lsm`, also a `.zip` of single-slice TIFFs), NRRD (`nrrd`, `nhdr` + its data file in a `.zip`), NIfTI (`nii`, `nii.gz` - a NIfTI, not an archive; `hdr` + its `.img` in a `.zip`, NIfTI or Analyze 7.5), MetaImage (`mha`, `mhd` + its data file in a `.zip`), MRC (`mrc`, `rec`, `ccp4`), Volume Graphics `vgi` and Nikon `xtekct` (each with its `.vol`, in a `.zip`), PNG / JPEG / BMP slices (a `.zip` of them) DICOM (a `.zip` of a series - files `.dcm` or without extension -, or one multi-frame `.dcm`), Zeiss `czi` (`czi.py`, pylibCZIrw: each scene that is a Z stack, mosaics composed, JPEG XR / zstd) and Imaris `ims` (`ims.py`, HDF5 through h5py: resolution level 0, the padding cut off): every Z stack becomes a volume, `modelUrl` ends in `volume/<name>.dfgvol` - see "Image stacks (volumes)" below. In an archive with a model, a TIFF is a texture: it is taken as a stack only when nothing else is there
  - point clouds converted to a streamed octree (`modelUrl` ends in `tiles/<name>/metadata.json` for Potree 2, `tiles/<name>/tileset.json` for 3D Tiles), no thumbnails: `las laz e57`, and a `ply` without faces - see "Point clouds" below

  Returns:
  ```json
  { "entity_id": "<job id>", "status": "started" }
  ```
- `GET /api/model/status/<id>` - matches the field names returned by
  `src/Controller/ModelController.php::status()` (`progress`, `status`,
  `message`), plus `modelUrl` / `imageUrls` once the job reaches `ready`:
  ```json
  {
    "progress": 100,
    "status": "ready",
    "message": "Conversion finished",
    "modelUrl": "/files/<id>/gltf/model.glb",
    "imageUrls": ["/files/<id>/views/model_side45.png", "..."]
  }
  ```
  `status` values follow the same vocabulary `viewer/status-poller.js`
  already knows how to render: `queued` (waiting for a free conversion
  slot), `preparing`, `processing`, `rendering`, `ready`, `failed`.
  While a point cloud is converted, `previewUrl` points at its quick preview
  (`/files/<id>/tiles/<name>.preview.las`) as soon as that exists - see
  "Point clouds" below; `null` otherwise.
  `validation` is the summary of the model's validation report once it
  exists (`{"status": "ok"|"warning"|"error", "errors", "warnings",
  "validator"}`), `null` otherwise - see "Model validation" below. The same
  summary is on every job of `GET /api/jobs`.
- `GET /api/model/validation/<id>` - the job's full `validation.json`; 404
  for formats that are not validated and for jobs from before validation.
- `POST /api/model/create-from-url` - JSON `{"url": "https://.../model.glb"}`:
  the worker downloads the file (`remote_fetch.py`) and converts it like an
  upload (same formats, `WORKER_MAX_UPLOAD_BYTES`, limits and login). Only
  http(s) links to public addresses (private, loopback and link-local ones
  are refused, also after redirects, and the connection is pinned to the
  checked address); at most 5 redirects and 80 s, so proxies in front need a
  read timeout above that (`docker/nginx.conf` sets 120 s for this path).
- `POST /api/model/thumbnail` - the viewer's "Render preview" (the old
  `/api/editor/upload-thumbnail`, the Drupal module's route, still works): a
  multipart form with `path` (the model's folder, `/files/<id>/...`),
  `filename` (the model's name without extension) and a PNG in `data`, saved
  as `views/<filename>_side45.png` next to the model - the same file the
  Blender render and Drupal's `ThumbnailUploadController` write. Needs the
  rights of `DELETE /api/jobs/<id>` (with accounts on: the uploader or an
  admin).
- `POST /api/manifests/<name>/thumbnails` - "Generate thumbnails" and
  "Change main thumbnail" for one of the viewer's own AIM3D manifests
  (`manifests/<name>.json`): admins only. A multipart form with `manifest`
  (the manifest, JSON), `baseUrl` (where the client reaches
  `/api/manifests/<name>/`) and a PNG per view (`side0`..`side315`, `top`).
  The images and the manifest with them in `AIM3DViewer.thumbnails` are
  kept in `<jobs dir>/.manifests/<name>/` (`worker/manifests.py`) - the
  bundled manifests belong to the viewer image and are replaced on every
  deployment. `GET /api/manifests/<name>.json` serves that copy, which the
  viewer loads instead of the bundled one; `GET /api/manifests/<name>/<file>.png`
  the images.
- `POST /api/model/settings` - the viewer's "Save settings" (File menu): JSON
  `{"path": "/files/<id>/...", "filename": "<the model's file>", "content": {...}}`,
  saved as `metadata/<filename>_viewer.json` next to the model (position,
  rotation, scale, camera, lights, background, annotations) - the file and
  place of Drupal's `SaveMetadataController`. The viewer reads it back when
  the model opens; served with `Cache-Control: no-cache`, as it is rewritten
  in place. Same rights as the thumbnails.
- `POST /api/geo/places` - JSON `{"text": "Zamek w Malborku, XIV w."}`: the
  places the text names, found offline in GeoNames (`worker/geonames.py`),
  for the viewer's suggested scene - `{"places": [{"name", "country",
  "latitude", "longitude", "population", "timezone", "matched",
  "confidence"}]}`, most sure first, at most 3. `GET /api/geo/config` says
  whether it is on (`state`: `ready`, `building` while the index is built,
  `off`, `error`); off, the POST answers 404 (`503` while building). Open
  to everyone (nothing leaves the server, no key). See "Place search" below.
- `POST /api/live/<session>/join`, `POST /api/live/<session>`,
  `GET /api/live/<session>?since=<version>&roster=<n>&client=<id>&wait=<seconds>`,
  `POST /api/live/<session>/manage` and `GET /api/live/mine` - shared live
  sessions between viewers (`worker/live_sessions.py`, the viewer's File >
  Live link).
  - **join** `{"client": "<id>", "nick": "<name>", "hostKey"?, "title"?, "passcode"?}`:
    a viewer comes in under a nickname (required, at most 40 characters).
    The first one in a session that does not exist starts it and is its
    host: the answer carries the session's `hostKey` (kept by that browser);
    a signed-in host is the host from any device. A name already used by
    someone present gets a number ("Anna (2)"). Answered with `{"status":
    "active" | "pending", "host", "you" (the public id the others know this
    viewer by), "nick" (as the others see it), "peers", "pending", "approval", "closed", "roster",
    "members", "lead", "canLead"}`; `410` when the session is closed, `403`
    for someone the host did not let in, `401` with `"passcode": true`
    (`"wrong": true`) when the host asks for a passcode, `429` (with
    `Retry-After`) after 120 joins a minute from one address, 20 wrong
    passcodes in 10 minutes for one session, or with 50 people waiting.
  - **publish** `{"client", "state": {...}}` (at most 64 KB; the worker does
    not read the state): active members only, not while closed, and in a
    presentation only those who may lead (`403` with `"lead": "host"`).
  - **wait** (the GET) is a long poll, answered as soon as a state newer than
    `since` is there (with `state` and `sender`), the people changed since
    `roster`, or after `wait` seconds (at most 25). A member who is let in
    sees the active people (`members`: `id`, `nick`, `status`, `host`), the
    host also those waiting. `403` with `"rejoin": true` when the worker
    does not know the viewer (it started again): the viewer joins again.
  - **manage** `{"action": "approve" | "reject" | "close" | "reopen" |
    "approval" | "lead" | "grant" | "passcode" | "title" | "forget",
    "target"?, "approval"?: "auto" | "manual", "value"?, "hostKey"?}`: the
    host's (the key, or the signed-in owner). In `manual` mode new people
    wait until they are let in; back to `auto`, those waiting come in.
    `reject` in `auto` mode turns it to `manual` (the one sent away would
    otherwise come straight back with a new viewer). `lead` `"host"` makes a
    presentation (`"all"` ends it), `grant` lets `target` lead too (`value`
    true/false), `passcode` sets one (`value`, 4-64 characters, kept as a
    PBKDF2 hash; `""` removes it). `title` and `forget` (out of the history,
    the room goes on with nobody's name on it) are the signed-in owner's.
  - **mine**: a signed-in host's sessions, the one used last first: `id`,
    `title`, `createdAt`, `lastActiveAt`, `closed`, `approval`, `lead`,
    `passcode` (whether one is asked),
    `participants` (everyone let in so far), `peak` (most at once), `active`
    and `pending` now. `401` signed out; `{"sessions": [], "accounts": false}`
    with accounts off.

  The states are kept in memory, at most 2000 sessions, each forgotten two
  hours after its last use. What a signed-in host's history needs is kept in
  `JOBS_DIR/.live/sessions.json` (the last 100 sessions per account: the id,
  the title, dates, settings, counts and the public ids counted - never a
  state or a nickname); such a session comes back after a restart, closed
  or not. The session's id (8 to 64 letters, digits, `-` or `_`) is its
  key: whoever has it can ask to join. A reverse proxy in front must wait
  longer than the long poll (the examples in `docker/` wait 100 s and more).
- `GET /files/<id>/...` - serves the converted model and rendered thumbnails.

## Configuration

Set via environment variables on the `worker` container (see
`worker/Dockerfile.base` for defaults):

| Variable                  | Default        | Meaning                                   |
|----------------------------|----------------|--------------------------------------------|
| `WORKER_PORT`              | `8080`         | HTTP listen port                          |
| `WORKER_JOBS_DIR`          | `/data/jobs`   | Where uploads/outputs are stored          |
| `WORKER_SKIP_RENDER`       | `false`        | Skip Blender thumbnail rendering          |
| `WORKER_MAX_UPLOAD_BYTES`  | `104857600`    | Upload size cap (100 MB); larger uploads get HTTP 413 |
| `WORKER_UPLOAD_CHUNK_BYTES` | `16777216`  | Piece size of an upload sent in pieces (16 MB): the viewer sends files this way (`/api/model/upload/start`, `PUT /api/model/upload/<id>?offset=N`, `.../finish`), so Cloudflare's 100 MB request limit (Free and Pro) does not cap uploads; keep it well below that. Unfinished uploads are deleted after a day |
| `WORKER_LIMIT_UPLOADS_PER_HOUR` / `_PER_DAY` | `20` / `100` | Uploads per account (per client IP with accounts off) in a rolling hour/day; HTTP 429 |
| `WORKER_LIMIT_STORAGE_MB`  | `0`            | Disk space an account's models may use (0 = unlimited); HTTP 507 |
| `WORKER_LIMIT_MAX_MODELS`  | `0`            | Models an account may own (0 = unlimited); HTTP 507 |
| `WORKER_LIMIT_CONCURRENT_JOBS` | `1`        | Uploads of one account/IP queued or converting at once; HTTP 429 |
| `WORKER_MAX_CONCURRENT_CONVERSIONS` | `2`   | Conversions running at once for everyone; further jobs wait as `queued` (0 = unlimited) |
| `WORKER_TRUSTED_PROXIES`   | `1`            | Reverse proxies appending to `X-Forwarded-For` (used for the client IP); `0` ignores the header |
| `CF_API_TOKEN`, `CF_ZONE_ID` | not set      | Cloudflare token (Zone > Cache Purge) and zone: deleting a model and re-rendering a thumbnail purge their cached copies (`cloudflare.py`); off when unset |
| `WORKER_PUBLIC_HOSTS`      | request host   | Viewer hostnames, comma-separated, purged for every one of them |
| `WORKER_AUTH_MODE`         | `off`          | `off` (open, as before) or `required` (upload/delete need a login) |
| `WORKER_AUTH_REGISTRATION` | `approval`     | `open` (instantly active), `approval` (admin must approve), `closed` |
| `WORKER_ADMIN_USER` / `WORKER_ADMIN_PASSWORD` | unset | Creates/resets an admin account on start (password >= 8 chars) |
| `WORKER_SMTP_HOST` (+ `_PORT`, `_SECURITY` = `starttls`\|`ssl`\|`none`, `_USER`, `_PASSWORD`, `_FROM`) | unset | Sends an email to a user when an admin approves their pending account, and password reset links; mail is off without the host |
| `WORKER_PUBLIC_URL`        | unset          | Viewer address included in those emails; *Forgot password?* is offered only with it (and SMTP) set |
| `WORKER_REPORTS_EMAIL`     | unset          | Moderators mailed about each reported model (comma-separated; needs `WORKER_SMTP_*`) |
| `WORKER_SIGNUP_EMAIL`      | admins' addresses | Who gets the administrators' mail - a new account, the digest, the disk filling up (comma-separated; `off` = nobody; needs `WORKER_SMTP_*`). Unset: every active admin account with an email address |
| `WORKER_SIGNUP_NOTIFY`     | `each`         | `each`: a mail per new account; `off`: new accounts only in the digest |
| `WORKER_ADMIN_DIGEST`      | `off`          | `daily` or `weekly` (Mondays): a summary mail to the administrators - new accounts, those waiting, models uploaded and failed, open reports, the disk (`worker/admin_watch.py`) |
| `WORKER_ADMIN_DIGEST_HOUR` | `8`            | The hour (server's local time) from which the digest is sent |
| `WORKER_ADMIN_2FA`         | `required`     | The admin pages (`/api/admin/*`) ask an administrator for a code from an authenticator app (TOTP) besides the password; `off` = only the password |
| `WORKER_ADMIN_2FA_TTL`     | `43200`        | Seconds a code counts for before the admin pages ask again (12 hours) |
| `WORKER_ADMIN_2FA_REMEMBER_DAYS` | `30` | "Remember this device" under the code: that many days the device is not asked for one again; `0` = not offered |
| `WORKER_ADMIN_2FA_ISSUER`  | `ExPlora4D`    | The name the authenticator app shows next to the codes |
| `WORKER_TURNSTILE_SITE_KEY` / `WORKER_TURNSTILE_SECRET` | unset | Cloudflare Turnstile keys: with both set, logging in, registering, a password reset and an administrator's code need a passed check (`worker/turnstile.py`) |
| `WORKER_TURNSTILE_PROTECT` | `login,register,forgot-password,2fa` | Which of those ask for it |
| `WORKER_DISK_WARN_PERCENT` | `85`           | The jobs volume this full: a warning on the admin pages and a mail to the administrators (again a day later while it stays above); `0` = off |
| `WORKER_REPORT_HIDE_THRESHOLD` | `3`        | A model reported by this many different people leaves the list for everyone but its owner and admins until an admin decides; `0` = never |
| `WORKER_AUTH_SECRET`       | generated      | Session-signing key; otherwise generated once into the volume |
| `WORKER_AUTH_SESSION_TTL`  | `604800`       | Login lifetime in seconds (7 days)        |
| `WORKER_CONVERT_TIMEOUT`   | `1800`         | Seconds before a convert.py call is killed|
| `WORKER_RENDER_TIMEOUT`    | `900`          | Seconds before a render_thumbnails.py call is killed |
| `WORKER_RENDER_DEVICE`     | `CPU`          | `CPU`, `GPU`, or `AUTO` - see below       |
| `WORKER_POINTCLOUD_JOBS`   | CPUs (max 8)   | Parallel py3dtiles workers for point clouds (PotreeConverter uses all cores) |
| `WORKER_POINTCLOUD_TIMEOUT` | `3600`        | Seconds before a point cloud conversion is killed |
| `WORKER_POINTCLOUD_PREVIEW_POINTS` | `1000000` | Points in a point cloud's quick preview; `0` disables it |
| `WORKER_POINTCLOUD_FORMAT` | `auto`          | `potree` (PotreeConverter), `3dtiles` (py3dtiles) or `auto`: Potree when installed |
| `WORKER_POINTCLOUD_CLASSIFY` | `off`         | Classify points before tiling (ground, vegetation, buildings, noise): `auto` (clouds without classes), `always`; Potree output only - see `worker/classify.py` and `docs/ai.md` |
| `WORKER_POINTCLOUD_CLASSIFIER` | `geometric` | `geometric` (built-in rules) or `command` (`WORKER_POINTCLOUD_CLASSIFIER_CMD` with `{input}` `{output}`, e.g. a trained model) |
| `WORKER_AI_ENABLED`        | `false`         | AI assistance through the Claude API (needs `ANTHROPIC_API_KEY`), see `docs/ai.md` |
| `WORKER_POTREE_CONVERTER`  | `PotreeConverter` | PotreeConverter executable (name on `PATH` or a path) |
| `WORKER_SPLAT_LOD`         | `auto`          | `auto`: Gaussian splats become a `.rad` level-of-detail file when `build-lod` is installed; `off`: kept as uploaded |
| `WORKER_SPLAT_LOD_BIN`     | `build-lod`     | Spark's build-lod executable (name on `PATH` or a path) |
| `WORKER_SPLAT_LOD_ARGS`    | `--quality`     | build-lod options, e.g. `--quality --max-sh=1` for smaller files without the higher spherical harmonics |
| `WORKER_SPLAT_LOD_TIMEOUT` | `1800`          | seconds per splat conversion |
| `WORKER_SPLAT_VOLUME`      | `auto`          | `auto`: splats get a surface volume for lighting (`<model>.light`); `off`: none |
| `WORKER_SPLAT_VOLUME_RES`  | `128`           | voxels along the longest side of that volume (about 2-5 MB at 128) |
| `WORKER_GZIP_MAX_BYTES`    | `268435456`    | Largest file served gzip-compressed (`static_files.py`); `0` turns compression off |
| `WORKER_VALIDATE`          | `true`         | Write `validation.json` for GLB/glTF models (see "Model validation") |
| `WORKER_GLTF_VALIDATOR_BIN` | `gltf_validator` | Khronos glTF-Validator executable (in the image); without it the report has no spec check |
| `WORKER_VALIDATE_TIMEOUT`  | `300`          | Seconds before a validator run is killed  |
| `WORKER_OPTIMIZE`          | `auto`         | gltfpack step (see "GLB optimization"): `auto` = on when `gltfpack` is installed (it is in the image), `true`, `false` |
| `WORKER_TEXTURE_FORMAT`    | `ktx2`         | `ktx2` (Basis Universal), `webp` or `keep` |
| `WORKER_GLTFPACK_JOBS`     | one per CPU    | Textures gltfpack encodes at once; each can take a few GB for a large texture. A run killed for lack of memory is tried again with `1`; set it lower on a machine with little memory |
| `WORKER_PREVIEW_RATIO`     | `0.1`          | Triangle ratio of the progressive-loading preview; `0` disables previews |
| `WORKER_PREVIEW_TEXTURE_SIZE` / `_MAX_ERROR` / `_MIN_BYTES` | `512` / `0.05` / `2097152` | Preview texture limit (px), allowed simplification error, and the optimized model size below which no preview is made |
| `WORKER_ONE4D`             | `auto`         | `.one4d` step (see "Levels of detail in a .one4d"): `auto` = on when Node.js and `scripts/one-refine.mjs` are there (they are in the image), `true`, `false` |
| `WORKER_ONE4D_CLUSTERS_ABOVE` | `1000000`   | Triangles from which the `.one4d` holds meshlets (streamed by the camera) instead of a refinement of the whole model; `0` = always |
| `WORKER_ONE4D_MIN_BYTES` / `_TIMEOUT` / `_MEMORY_MB` | `1048576` / `1800` / `8192` | Served GLB size below which no `.one4d` is written, seconds per run, Node.js heap limit |
| `WORKER_NODE_BIN`          | `node`         | Node.js executable |

`SPATH` and `BLENDER_BIN` are set in the image itself (`/app`, `blender`) -
you don't need `scripts/.env` inside the container.

### Accounts (optional)

With `WORKER_AUTH_MODE=required`, uploading and deleting need a logged-in account, so you can see who uploads what. Browsing and serving finished models (`/api/jobs`, `/files/...`) stays public, so shared links keep working.

- Set the variables in a `.env` next to `docker-compose.yml` (e.g. `WORKER_AUTH_MODE=required`, `WORKER_ADMIN_USER=you`, `WORKER_ADMIN_PASSWORD=...`), then recreate the worker.
- Visitors register in the viewer's upload panel. With the default `approval` registration, new accounts stay *pending* until you approve them.
- Endpoints: `GET /api/auth/config`, `GET /api/auth/me`, `POST /api/auth/register|login|logout` (JSON `{username, password}`; the session is an HttpOnly, SameSite=Lax cookie, `Secure` when the proxy sends `X-Forwarded-Proto: https`). An app build runs on another origin and never gets that cookie: it logs in with `{"session": "token"}`, gets the same signed token back in the response (`token`) and sends it as `Authorization: Bearer <token>`. A failed login says `Unknown username.` or `Invalid password.`; five failed logins lock a username for five minutes.
- **Changing a password:** `POST /api/auth/change-password` with `{"currentPassword": "...", "password": "..."}` as the signed-in account. The current password is checked like a login (same lockout). Every session started before the change ends; the answer carries a new one (cookie, and `token` with `"session": "token"`). In the viewer: *Change password* in the account panel. The bootstrap admin (`WORKER_ADMIN_USER`/`PASSWORD`) gets the password from the environment back at each start.
- **Forgot password:** `POST /api/auth/forgot-password` with `{"identifier": "<username or email>"}` mails a link (`WORKER_PUBLIC_URL/?resetPassword=<token>`) to the address of an active account - at most one per account every five minutes; the answer is the same whether the account exists or not. It needs `WORKER_SMTP_*` and `WORKER_PUBLIC_URL` (404 otherwise; `GET /api/auth/config` reports `passwordReset`). The viewer opens the link as a form for the new password, sent with `POST /api/auth/reset-password` `{"token", "password"}`. The token is signed, works for an hour, and only until the password changes (it carries a fingerprint of the old hash), so it is single-use and nothing is stored for it; resetting ends every session of the account.
- **Deleting one's own account:** `POST /api/auth/delete-account` with `{"password": "..."}` as the signed-in account (cookie or Bearer token). It deletes the account, every model it uploaded (with their Cloudflare copies), the app purchase linked to it (and, with the app's entitlements module, its customer record at the purchase service), and its name in the reports it sent - at once, as the App Store requires (guideline 5.1.1(v)). The password is checked like a login (five failures lock it for five minutes); the last active admin cannot delete itself (409). The viewer offers it as *Delete account and data* in the account panel and the app's plans panel. A subscription is not cancelled: it belongs to the store account that bought it.
- **Reporting models** (`worker/reports.py`, App Store guideline 1.2): anyone who sees a model in the list can report it, `POST /api/jobs/<id>/report` with `{"reason": "offensive"|"sexual"|"violence"|"hate"|"copyright"|"spam"|"other", "details": "..."}` (20 reports an hour per account, app user or IP; the same reporter reporting the same model again updates their report). Reports are stored in `.reports/reports.json` on the jobs volume, mailed to `WORKER_REPORTS_EMAIL` and listed for admins on `/exadmin/#reports` (`GET /api/admin/reports`), where `POST /api/admin/reports/<id>` with `{"action": "dismiss"|"remove-model"|"disable-user"}` closes every open report of that model. A model reported by `WORKER_REPORT_HIDE_THRESHOLD` people is left out of `GET /api/jobs` for everyone but its owner and admins (`underReview: true`) until then. Blocking a user is done in the viewer, on the device (`viewer/blocked-users.js`): their models are no longer listed there.
- Every upload records its account, original filename and size in `<job>/owner.json`. Users can delete only their own uploads; admins can delete any. Jobs from before accounts were enabled are admin-only.
- **New accounts** are mailed to the administrators (`WORKER_SIGNUP_EMAIL`, by default the addresses of the admin accounts): who registered, their address and whether the account waits for approval, with a link to `/exadmin/#users`.
- **Two-step verification for the admin pages** (`WORKER_ADMIN_2FA`, `worker/totp.py`): on the first visit an administrator scans a QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, Aegis, 1Password...), confirms it with a code and gets 8 one-time recovery codes; afterwards every `/api/admin/*` request needs a session that gave a code within `WORKER_ADMIN_2FA_TTL` (`POST /api/auth/2fa/setup`, `/enable {code}`, `/verify {code}`; otherwise 403 with `code: 2fa_setup_required` or `2fa_required`). A code is good once; 5 wrong ones lock it for 5 minutes. **Remember this device** (on by default under the code, `{"remember": true}`): the device gets a signed token of its own - an HttpOnly `SameSite=Strict` cookie, in the app the `X-Admin-Device` header - and is not asked for a code for `WORKER_ADMIN_2FA_REMEMBER_DAYS` (the password login is still needed); setting the authenticator app up again, a reset, or *Forget remembered devices* in the admin pages' header (`POST /api/auth/2fa/forget-devices`) ends it for every remembered device of the account. A lost phone: another admin resets it (Users, `POST /api/admin/users/<u>/2fa-reset`) or `admin 2fa-reset <user>` on the server. The viewer itself (uploads, deleting, example thumbnails) does not ask for it.
- **Cloudflare Turnstile** (`WORKER_TURNSTILE_*`, `worker/turnstile.py`, `viewer/turnstile.js`): `GET /api/auth/config` names the site key and the protected actions (`turnstile: {siteKey, actions}`); the login and registration form, *Forgot password?*, the app's plan login and the admin pages' login and code show the widget and send its token as `turnstileToken`, which the worker checks with Cloudflare's siteverify (with the client's IP) before anything else - so a wrong password from a script counts towards no lockout. Missing or refused: 403 `turnstile_failed`; Cloudflare unreachable: 503 (the action waits rather than opens). In the Cloudflare dashboard, add the viewer's hostnames to the widget (and, for the app, what its WebView reports - check on a device).
- **The admin pages in the app**: the app carries them and shows them over the viewer to an administrator (the account bar's button), for the repository it is connected to, with its own session (Bearer token) - the same second step included.
- **The admin pages** (`/exadmin/`): the navigation shows what waits - `!` at Users while accounts wait for approval, the number of open reports, `!` at Statistics when the disk is nearly full (`GET /api/admin/summary`).
- **Users**: tabs Active / Waiting / Disabled with their counts, a search by name or e-mail, each row folded to its name and actions until "Details". An account waiting for approval can be approved or **rejected with a reason** - `POST /api/admin/users/<u>/reject` `{"reason": "..."}` deletes it and mails the reason to its owner (only for accounts still waiting, else 409); several at once with the checkboxes. Each account shows when it was **last active** (`lastLoginAt`, `lastSeenAt` in `users.json`, the latter written at most every 15 minutes), also as a sort.
- **Models** (`/exadmin/#models`, `GET /api/admin/models`): every uploaded model with its owner, format, uploaded size and space on disk, state (ready, converting, conversion failed - its reason kept in `<job>/failed.json` - or incomplete), visibility and reports; filtered, sorted, opened in the viewer, made private or public, deleted. Above them the conversions running or queued now, refreshed every few seconds.
- **History** (`/exadmin/#history`, `GET /api/admin/audit?limit=&before=&admin=&action=`, `worker/audit.py`): what the administrators did and when - accounts approved, rejected, disabled, promoted, demoted, deleted, plans and limits changed, models edited, deleted or hidden by an admin, reports decided - also from the command line (`admin audit [count]`). Kept in `.audit/log.jsonl` on the jobs volume.
- **Statistics** on `/exadmin/#stats` (`GET /api/admin/stats`, admins): the number of accounts over time and new ones, accounts active in the last 7 and 30 days, by role, plan and status, the models uploaded and their size, failed conversions, models by format, how full the disk is and the accounts using the most space - per day over 30 or 90 days, per week over 12 months, per month since the start - with each chart's numbers as a table and the period's numbers as a CSV file. The endpoint sends no addresses, and names only of the ten accounts using the most space.
- Admins can correct who uploaded a model and when: on the admin pages, `/exadmin/` ("Edit" next to a model), or `POST /api/admin/jobs/<id>` with `{"owner": "alice", "createdAt": 1767225600}` (`owner: null` = no owner; `createdAt` in Unix seconds). It rewrites `<job>/owner.json`, so storage quotas move with the owner.
- Supervise from the command line (there is deliberately no admin HTTP API):

```bash
docker compose exec worker python3 /app/worker/server.py admin users
docker compose exec worker python3 /app/worker/server.py admin uploads
docker compose exec worker python3 /app/worker/server.py admin approve alice
docker compose exec worker python3 /app/worker/server.py admin reports          # open reports ("all" for every one)
docker compose exec worker python3 /app/worker/server.py admin report <id> remove-model
# also: disable <user>, promote <user>, demote <user>, delete-user <user>
docker compose exec worker python3 /app/worker/server.py admin plan alice business 30   # grant Business for 30 days
docker compose exec worker python3 /app/worker/server.py admin plan acme enterprise      # grant Enterprise, no end
docker compose exec worker python3 /app/worker/server.py admin plan alice purchase      # drop the grant
docker compose exec worker python3 /app/worker/server.py admin rebuild-splats          # .rad for splat uploads without one (--force: all)
# a file too large for the proxies (Cloudflare lets 100 MB through on Free/Pro): copy it in, convert it
docker compose cp model.zip worker:/tmp/model.zip
docker compose exec worker python3 /app/worker/server.py admin import /tmp/model.zip --user alice
docker compose exec worker rm /tmp/model.zip
```

The viewer-side switch lives in the AIM3D manifest (`AIM3DViewer.viewer.auth`, see `viewer/manifesto/AIM3DViewer-schema.md`), but that only controls whether the login UI is shown - **the worker setting is what actually enforces access**, because a manifest is client-side data.

### GLB optimization and progressive loading

After conversion, `worker/optimize.py` runs [gltfpack](https://github.com/zeux/meshoptimizer) on the GLB: Meshopt-compressed geometry (`EXT_meshopt_compression`) and KTX2/Basis textures (`KHR_texture_basisu`), which the viewer decodes. For models of at least 2 MB it also writes `<name>.preview.glb` next to the model (about 10% of the triangles, textures of at most 512 px). The viewer shows that preview first and swaps in the full model once it has downloaded.

- Named nodes, materials and extras are kept (`-kn -km -ke`) so IFC element nodes and the scene hierarchy survive; positions and UVs stay floating point (`-vpf -vtf`).
- gltfpack cannot read Draco, so with optimization on, Blender exports without Draco. A Draco GLB uploaded as-is is served unchanged. On any gltfpack failure the unoptimized GLB is served as before.
- Only new conversions are optimized. Annotations store face indices, which gltfpack reorders, so do not re-run it on models that already have annotations.
- Standalone use, e.g. from the Drupal pipeline: `python3 worker/optimize.py model.glb --preview` (needs `gltfpack` on `PATH` or `WORKER_GLTFPACK_BIN`).
- Example: a 40.6 MB photogrammetry GLB became 6.7 MB, with a 1.4 MB preview, in about 6 s.

### Levels of detail in a .one4d

After the optimization, `worker/one4d_build.py` runs `scripts/one-refine.mjs` on the served GLB and writes `<name>.levels.one4d` next to it (a name of its own: a `.one4d` made by hand next to a GLB is not taken for it) ([docs/one-format.md](../docs/one-format.md), "Levels that refine" and "Meshlets"). The viewer looks for it first and opens it instead of the GLB and its preview: a coarse level (about 5% of the triangles, small textures) on screen at once, then the rest of the model - never downloaded twice.

- Up to `WORKER_ONE4D_CLUSTERS_ABOVE` triangles (1 million): a refinement (`.oneref`) that grows the coarse level into the full model. The faces keep their order, so annotations stay where they are. The Pagoda (3.3 MB as gltfpack's GLB): a 3.1 MB `.one4d` with a 0.5 MB coarse level.
- From there on: meshlets (`.onemesh`), read by range as the camera needs them - of a 2-million-triangle terrain about 1-3 MB, not the whole file (its vertices quantized: positions 16-bit, normals 8-bit octahedral). Annotations work on them: the `.onemesh` keeps which cluster holds each face of the full mesh, so annotations made on the GLB find their faces, and a click picks a face of the full mesh.
- Best effort: on a failure (logged) only the GLB is served, as before. Every model served as a GLB gets one (whatever it was uploaded as), unless the GLB is under 1 MB.
- The GLB stays the model: downloads, the repository's files and the Drupal pipeline use it. The `.one4d` adds about the GLB's size again to the job's storage (meshlets: two to three times it).
- For models uploaded before: `python3 worker/one4d_build.py --jobs /data/jobs` (in the container: `docker compose exec worker python3 /app/worker/one4d_build.py --jobs /data/jobs`) writes the missing ones; `--again` rewrites all. One model: `python3 worker/one4d_build.py model.glb`.

### Model validation

Every GLB/glTF model - converted, uploaded as GLB, or an uploaded `.gltf` with its files - is checked by `worker/validate.py`, which writes `<job>/validation.json` (served by `GET /api/model/validation/<id>`, not under `/files/`):

- `validator` - [Khronos glTF-Validator](https://github.com/KhronosGroup/glTF-Validator): spec conformance of the JSON, buffers and images. Issues are grouped by code (`code`, `level` = `error`/`warning`/`info`/`hint`, `count`, the first `message` and up to five JSON pointers). KTX2/WebP images, which the viewer decodes, are reported as info rather than warnings.
- `stats` - triangles, vertices, draw calls, materials, images and the largest texture size, animations, skins, morph targets, extensions.
- `bounds` - world-space bounding box of the default scene in metres (`min`, `max`, `size`).
- `checks` - the worker's own heuristics: no meshes (error), a model above 10 km (warning) or 1 km (info) across, or below 1 mm (wrong export units), above 10 M (warning) or 2 M (info) triangles, textures above 8192 px (warning) or 4096 px (info).
- `status` - `error` if the validator or a check found an error, `warning` for warnings, else `ok`; `summary` has the counts.

The source model is checked, before gltfpack: its Meshopt/KTX2 output is generated by the worker and the validator cannot look into those extensions. Validation never fails a job; with errors the status message says so (`Conversion finished - validation found 1 error(s)`). Point clouds, splats and the other viewer-native formats are not validated. Jobs converted before this have no report; `python3 worker/validate.py <model> <job>/validation.json` writes one (it also works standalone and prints the report).

### Place search

The viewer's suggested scene (Look > Suggested scene, `docs/ai.md`) puts the sun where the object stands. Where the manifest sets no place, it sends the texts it has (file name, metadata, manifest labels) to `POST /api/geo/places`, and `worker/geonames.py` finds the towns they name in a [GeoNames](https://www.geonames.org) dump (CC BY 4.0): offline, from a SQLite index.

- The image downloads `cities500` (every place of 500 people or more, about 200 000) and builds the index at build time; the build arg `GEONAMES_DATASET` picks another dump (`cities1000`, `cities15000`, a country such as `PL`, `allCountries` with castles and sites; empty: none). A failed download leaves the search off rather than failing the build.
- `WORKER_GEONAMES` - the dump files, comma-separated (`.txt` or `.zip`); empty turns the search off. `WORKER_GEONAMES_DB` - the index (default: next to the first file, else `<jobs dir>/.geonames.sqlite`). A missing or outdated index is built in the background on start (`state: building`), or by hand: `python3 worker/geonames.py build`; `python3 worker/geonames.py find "w Malborku"` tries a text.
- Matching: names without diacritics, with the alternate names in Latin script (Krakau, Cracow), Polish and German case endings stripped on both sides (`w Malborku`, `w Krakowie`, `pod Łęczycą`). A name counts when written with a capital; a short or common word (Zamek, Castle) only after a preposition (`w`, `in`, `bei`, `near`...), a single word otherwise only for a town (2 000 people; 5 000 at the start of a sentence, with a lower confidence). The larger place of a name wins, and one in a country the text names; places of the same name in other countries lower the confidence.

### Point clouds

`worker/pointcloud.py` turns LAS, LAZ, E57 and face-less PLY uploads into a level-of-detail octree that the viewer streams node by node (`viewer/tiles.js`) - only the points the current view needs are downloaded. Two output formats (`WORKER_POINTCLOUD_FORMAT`):

| | Potree 2 (default in the image) | 3D Tiles |
| --- | --- | --- |
| Converter | [PotreeConverter](https://github.com/potree/PotreeConverter) 2.1.1 (C++, built in `Dockerfile.base`) | [py3dtiles](https://py3dtiles.org) |
| Output | `tiles/<name>/metadata.json`, `hierarchy.bin`, `octree.bin` - three files | `tiles/<name>/tileset.json` + one `.pnts` per node |
| Kept per point | position, colour, intensity, classification, returns, point source | position, colour |
| Viewer reads | `octree.bin` by HTTP range requests | one file per node |
| Example (100 000 points) | about 1 s | about 2 s for 600 000 |

`auto` (default) uses PotreeConverter when it is installed and falls back to py3dtiles otherwise. Three files instead of thousands keep the file system and backups light, and the viewer's point cloud panel can colour Potree clouds by intensity and classification too.

- Inputs: PotreeConverter reads LAS and LAZ itself; for py3dtiles LAZ is decompressed with `laspy` + `lazrs` first (py3dtiles would need the external LAStools `laszip`). E57 scans are merged with their poses applied (`pye57`), keeping colour and intensity; PLY point clouds are read with `trimesh` - both to an intermediate LAS for either converter.
- Coordinates are kept as they are (no reprojection); the viewer centres the cloud and turns Z-up to Y-up. Projected coordinates (UTM, Gauss-Krüger: millions of metres) are told apart from Earth-centred ones by the viewer (`viewer.tiles.georeferenced`).
- Potree nodes are stored uncompressed (`--encoding DEFAULT`): the viewer's Potree loader reads no BROTLI nodes. Transfers are compressed by the server (below) where it helps.
- **Quick preview**: before the converter starts, a random subsample of the cloud (`WORKER_POINTCLOUD_PREVIEW_POINTS`, default 1 million) is written to `tiles/<name>.preview.las` - uncompressed and in random order, with the standard dimensions of the point format (position, intensity, classification, colour). The job status then carries `previewUrl`, and the viewer's upload panel shows the preview while the octree is built: it decodes LAS while downloading, and since the points are shuffled, the first 100 000 already show the whole object. When the job is `ready`, the streamed cloud replaces it. The preview is written in chunks (larger-than-memory clouds are fine) and takes well under a second for a few million points; a failed preview is only logged. It stays next to the tiles.
- py3dtiles runs with `--disable-processpool`, since Docker's default 64 MB `/dev/shm` is too small for its shared-memory pool.
- Standalone: `python3 worker/pointcloud.py scan.e57 out_dir` (needs `PotreeConverter` or `py3dtiles`, `laspy[lazrs]`, `pye57`, `trimesh`); `WORKER_POINTCLOUD_FORMAT=3dtiles` for 3D Tiles.
- LAS/LAZ files can also be opened in the viewer directly, without conversion (decoded in a Web Worker, thinned above `viewer.pointCloud.maxPoints`) - see [docs/point-clouds.md](../docs/point-clouds.md).

### Image stacks (volumes)

Microscope, CT and MRI image stacks become volumes the viewer draws by ray marching. `worker/volumes.py` holds what the converters share (reduction, 8-bit mapping, the manifest and thumbnail below); `worker/lif.py`, `worker/tiff_stack.py`, `worker/raw_volume.py` and `worker/dicom_series.py` read the formats. Small synthetic samples of every format are in `viewer/examples/volumes/` (`scripts/generate-volume-samples.py`).

#### Full resolution: OME-Zarr

A stack with an axis longer than `WORKER_VOLUME_MAX_SIZE` loses detail in the 8-bit overview the viewer opens. Every converter above also writes it whole, as an OME-Zarr pyramid next to the overview (`worker/ome_zarr.py`), and the viewer reads from it the part in view at the detail the zoom needs (`viewer/volume-zarr.js`):

- `volume/<name>/<stack>.ome.zarr/` - OME-NGFF 0.4 (Zarr version 2): axes c, z, y, x with a scale per level in µm (or none for voxels), `omero` (channel names, colours), `explora4d` (each channel's value range and threshold); level 0 every voxel of the source, each next level the 2×2×2 means of the one before, down to one chunk; chunks of 64³ voxels of one channel, uint8 with the overview's mapping, zlib-compressed. Written in one pass over the source, 64 planes at a time.
- The stack's entry in the `.dfgvol` names it: `"multiscale": {"path", "dims", "levels", "chunk"}`.
- `WORKER_VOLUME_ZARR=0` writes none; `WORKER_VOLUME_ZARR_MAX_SIZE` (default 8192) caps level 0's longest axis (longer stacks are reduced by an integer factor first).
- Another viewer (napari, vizarr, Neuroglancer...) opens the folder as an ordinary OME-Zarr.
- The viewer opens other OME-Zarrs by their address too, as they come from microscopes' converters (bioformats2raw, ome-zarr-py, zarr-python): OME-NGFF 0.4 (Zarr 2) and 0.5 (Zarr 3, `zarr.json`, sharded arrays read by range: a shard's index, then the chunks needed), chunks raw or compressed with zlib, gzip, Blosc (blosclz, LZ4, zlib or Zstandard; byte or bit shuffle), Zstandard or LZ4, 8- to 64-bit values; a time series one time point at a time (a slider and a play button in the volume window; `frame` in `AIM3DViewer.volume`). Sample: `viewer/examples/volumes/dividing-cell.ome.zarr/` (`scripts/build-volume-zarr3-sample.py`).

#### Leica LIF

`worker/lif.py` reads Leica `.lif` files (LAS X / LAS AF projects) with numpy alone - no Bio-Formats or Java. A `.lif` holds a tree of series; every Z stack among them (X, Y, Z, one or more channels) becomes a volume the viewer draws by ray marching (`viewer/volume.js`, settings in its volume panel: maximum intensity, translucent or surface rendering, per-channel colour and window):

- `volume/<name>.dfgvol` - JSON manifest (the model): per stack its voxels, voxel size in µm, channels (colour from the LUT, value range, Otsu threshold) and acquisition record (objective, NA, microscope, laser lines, time)
- `volume/<name>/<stack>.u8.gz` - the voxels, 8 bit (each channel between its 0.1 and 99.95 percentiles), gzip
- `views/<name>_side45.png` - thumbnail: a maximum intensity projection of the deepest stack in the channels' colours

Details:

- The memory layout is taken from each channel's and dimension's byte stride in the XML, never assumed: within one file, channels can be stored one stack after another or interleaved plane by plane.
- Axes longer than `WORKER_VOLUME_MAX_SIZE` voxels (default 512) are reduced by an integer factor (block mean), the voxel size scaled with them.
- Of a time series only the first time point is taken. Single planes and mosaics whose tiles are not merged are listed in the manifest under `skipped` with the reason; LAS X's `<name>_Merged` series of a mosaic is taken like any other image. A file without any Z stack fails the job with that list.
- The `.lifext` LAS X writes next to a `.lif` (display pyramids and histograms) is not needed; uploaded together in a `.zip` it is ignored.
- LIF projects are often larger than the default upload limit (100 MB): raise `WORKER_MAX_UPLOAD_BYTES` (and the nginx `client_max_body_size`, see "Upload limits").
- Not read (yet): LAS X 4's `.xlef`/`.lof` and floating-point channels.
- Standalone: `python3 worker/lif.py sample.lif [out_dir]`.
- The viewer also opens a `.lif` without this worker (`viewer/lif-reader.js`, the same steps in a Web Worker): dropped from the disk it reads the file in pieces, from a URL by HTTP range requests (a server without them sends the whole file). Each opening reads and reduces the stack again and there is no thumbnail - the conversion here is for publishing.

#### TIFF stacks, OME-TIFF and Zeiss LSM

`worker/tiff_stack.py` reads, with `tifffile` (+ `imagecodecs` for LZW, JPEG, zstd...; both in `Dockerfile.base`), a page at a time:

- multi-page TIFFs (one page per slice, or per slice and channel), BigTIFF included;
- ImageJ / Fiji hyperstacks: page order, slice spacing and unit from the ImageJ description, pixel size from the resolution;
- OME-TIFF: sizes, page order, voxel size, channel names and colours, objective and microscope from the OME-XML; every image in the file is a stack;
- Zeiss LSM (`.lsm`, LSM 510/710/880): a page per plane with the channels as its samples, the thumbnail pages skipped; voxel size and channel colours from `CZ_LSMINFO`. Never taken for a texture;
- slices one file each, as CT software exports them, uploaded as a `.zip`: single-page TIFFs of the same size and type in one folder form a stack in natural name order (`rec_2` before `rec_10`); a SkyScan / Bruker reconstruction log next to them (`<name>_rec.log`, "Image Pixel Size (um)") gives the voxel size.

PNG, JPEG and BMP slices (NRecon and other micro-CT software export them) go the same way through `worker/image_slices.py` (Pillow, a slice at a time): the images of the upload's type in its folder - the folder with the most of them when the archive holds several - in natural name order, 8- and 16-bit greys kept, colour as luminance, the voxel size from the SkyScan log, else `px`. In an archive with a model they are its textures. The viewer reads them without the worker too (`viewer/image-slices-reader.js`, decoded by the browser in a Web Worker; 16-bit PNGs come out as 8 bits there).

Any pixel type: 8/16/32-bit integers, signed (CT in Hounsfield units) or not, and float (NaN as the lowest value). The voxel size comes from OME-XML, ImageJ, or a resolution in centimetres; resolutions in inches (usually a meaningless 72 dpi) are ignored. A stack without a slice spacing is taken as isotropic; without any size the unit is `px` (voxels, measurements in scene units). Standalone: `python3 worker/tiff_stack.py stack.tif [out_dir]`.

The viewer opens these TIFFs without the worker too (`viewer/tiff-reader.js`, geotiff.js in a Web Worker; a `.zip` of slices dropped from the disk). It decodes LZW with its own decoder (`viewer/tiff-lzw.js`): geotiff.js's fails on streams that fill the code table, as imagecodecs writes them.

#### NRRD, NIfTI, MetaImage and MRC

`worker/raw_volume.py` reads the formats of a header and raw voxels that 3D Slicer, ITK / ITK-SNAP, FSL and Fiji write (numpy alone, no extra packages):

- NRRD: `.nrrd`, or `.nhdr` with its `data file` (upload both in a `.zip`); encodings raw, gzip, bzip2 and ascii; a non-spatial first axis (kinds `vector`, `list`, `RGB-color`...) is the channels, a fourth domain axis time;
- NIfTI-1 and NIfTI-2: `.nii`, `.nii.gz`; dim 4 is time, dim 5 the channels; `scl_slope` / `scl_inter` applied (CT in Hounsfield units). Also the pair, a `.hdr` and the `.img` (or `.img.gz`) of the same name beside it (`ni1` / `ni2`), and Analyze 7.5, the pair's older form: no magic, units from `vox_units` (millimetres when none), SPM's scale factor in `funused1`. A `.hdr` that is a Radiance HDR picture is refused;
- MetaImage: `.mha`, or `.mhd` with its `ElementDataFile` (in a `.zip`); zlib-compressed or not; `ElementNumberOfChannels` as channels;
- MRC / CCP4 maps (cryo-EM maps, IMOD tomograms): `.mrc`, `.rec`, `.ccp4`; MRC2014 and older, either byte order; modes 0 (8-bit - signed by MRC2014 and IMOD's flag, else unsigned), 1, 2, 6 and 12 (float16); the extended header skipped; maps stored in another axis order (`MAPC`/`MAPR`/`MAPS`) turned back to x, y, z. Voxel size in ångströms from `CELLA` / `MX MY MZ`. A `.map` is not taken (the name is too common for other files): rename it to `.mrc`;
- industrial CT, a header and its raw `.vol` (upload both in a `.zip`): Volume Graphics `.vgi` (VGStudio MAX - sizes, value type and the data file in `[file1]`, the voxel size in `[geometry]` `resolution` and `unit`) and Nikon `.xtekct` (CT Pro - `VoxelsX/Y/Z`, `VoxelSizeX/Y/Z` in mm, the data in `<Name>.vol`: 32-bit float, or 16/8-bit integers, told by the file's size).

Units: NIfTI says them (m, mm, µm); NRRD in `space units`, else millimetres when it has a space (medical data), else unknown (`px`, keeping the spacings' ratio); MetaImage by ITK's convention millimetres; MRC ångströms. Of a time series only the first time point is taken. An oblique stack is drawn turned as it lies: from the directions of its axes (NRRD `space directions`, NIfTI's sform, else its qform, MetaImage `TransformMatrix`, DICOM's Image Orientation) the tilt from the nearest axis-aligned orientation is written as the series' `orientation` (a rotation, row-major 3 × 3, in the stack's own x, y, z; `volumes.py` `oblique_rotation()`, `viewer/volume-orientation.js`) - flips and axis swaps stay as the stack is stored, a tilt under half a degree is none, a shear is taken as the nearest rotation. Data is read a slice at a time, seeking in the decompressed stream, so files larger than memory are fine. Standalone: `python3 worker/raw_volume.py brain.nii.gz [out_dir]`.

The viewer opens these files without the worker too (`viewer/raw-volume-reader.js`): it reads the voxels once as a stream - from the dropped file or one HTTP request - decompressing gzip and zlib on the way, and a detached data file from the same `.zip` or next to the URL. 32-bit and float data, and NIfTI with a scaling, are read twice (minimum and maximum first). bzip2 and ascii NRRD, `byte skip: -1`, MetaImage `HeaderSize = -1` and MRC maps in another axis order than x, y, z are left to the worker.

#### DICOM

`worker/dicom_series.py` reads CT, MRI and micro-CT studies with `pydicom` (in `Dockerfile.base`, with `pylibjpeg`'s plugins for compressed series):

- upload a `.zip` of the study: files are told apart by their `DICM` marker, not their names (`IM0001`, `*.dcm`, a `DICOMDIR` tree), and grouped by series; every series of two or more slices becomes a volume, single images (localizers, X-rays) are listed as skipped;
- slices are ordered along the slice normal (`ImageOrientationPatient` × `ImagePositionPatient`), the spacing is the median step between them; multi-frame (enhanced CT / MR) files use their per-frame positions;
- values are rescaled per slice (`RescaleSlope` / `RescaleIntercept`): CT in Hounsfield units, mapped up to the maximum (metal, bone), with the windows the files suggest (`WindowCenter` / `WindowWidth`); the viewer's volume panel offers them and the usual CT windows (soft tissue, bone, lung, brain), its sliders in HU;
- transfer syntaxes: uncompressed, RLE, JPEG baseline / lossless / JPEG-LS, JPEG 2000.

**Patient data**: only what describes the image goes into the manifest - modality, device, body part, sizes, the series' description - never names, identifiers or dates. The upload itself stays in the job folder as uploaded (as every upload does, served under `/files/`): **anonymise studies before uploading them**.

The viewer reads series without the worker too (`viewer/dicom-reader.js`, a `.zip` or file dropped from the disk, or by its address): uncompressed, RLE Lossless, JPEG Lossless (processes 14 and 14 SV1) and 8-bit JPEG baseline (`viewer/dicom-codecs.js`), one file per slice or one multi-frame file (Enhanced CT / MR: the frames placed by the per-frame functional groups, the orientation, pixel spacing and rescale from the shared ones); JPEG 2000, JPEG-LS, 12-bit JPEG, deflated data sets and series of several multi-frame files are listed as skipped there, for the worker to convert.

### Serving converted files

`GET`/`HEAD /files/<id>/<path>` (`worker/static_files.py`):

- **Range requests** (one range per request): `206 Partial Content` with `Content-Range`, `416` when out of bounds - Potree clouds are read this way, and large downloads can resume. CORS lets the viewer send `Range` and read `Content-Range`.
- Files go out in 1 MB pieces, never read into memory whole.
- `ETag` and `Last-Modified`; `If-None-Match` / `If-Modified-Since` answer `304`. Cached for 30 days (browsers, Cloudflare); job ids are random, so a URL never changes content.
- **gzip** for formats that are not compressed already (JSON, LAS, `.pnts`/`.b3dm`, OBJ, PLY, STL, IFC, Potree's `hierarchy.bin` ...) when the client accepts it and asks for the whole file. The compressed copy (`<file>.gz`, next to it) is made in the background on the first request - which still gets the plain file, so nobody waits - and used from then on; files that shrink by less than 10 % are marked (`<file>.nogz`) and not tried again. Example: a 1-million-point preview LAS of 2.6 MB goes out as 1.1 MB. `WORKER_GZIP_MAX_BYTES` (default 256 MB, `0` = off) caps the size compressed. Range requests, GLB, LAZ, PNG and Potree's `octree.bin` are sent as they are.
- Behind the viewer's nginx (`docker/nginx.conf`), `/files/` responses are cached; `octree.bin`, the `.rad` trees of Gaussian splats (paged by the viewer, `viewer/splats.js`) and `.one4d` containers are fetched and cached in 1 MB slices, so a range request never waits for nginx to copy the whole file first. Cloudflare caches files up to its size limit (512 MB on the free plan) and answers ranges from them; a larger `octree.bin` or `.rad` is passed through to the origin.

### Upload limits

`POST /api/model/create` checks the limits above before reading the upload and again, atomically, before the job is created. A rejected upload gets a JSON body `{"error", "code", "limit", "retryAfter"}` (`code`: `rate_hour`, `rate_day`, `concurrent`, `storage`, `models`) and, for 429s, a `Retry-After` header; the upload panel shows it translated, together with the caller's current usage.

- `0` disables a limit. Admin accounts are never limited.
- With accounts on, limits are per account and admins can override any of them per account: on the admin pages, `/exadmin/` ("Edit limits"), `POST /api/admin/users/<user>/limits` with e.g. `{"maxModels": 10, "storageMb": null}` (`null` = back to the default), or the CLI below.
- With accounts off, the rate and concurrency limits apply per client IP; storage and model quotas need accounts (anonymous uploads have no owner). The client IP is taken from `X-Forwarded-For`, `WORKER_TRUSTED_PROXIES` entries from the right: `1` behind the viewer's own nginx, `2` with `docker/host-nginx.example.conf` in front. Anyone who can reach the worker's port directly can forge that header, so do not publish port 8080 when you rely on per-IP limits.
- The upload log (`JOBS_DIR/.limits/uploads.json`) survives restarts, and deleting a model does not give an upload back. Storage counts everything in the account's job folders (upload, conversion output, thumbnails).
- `GET /api/limits` returns the caller's effective limits and usage; `GET /api/admin/users` includes both for every account.

```bash
docker compose exec worker python3 /app/worker/server.py admin usage
docker compose exec worker python3 /app/worker/server.py admin limits alice
docker compose exec worker python3 /app/worker/server.py admin limits alice storageMb=2048 maxModels=default
```

#### Business plan

Admins can grant an account a plan on the admin pages, `/exadmin/` ("Change plan"), with `POST /api/admin/users/<user>/plan` `{"tier": "pro"|"business"|"enterprise"|null, "expiresAt": <unix seconds>|null}` or `admin plan` above (stored in `users.json` as `planGrant`). **Enterprise** is only granted this way (its price is agreed individually, it is not sold in the app); it includes everything in Business. An account with Business or Enterprise gets these limits for everything it uploads instead of the defaults (for Enterprise, set the agreed values as the account's overrides); an admin's per-account overrides still win, and the admin pages show the Business values as that account's defaults. `GET /api/auth/me` returns the plan (`plan`), shown next to the signed-in name.

| Variable | Default | |
|---|---|---|
| `WORKER_LIMIT_BUSINESS_UPLOADS_PER_HOUR` / `_PER_DAY` | `100` / `500` | |
| `WORKER_LIMIT_BUSINESS_CONCURRENT_JOBS` | `3` | |
| `WORKER_LIMIT_BUSINESS_STORAGE_MB` / `_MAX_MODELS` | the account defaults | |

### GPU rendering

Thumbnail rendering (`scripts/render.py`, Cycles) runs on CPU by default.
To use a GPU instead:

1. In `docker-compose.yml`, set `WORKER_RENDER_DEVICE` to `GPU` (fails if no
   GPU is found) or `AUTO` (falls back to CPU silently), and uncomment the
   `deploy.resources.reservations.devices` block on the `worker` service.
2. Install and configure [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)
   on the Docker host - required so Docker even knows about an `nvidia`
   device driver (without it, `docker compose up` fails immediately with
   `could not select device driver "nvidia"`, before the container - and
   `try_enable_gpu()`'s own CPU fallback - ever runs). On Ubuntu/Debian:

   ```bash
   curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg

   curl -s -L https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list | \
     sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
     sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

   sudo apt-get update
   sudo apt-get install -y nvidia-container-toolkit

   sudo nvidia-ctk runtime configure --runtime=docker
   sudo systemctl restart docker
   ```

   The last command restarts the Docker daemon, which restarts every
   container on the host, not just this project - plan around that on a
   shared machine. Only NVIDIA/CUDA and OptiX are exercised on the Python
   side today - `scripts/render.py`'s `try_enable_gpu()` also tries HIP and
   oneAPI backends if present, but those are untested here.

The worker image itself needs no CUDA toolkit - the official Blender
tarball it installs (see `worker/Dockerfile.base`) bundles its own Cycles GPU
kernels; only the NVIDIA driver's userspace libraries need to reach the
container, which is what the toolkit above provides.

## Known limitations (MVP)

- Job state lives in memory only; restarting the container loses in-flight
  and completed job records (the output files on the `worker-jobs` volume
  survive, only the status lookup by id is lost).
- Archive support covers `zip`, `rar`, `tar`, `gz`, `xz` (`zip` via an
  in-process, path-traversal-checked extractor; the rest by shelling out to
  `scripts/uncompress.py`, already baked into this image - `unrar-free` and
  `tar` are installed in `worker/Dockerfile.base` for this). `scripts/convert.py`
  itself has no built-in archive handling; that logic normally lives in
  `ConvertWorker.php` on the Drupal side, so this worker reimplements
  first-supported-file detection after extraction to be useful standalone.
- Uploads are buffered fully in memory before being written to disk; fine for
  the sizes this pipeline already deals with, but not streaming.
