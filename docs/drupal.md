# Installing the Drupal module

The repository is the Drupal module `dfg_3dviewer`: its built viewer (`dist/drupal/main`, `dist/drupal/custom`, `dist/test`) is in the repository, so a clone works without Node or a build. Models are converted by the worker container (Docker, the default and recommended way) or by local scripts.

## Quick install (Docker worker, recommended)

1. Clone the module into Drupal's modules folder - the folder must be called `dfg_3dviewer`:
   ```bash
   cd /path/to/drupal/web/modules      # or <drupal root>/modules
   git clone <repo-url> dfg_3dviewer
   ```
2. Let the web server write the viewer's settings file:
   ```bash
   chown www-data dfg_3dviewer/dist/drupal/main/viewer-settings.json
   ```
3. Enable the module:
   ```bash
   drush en dfg_3dviewer -y
   ```
4. Start the conversion worker (Docker), its port open only on this host:
   ```bash
   cd dfg_3dviewer
   echo 'WORKER_PORT=127.0.0.1:8080' > .env
   docker compose up -d --build worker
   ```
5. Check that Drupal's host reaches it:
   ```bash
   curl http://localhost:8080/healthz
   ```
   The first build takes a while (Blender). Drupal in a container: connect it to the worker's network and use `http://worker:8080` below.
   ```bash
   docker network connect dfg_3dviewer_default <drupal container>
   ```
6. Open `/admin/config/dfg_3dviewer` and set:
   - **Main URL** - the site's public address, e.g. `https://repository.example.org` (a port only if the site itself is served on one);
   - **Conversion backend** - "Standalone worker container (Docker)", **Worker container URL** `http://localhost:8080` (or `http://worker:8080`);
   - **3D model bundle**, then its **fields** from the lists;
   - leave **Viewer assets path** empty;
   - **Worker address for the viewer in the browser** - the worker as the visitors reach it, e.g. `https://worker.example.org` (section 3); empty only when the site serves the worker's `/api/` under its own address;
   - **Tools offered** - `all`; `all -liveLink` when the browsers cannot reach the worker.
7. In the bundle's Manage display, give the model's file field the formatter **DFG 3D Viewer**.
8. Upload a model to an entity of the bundle and save it; follow the conversion in the log:
   ```bash
   drush watchdog:show --type=dfg_3dviewer
   ```

Updating later:
```bash
cd /path/to/drupal/web/modules/dfg_3dviewer
git pull
docker compose up -d --build worker
drush cr
```
Do not leave out `drush cr` after a pull or a rebuilt viewer: until then the pages keep the field formatter's old markup and the browsers the old viewer script.
If `git pull` refuses because the form changed `viewer-settings.json`, run `git checkout -- dist/drupal/main/viewer-settings.json`, pull, then save the settings form again (the form's values are kept in Drupal and written back).

The same steps, with this site's paths filled in, are on the module's help page in Drupal (`/admin/help/dfg_3dviewer`, with the Help module on), linked from the settings form. The sections below explain each step.

## Try it in Docker (a test site)

`docker-compose.yml` has a Drupal site with the module, for trying it out and for the module's end-to-end tests - not for production (SQLite, the module mounted from this checkout):

```bash
docker compose --profile drupal up -d --build drupal   # also starts the worker
```

Open http://localhost:8088 and log in as `admin` / `admin`. The first start installs Drupal and sets it up (`docker/drupal/setup.php`):

- a **3D model** content type (`model_3d`) with the fields the module uses - Model file, Viewer file, Views, the two DFG-Viewer links - and the viewer's formatter on the model file;
- a **Photo** content type, a second bundle for the settings form;
- the core themes Claro and Stark installed besides Olivero, for trying the viewer in each (Appearance);
- the settings form saved with this kit's values: the worker at `http://worker:8080` for Drupal and at `http://localhost:8080` for the browser, tools `all`.

Add a 3D model at `/node/add/model_3d`: a GLB is shown as it is, another format is converted by the worker. Follow it in the log: `docker compose exec drupal drush watchdog:show --type=dfg_3dviewer`.

| Variable (`.env`) | Default | |
|---|---|---|
| `DRUPAL_PORT` | `127.0.0.1:8088` | where the site is published |
| `DRUPAL_PUBLIC_URL` | `http://localhost:8088` | the Main URL, as the browser reaches the site |
| `DRUPAL_ADMIN_USER`, `DRUPAL_ADMIN_PASSWORD` | `admin`, `admin` | the account of the first start |
| `DRUPAL_WORKER_URL` | `http://worker:8080` | the worker, as the Drupal container reaches it |
| `DRUPAL_WORKER_BROWSER_URL` | `http://localhost:8080` | the worker, as the browser reaches it (the viewer's tools) |

Notes:

- The site uses the checkout's built viewer (`dist/drupal/main`). After rebuilding it (`pnpm run build:drupal`) or pulling a new version, restart the container: `docker compose --profile drupal restart drupal` (`up -d --build` alone does not restart it when its image has not changed). Each start clears Drupal's caches - without that the pages keep the field formatter's old markup and the browsers the old viewer script - and saves the settings form again, writing `viewer-settings.json` from the settings Drupal keeps.
- The form writes the checkout's `dist/drupal/main/viewer-settings.json`: `git checkout` it before committing.
- Each start also runs the module's updates (`drush updatedb`).
- Start from scratch: `docker compose --profile drupal down -v` (it also removes the worker's volumes).

The tests (`tests/drupal/`: log in, upload a model through Drupal's form, the viewer on its page and in the three core themes, the viewer's height, the settings form and its field lists, the help page), against the running site:

```bash
pnpm exec playwright test -c playwright.drupal.config.js
```

`DRUPAL_URL`, `DRUPAL_ADMIN_USER` and `DRUPAL_ADMIN_PASSWORD` point them at another site with the same setup. On pull requests that change the module, its kit or these tests, `.github/workflows/drupal-tests.yml` builds the viewer for Drupal, starts the kit and runs them.

## 1. The module

```bash
cd <drupal root>/modules          # or web/modules in a Composer project
git clone <repo-url> dfg_3dviewer # the folder must be called dfg_3dviewer
drush en dfg_3dviewer             # or Extend in the admin
```

- In `modules/dfg_3dviewer` the pages use `dist/drupal/main` (the default). In `modules/custom/dfg_3dviewer`, add `$settings['dfg_env'] = 'drupal_custom';` to `settings.php` (or `settings.local.php`): the pages then use `dist/drupal/custom`, built for that place (`npm run build:drupal:custom`).
- The web server must be able to write the build's `viewer-settings.json` (`dist/drupal/main/viewer-settings.json`, or `dist/drupal/custom/...`): the settings form writes the viewer's settings there, and the viewer reads it on every page. The file is in the repository, so `git pull` refuses to overwrite it once the form has changed it and the repository has too: `git checkout` the file, pull, then save the form again: the form's values are kept in Drupal and written back.

## 2. Conversion

An uploaded model is converted to GLB and its views (thumbnails) are rendered by one of:

- **The worker container** (recommended, the default of a new install): no Blender or Python next to Drupal. Start only the worker:

  ```bash
  cd modules/dfg_3dviewer        # any clone of the repository will do
  docker compose up -d --build worker
  ```

  The viewer services of `docker-compose.yml` (`:3000`-`:3002`) are the standalone viewer and are not needed for Drupal. Keep `WORKER_AUTH_MODE` off (the default; `.env.example` turns it on for a public worker - do not copy it here): the module does not log in to the worker. Publish the worker's port only where Drupal reaches it, e.g. `WORKER_PORT=127.0.0.1:8080` in `.env` ([docker.md](docker.md), [worker/README.md](../worker/README.md)).
- **Local scripts**: `scripts/convert.py` and `scripts/render_thumbnails.py` on the Drupal server, which needs Python and Blender ([conversion-pipeline.md](conversion-pipeline.md)). An install from before the worker existed keeps using them until the form says otherwise.

Saving an entity with a new file queues it (`dfg_3dviewer_convert`) and starts a runner in the background with `drush` (vendor/bin/drush or on the PATH); Drupal's cron also works through the queue.

## 3. The settings form

`/admin/config/dfg_3dviewer`. The addresses are of two kinds:

| Field | Whose address | Port |
|---|---|---|
| Main URL, Metadata URL, JSON export base URL, Model files base URL | the site as the visitors' browsers reach it | only when the site itself is served on one (`http://localhost:8081` in development); a site behind a proxy on 80/443: none |
| Worker container URL | the worker as the Drupal server reaches it | the worker's: `http://localhost:8080` (Drupal on the same host, the port published), `http://worker:8080` (Drupal in a container on the worker's Docker network: the container's port, not the published one), `https://worker.example.org` (behind a reverse proxy: none) |
| Worker address for the viewer in the browser | the worker as the visitors' browsers reach it | a public address, `https://worker.example.org`, or a path of this site a proxy passes to the worker, `/worker`; never `http://worker:8080` or `localhost` of a server |

What the worker converts is copied into Drupal's files, so showing a model never needs the worker. The viewer's tools that ask it in the browser - live link, AI, upload, the suggested scene, the models it serves - call the second address (`workerUrl` in `viewer-settings.json`). Empty, they call the site's own `/api/`: right for a site that passes `/api/` to the worker (a reverse proxy rule); otherwise leave them out, `all -liveLink` in "Tools offered". The worker answers any origin (CORS); signing in to a worker on another address keeps its session in the browser as a token, since its cookie is not sent there.

The settings are kept under one set of keys, `dfg_3dviewer_*` (`config/install/dfg_3dviewer.settings.yml`, the schema in `config/schema/`). A site from before 2026-12 had some of them twice, unprefixed too (from the install file, some under another name: `entity_bundle`, `base_namespace`, `base_path`); `drush updatedb` (update 10001) keeps an unprefixed value where the form never saved its own and removes the unprefixed keys.

"Viewer height" is the height of the viewer the field formatter shows: a CSS length, `60vh` (60% of the window's height) by default, or e.g. `600px`; empty leaves it to the theme (at least 300 px).

Leave "Viewer assets path" empty: it is worked out from where the module is installed. Choose the 3D model bundle and its fields from the lists ([viewer-settings.md](viewer-settings.md) for what the viewer settings do).

## 4. The field

In the bundle's Manage display, give the model's file field the formatter "DFG 3D Viewer": it shows the converted file from the "Viewer file" field when there is one, and renders the element the viewer starts in, with the form's Container ID.
