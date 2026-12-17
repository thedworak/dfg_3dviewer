#!/usr/bin/env python3
"""Standalone conversion worker for the DFG 3D Viewer pipeline.

Wraps scripts/convert.py and scripts/render_thumbnails.py (unchanged) behind a small
HTTP API so the model->glTF conversion + thumbnail rendering pipeline can run
without a Drupal install. The response shape intentionally mirrors the
existing Drupal endpoints (src/Controller/ModelController.php) so a client
could talk to either backend interchangeably:

  POST /api/model/create        multipart file upload -> {entity_id, status}
  POST /api/model/upload/start  {name, size} -> {uploadId, chunkBytes}: the
  PUT  /api/model/upload/<id>?offset=N   same upload in pieces (each under
  POST /api/model/upload/<id>/finish     Cloudflare's 100 MB request limit,
                                several at once, in any order)
                                -> {entity_id, status}
  GET  /api/model/status/<id>   -> {progress, status, message, modelUrl,
                                    previewUrl (point clouds, while converting),
                                    validation (summary), ...}
  GET  /api/model/validation/<id> -> the job's validation.json (validate.py)
  GET  /api/ai/config           -> {enabled, features, ...} optional AI help
  POST /api/ai/validation/<id>     (Claude API, off by default - worker/ai.py):
  POST /api/ai/ifc-query           the validation report explained, IFC
  POST /api/ai/variants            questions as filters, variants compared,
  POST /api/ai/old-map             an old map's picture digitised
  GET  /api/geo/config          -> {enabled, state}   places named in a text,
  POST /api/geo/places {text}   -> {places: [...]}    from GeoNames offline
                                                      (worker/geonames.py)
  GET  /api/jobs                -> {jobs: [...]} previously converted models
                                (private ones only to their owner and admins)
  POST /api/jobs/<id>/visibility {private} - owner or admin
  GET  /api/jobs/<id>/metadata  -> {metadata, canEdit} name, type, author...
  POST /api/jobs/<id>/metadata  {name, type, ...} - owner or admin
                                (model_metadata.py)
  DELETE /api/jobs/<id>         delete a job's input/converted/render files
  POST /api/jobs/<id>/report {reason, details} - anyone who sees it (reports.py)
  GET  /api/admin/reports       POST /api/admin/reports/<rid> {action} - admins
  GET  /api/admin/stats         -> {users, models} the admin panel's charts
  GET  /api/admin/summary       -> {pendingUsers, openReports, ...} its counters
  GET  /api/admin/models        -> {models, queue} every model, conversions now
  GET  /api/admin/audit?limit=&before=&admin=&action= -> {entries, more}
                                what the admins did (audit.py)
  GET  /api/auth/config         -> {mode, registration}   (optional accounts,
  GET  /api/auth/me                 POST /api/auth/register|login|logout|
                                    delete-account|change-password|
                                    forgot-password|reset-password -
  POST /api/auth/...                see worker/auth.py and worker/README.md)
  POST /api/app/link|sync|unlink  an app's plan on an account (only with an
                                  entitlements module, see below)
  POST /api/admin/users/<u>/plan  a plan granted by an admin (auth.py)
  POST /api/admin/users/<u>/reject {reason} a waiting account deleted, mailed
  POST /api/auth/2fa/setup|enable|verify  an admin's second step: every
                                /api/admin/* asks for it (WORKER_ADMIN_2FA);
                                {remember: true} remembers the device
  POST /api/auth/2fa/forget-devices       every remembered device asks again
  POST /api/admin/users/<u>/2fa-reset    another admin's lost authenticator
  GET  /api/manifests -> {manifests: ["<name>", ...]} the viewer's bundled
                                manifests kept with their thumbnails, each at
                                GET /api/manifests/<name>.json (manifests.py)
  GET  /api/examples/thumbnails -> {thumbnails: {"<dir>/<basename>": {views,
                                version}}} the viewer's renders of its example
                                models; POST (multipart dir, basename, a PNG
                                per view) and DELETE ?dir=&basename= - admins
                                (example_thumbnails.py)
  GET  /api/examples/thumbnails/<dir>/<basename>_<view>.png
  POST /api/model/settings      the viewer's saved settings of an uploaded model
  GET  /files/<id>/<path>       static access to converted output (HEAD too;
                                byte ranges, gzip, ETag - static_files.py)
  GET  /healthz                 liveness check

Accepted uploads (see the *_FORMATS sets below): Blender importers via
scripts/convert.py (abc dae fbx obj ply stl wrl x3d usd usda usdc usdz ifc blend
gml glb), STEP/IGES/3MF/SketchUp via scripts/convert_mesh.py (step stp iges igs 3mf
skp), and
formats the viewer reads itself, stored as uploaded without thumbnails (gltf 3ds
pcd xyz amf kmz vox lwo, and Gaussian splats: spz splat ksplat sog rad, and a
.ply of splats - turned into a level-of-detail .rad by splats.py when build-lod
is installed), image stacks - Leica .lif (lif.py), TIFF / OME-TIFF
(tiff_stack.py), NRRD, NIfTI and MetaImage (raw_volume.py), DICOM series
(dicom_series.py) - turned into volumes, .one4d containers (one4d.py:
checked, their preview made the thumbnail, served as uploaded), plus .zip/.rar/.tar/.xz/.gz archives of any of these (a .nii.gz is
a NIfTI file, not an archive).

This process is single-node and keeps in-flight job state (progress/status
messages) in memory only, so that is lost on restart - it is meant for
"download it and run it" use, not as a high-throughput production queue.
Finished jobs are still discoverable afterwards via GET /api/jobs, which
reconstructs their result from JOBS_DIR (a persistent volume in
docker-compose.yml) rather than from the in-memory JOBS dict.
"""

import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import traceback
import uuid
import zipfile
from email.utils import formatdate
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import admin_watch
import ai
import audit
import cloudflare
import czi
import geonames
import dicom_series
import example_thumbnails
import image_slices
import ims
import lif
import live_sessions
import raw_volume
import tiff_stack
import turnstile
import volumes
import mailer
import manifests
import model_metadata
import one4d
import one4d_build
import optimize
import reports
import remote_fetch
import pointcloud
import splat_volume
import splats
import static_files
import validate
from auth import APP_TIERS, RESET_TTL, AuthError, AuthStore
try:
    # Plans sold by an app built on the viewer: an optional module next to
    # this one (not part of this repository). Without it the worker has no
    # app plans - /api/app/* answers 404 and X-App-User-Id is ignored.
    from entitlements import Entitlements, business_limits
except ImportError:
    Entitlements = None
from limits import LIMIT_KEYS, LimitError, Limits, default_limits, is_business_account, normalize_overrides
from limits import business_limits as account_business_limits
from limits import dir_size as limits_dir_size

APP_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(os.environ.get("WORKER_SCRIPTS_DIR", str(APP_DIR / "scripts")))
CONVERT_SCRIPT = SCRIPTS_DIR / "convert.py"
RENDER_SCRIPT = SCRIPTS_DIR / "render_thumbnails.py"
UNCOMPRESS_SCRIPT = SCRIPTS_DIR / "uncompress.py"
JOBS_DIR = Path(os.environ.get("WORKER_JOBS_DIR", "/data/jobs"))
PORT = int(os.environ.get("WORKER_PORT", "8080"))
SKIP_RENDER = os.environ.get("WORKER_SKIP_RENDER", "false").lower() == "true"
# CPU, GPU, or AUTO - see scripts/render.py's try_enable_gpu(). GPU/AUTO need
# a GPU actually passed through to the container (e.g. Docker Compose's
# `deploy.resources.reservations.devices`, and nvidia-container-toolkit on
# the host) - see docker-compose.yml and worker/README.md.
RENDER_DEVICE = os.environ.get("WORKER_RENDER_DEVICE", "CPU").upper()
MAX_UPLOAD_BYTES = int(os.environ.get("WORKER_MAX_UPLOAD_BYTES", str(100 * 1024 * 1024)))
# One piece of an upload sent in pieces (/api/model/upload/...): under
# Cloudflare's 100 MB request limit, and short enough to get through within
# its 100 s on a slow connection.
UPLOAD_CHUNK_BYTES = int(os.environ.get("WORKER_UPLOAD_CHUNK_BYTES", str(16 * 1024 * 1024)))
# Unfinished uploads older than this are deleted.
UPLOAD_EXPIRY_SECONDS = 24 * 3600
# A "Render preview" PNG (1024x1024) - far below this.
MAX_THUMBNAIL_BYTES = 20 * 1024 * 1024
# Thumbnails of the viewer's bundled AIM3D manifests (worker/manifests.py),
# on the same volume, in a dot-directory the job listing skips.
MANIFESTS_DIR = JOBS_DIR / ".manifests"
# The viewer's renders of its bundled example models (example_thumbnails.py).
EXAMPLE_THUMBNAILS_DIR = JOBS_DIR / ".example-thumbnails"
# A model's saved viewer settings (POST /api/model/settings): transforms,
# camera, lights, edited materials and its annotations as IIIF.
MAX_SETTINGS_BYTES = 5 * 1024 * 1024
# Optional accounts (off by default) - see worker/auth.py. Stored on the same
# persistent volume as the jobs, in a dot-directory the job listing skips.
AUTH = AuthStore(
    JOBS_DIR / ".auth",
    mode=os.environ.get("WORKER_AUTH_MODE", "off").lower(),
    registration=os.environ.get("WORKER_AUTH_REGISTRATION", "approval").lower(),
    secret=os.environ.get("WORKER_AUTH_SECRET", ""),
)
# The admin pages (/api/admin/*) ask an administrator for a second step - a
# code from an authenticator app (auth.py, totp.py) - once per this many
# seconds: WORKER_ADMIN_2FA=required (default) or off.
ADMIN_2FA = os.environ.get("WORKER_ADMIN_2FA", "required").strip().lower() != "off"
ADMIN_2FA_TTL = int(os.environ.get("WORKER_ADMIN_2FA_TTL", str(12 * 3600)))
# The name an authenticator app shows next to the codes.
ADMIN_2FA_ISSUER = os.environ.get("WORKER_ADMIN_2FA_ISSUER", "ExPlora4D")
# "Remember this device" after a code: days it is not asked again (0 = the
# choice is not offered).
ADMIN_2FA_REMEMBER_DAYS = int(os.environ.get("WORKER_ADMIN_2FA_REMEMBER_DAYS", "30"))
# Reports of objectionable models (worker/reports.py), next to the accounts.
REPORTS = reports.ReportStore(JOBS_DIR / ".reports")
# What the administrators did (audit.py): the admin pages' History.
AUDIT = audit.AuditLog(JOBS_DIR / ".audit")
# Upload limits (see worker/limits.py for the per-account WORKER_LIMIT_*
# defaults). Conversions beyond this many at once wait in the "queued" status.
MAX_CONCURRENT_CONVERSIONS = int(os.environ.get("WORKER_MAX_CONCURRENT_CONVERSIONS", "2"))
# How many reverse proxies in front of the worker append to X-Forwarded-For;
# the client IP used for per-IP limits (accounts off) is the entry that many
# places from the right. 0 ignores the header (worker reached directly).
TRUSTED_PROXIES = int(os.environ.get("WORKER_TRUSTED_PROXIES", "1"))
CONVERT_TIMEOUT = int(os.environ.get("WORKER_CONVERT_TIMEOUT", "1800"))
RENDER_TIMEOUT = int(os.environ.get("WORKER_RENDER_TIMEOUT", "900"))

CONVERT_MESH_SCRIPT = SCRIPTS_DIR / "convert_mesh.py"

# Extensions scripts/convert.py actually has a case-branch for (Blender
# importers; the usd* ones need a Blender build with USD support - the
# official release this image installs has it).
DIRECT_FORMATS = {"abc", "dae", "fbx", "obj", "ply", "stl", "wrl", "x3d", "usd", "usda", "usdc", "usdz"}
SPECIAL_FORMATS = {"ifc", "blend", "gml"}
PASSTHROUGH_FORMATS = {"glb"}
# Converted to GLB by scripts/convert_mesh.py (OpenCASCADE / trimesh /
# OpenSKP for SketchUp), not Blender.
MESH_CONVERT_FORMATS = {"step", "stp", "iges", "igs", "3mf", "skp"}
# Formats the viewer loads directly (three.js loaders): kept as uploaded and
# served as-is. No GLB is produced and, since thumbnails are rendered from a
# GLB by Blender, no thumbnails either. ("gltf" is only useful inside a .zip
# together with its .bin/textures, which stay next to it in the job folder.)
VIEWER_NATIVE_FORMATS = {"gltf", "3ds", "pcd", "xyz", "amf", "kmz", "vox", "lwo", "spz", "splat", "ksplat", "sog", "rad"}
# Audio files: played and drawn as their spectrogram by the viewer
# (viewer/audio.js), kept as uploaded like the formats above.
AUDIO_FORMATS = {"wav", "wave", "bwf", "mp3", "ogg", "oga", "opus", "flac", "m4a", "aac", "weba"}
VIEWER_NATIVE_FORMATS |= AUDIO_FORMATS
# 2D images, shown and enhanced by the viewer (viewer/image2d.js). A .zip of
# images stays a volume's slices (worker/image_slices.py).
IMAGE_FORMATS = {"jpg", "jpeg", "png", "webp", "avif", "gif", "bmp"}
VIEWER_NATIVE_FORMATS |= IMAGE_FORMATS
# The One (.one4d, docs/one-format.md): checked (one4d.py) and served as
# uploaded - the viewer reads its parts by range from /files/.
VIEWER_NATIVE_FORMATS |= one4d.FORMATS
mimetypes.add_type("model/vnd.one4d+zip", ".one4d")
# Point clouds become a streamed 3D Tiles tileset (worker/pointcloud.py);
# a .ply without faces joins them at run time (is_point_cloud()).
POINTCLOUD_FORMATS = pointcloud.POINTCLOUD_FORMATS
# Image stacks become volumes the viewer ray-marches (worker/volumes.py).
VOLUME_CONVERTERS = {
    **{ext: lif.convert for ext in lif.FORMATS},
    **{ext: tiff_stack.convert for ext in tiff_stack.FORMATS},
    **{ext: raw_volume.convert for ext in raw_volume.FORMATS},
    **{ext: dicom_series.convert for ext in dicom_series.FORMATS},
    **{ext: image_slices.convert for ext in image_slices.FORMATS},
    # Only here, not in the viewer: Zeiss and Imaris files need their
    # libraries (pylibCZIrw, h5py).
    **{ext: czi.convert for ext in czi.FORMATS},
    **{ext: ims.convert for ext in ims.FORMATS},
}
VOLUME_FORMATS = set(VOLUME_CONVERTERS)
SUPPORTED_FORMATS = (
    DIRECT_FORMATS | SPECIAL_FORMATS | PASSTHROUGH_FORMATS | MESH_CONVERT_FORMATS | VIEWER_NATIVE_FORMATS
    | POINTCLOUD_FORMATS | VOLUME_FORMATS
)
# Mirrors ModelFormatManager::getZipFormats() on the Drupal side. "zip" is
# extracted in-process (safe_extract_zip); the rest shell out to the same
# scripts/uncompress.py the Drupal module itself uses locally, so behavior
# (including its "unrar/7z/tar" dependency requirements) stays identical
# between the docker and non-docker paths - just moved into this container.
ARCHIVE_FORMATS = {"zip", "rar", "tar", "gz", "xz"}

JOBS = {}
JOBS_LOCK = threading.Lock()


def new_job(owner_key: str = "") -> str:
    job_id = uuid.uuid4().hex
    with JOBS_LOCK:
        JOBS[job_id] = {
            "owner_key": owner_key,
            "status": "init",
            "progress": 0,
            "message": "",
            "model_url": None,
            "image_urls": [],
        }
    return job_id


def set_job(job_id: str, **fields) -> None:
    with JOBS_LOCK:
        if job_id in JOBS:
            JOBS[job_id].update(fields)


def active_jobs_for(owner_key: str) -> int:
    """Jobs of this uploader (limits.Limits.key_for) still queued or running."""
    with JOBS_LOCK:
        return sum(
            1 for job in JOBS.values()
            if job.get("owner_key") == owner_key and job.get("status") in ACTIVE_STATUSES
        )


def get_job(job_id: str):
    with JOBS_LOCK:
        return dict(JOBS[job_id]) if job_id in JOBS else None


def safe_extract_zip(zip_path: Path, dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as zf:
        for name in zf.namelist():
            normalized = name.replace("\\", "/")
            if normalized.startswith("/") or ".." in normalized.split("/"):
                raise ValueError(f"Unsafe path entry in archive: {name}")
        zf.extractall(dest)


def extract_archive(archive_path: Path, dest: Path, archive_type: str) -> None:
    """Extracts archive_path (of archive_type, one of ARCHIVE_FORMATS) into
    dest. "zip" is handled in-process; everything else shells out to
    scripts/uncompress.py (already present in this image - see
    worker/Dockerfile), the same script ConvertProcessService::uncompress()
    calls on the Drupal side for the non-docker backend."""
    if archive_type == "zip":
        safe_extract_zip(archive_path, dest)
        return

    if not UNCOMPRESS_SCRIPT.is_file():
        raise RuntimeError(f"uncompress.py not found at {UNCOMPRESS_SCRIPT}")

    dest.mkdir(parents=True, exist_ok=True)
    # uncompress.py's legacy auto-convert loop globs "$OUTPUT"* and expects a
    # trailing slash on -o to treat it as a directory prefix, not a filename
    # prefix - see scripts/uncompress.py.
    output_arg = str(dest) + "/"
    result = subprocess.run(
        [sys.executable, str(UNCOMPRESS_SCRIPT), "-t", archive_type, "-i", str(archive_path), "-o", output_arg, "-n", archive_path.stem, "-f", "true"],
        capture_output=True, text=True, timeout=CONVERT_TIMEOUT,
    )
    if result.returncode != 0:
        detail = result.stderr.strip() or result.stdout.strip()
        raise RuntimeError(f"uncompress.py failed (exit={result.returncode}): {detail}")


def is_hidden_entry(path: Path) -> bool:
    """A file an archiver adds beside the real ones: __MACOSX/, "._name",
    ".DS_Store"."""
    return "__MACOSX" in path.parts or path.name.startswith(".")


def find_model_file(root: Path):
    found = [
        path for path in sorted(root.rglob("*"))
        if path.is_file() and raw_volume.model_ext(path) in SUPPORTED_FORMATS
    ]
    # A TIFF or another image (PNG, JPEG, BMP slices) is a stack only when
    # nothing else is there: next to a model it is a texture.
    textures = {"tif", "tiff"} | image_slices.FORMATS
    models = [path for path in found if path.suffix.lower().lstrip(".") not in textures]
    # A .one4d is the whole model (its levels, scenes, metadata): before the
    # GLB or OBJ it may have been made from, packed beside it.
    # (Not macOS's "._" copies of it under __MACOSX/.)
    one = [path for path in models if path.suffix.lower().lstrip(".") in one4d.FORMATS and not is_hidden_entry(path)]
    if one:
        return one[0]
    if models:
        return models[0]
    if found:
        # The folder with the most slices of one kind (not a few previews).
        groups = {}
        for path in found:
            kind = path.suffix.lower().lstrip(".").replace("jpeg", "jpg").replace("tiff", "tif")
            groups.setdefault((path.parent, kind), []).append(path)
        largest = max(groups.values(), key=len)
        return sorted(largest, key=volumes.natural_key)[0]
    # DICOM files often have no extension (IM0001, ...): told by their marker.
    return next((path for path in sorted(root.rglob("*")) if path.is_file() and dicom_series.is_dicom(path)), None)


JOB_ID_RE = re.compile(r"[A-Za-z0-9_-]+")
THUMBNAIL_VIEWS = {f"side{angle}" for angle in range(0, 360, 45)} | {"top"}
LIMITS = Limits(JOBS_DIR, JOB_ID_RE, MAX_CONCURRENT_CONVERSIONS)
# Shared live sessions between viewers (in memory).
# A signed-in host's rooms are kept for their history (never the states).
LIVE_SESSIONS = live_sessions.LiveSessions(store=live_sessions.LiveSessionStore(JOBS_DIR / ".live" / "sessions.json"))
# Plans of an app (see the entitlements import above); off without it.
ENTITLEMENTS = Entitlements() if Entitlements else None
# Testing only: without a verification key, accept the plan the app reports
# when it links to an account (the app's testing builds force a plan).
APP_PLANS_UNVERIFIED = os.environ.get("WORKER_APP_PLANS_UNVERIFIED", "false").lower() == "true"
ACTIVE_STATUSES = {"init", "queued", "preparing", "processing", "rendering"}


def thumbnail_url(job_id: str, img: Path, job_root: Path) -> str:
    """A views/*.png URL versioned by its mtime: "Render preview" overwrites
    the file in place, so a new render must be a new URL for the caches
    (see Handler._serve_file)."""
    return f"/files/{job_id}/{img.relative_to(job_root)}?v={int(img.stat().st_mtime)}"


def scan_job(job_id: str, job_dir: Path):
    """Reconstruct a finished job's result straight from JOBS_DIR, the same
    way run_pipeline() would have reported it - used to make jobs from
    before a worker restart show up in GET /api/jobs, since JOBS (the
    in-memory progress registry) does not survive one but the files on the
    persistent volume do."""
    job_root = job_dir / "input"
    if not job_root.is_dir():
        return None

    # An uploaded .one4d (alone or from a .zip, find_model_file) is the
    # model, not a GLB packed beside it; a converted model's own
    # <name>.levels.one4d (one4d_build.py) is not.
    uploaded_one = sorted(
        p for p in job_root.rglob("*")
        if p.is_file() and p.suffix.lower().lstrip(".") in one4d.FORMATS
        and not p.name.endswith(one4d_build.SUFFIX) and not is_hidden_entry(p)
    )
    # Previews (optimize.py) and gltfpack's temporary output are never the model.
    glb_candidates = sorted(
        p for p in job_root.rglob("*.glb")
        if not p.name.endswith((".preview.glb", ".tmp.glb"))
    )
    if uploaded_one:
        glb_path = uploaded_one[0]
    elif glb_candidates:
        # A file under a "gltf" folder is convert.py's own output and is
        # preferred; otherwise fall back to whatever .glb is there (e.g. a
        # passthrough upload that skipped conversion entirely).
        glb_path = next(
            (p for p in glb_candidates if "gltf" in p.relative_to(job_root).parts),
            glb_candidates[0],
        )
    elif (tilesets := sorted([*job_root.glob("tiles/*/metadata.json"), *job_root.glob("tiles/*/tileset.json")])):
        # A point cloud converted to Potree 2 or 3D Tiles (worker/pointcloud.py).
        glb_path = tilesets[0]
    elif (manifests := sorted(job_root.rglob(f"*{volumes.MANIFEST_SUFFIX}"))):
        # Image stacks converted to volumes (worker/volumes.py).
        glb_path = manifests[0]
    else:
        # Viewer-native formats are served as uploaded (no GLB exists).
        native = [
            p for p in sorted(job_root.rglob("*"))
            if p.is_file() and (
                p.suffix.lower().lstrip(".") in VIEWER_NATIVE_FORMATS
                or (p.suffix.lower() == ".ply" and pointcloud.is_gaussian_splat_ply(p))
            )
        ]
        if not native:
            return None
        # Gaussian splats: the level-of-detail tree built from the upload
        # (splats.py) rather than the upload itself.
        glb_path = next((p for p in native if p.suffix.lower() == ".rad"), native[0])

    image_urls = []
    views_dirs = sorted(job_root.rglob("views"))
    if views_dirs:
        # The main thumbnail (_side45, "Change main thumbnail" in the viewer)
        # first: the browse panel shows the first image.
        images = sorted(views_dirs[0].glob("*.png"), key=lambda img: (not img.stem.endswith("_side45"), img.name))
        image_urls = [thumbnail_url(job_id, img, job_root) for img in images]

    # The upload, not the -lod.rad and .light built next to it (splats.py,
    # splat_volume.py).
    original_name = next(
        (p.name for p in sorted(job_root.iterdir(), key=lambda p: (p.name.endswith(("-lod.rad", ".light")), p.name)) if p.is_file()),
        None,
    )

    return {
        "id": job_id,
        "name": original_name or job_id,
        "status": "ready",
        "modelUrl": f"/files/{job_id}/{glb_path.relative_to(job_root)}",
        "imageUrls": image_urls,
        "createdAt": int(glb_path.stat().st_mtime),
    }


def validation_path(job_id: str) -> Path:
    # Next to owner.json, not under input/: GET /api/model/validation/<id>
    # serves it, /files/ does not.
    return JOBS_DIR / job_id / validate.REPORT_NAME


def validate_model(job_id: str, model_path: Path, job_root: Path) -> None:
    """Writes validation.json for model_path (validate.py). Best effort: a
    failed check is logged, never fails the job."""
    if not validate.enabled():
        return
    set_job(job_id, progress=55, message="Validating model...")
    try:
        report = validate.write_report(model_path, validation_path(job_id), str(model_path.relative_to(job_root)))
    except (RuntimeError, subprocess.TimeoutExpired, OSError, ValueError) as exc:
        print(f"[job {job_id}] validation skipped: {exc}", file=sys.stderr)
        return
    summary = validate.summary_of(report)
    print(f"[job {job_id}] validation: {summary}", file=sys.stderr)
    set_job(job_id, validation=summary)


def read_owner(job_id: str):
    try:
        return json.loads((JOBS_DIR / job_id / "owner.json").read_text("utf-8"))
    except (OSError, ValueError):
        return None


def write_owner(job_id: str, username, filename: str, size: int, private: bool = False) -> None:
    (JOBS_DIR / job_id / "owner.json").write_text(json.dumps({
        "user": username,
        "filename": filename,
        "size": size,
        "createdAt": int(time.time()),
        # Left out of GET /api/jobs for everyone but its owner and admins
        # (can_see_job); its files stay reachable by their URLs. Only for an
        # upload with an account - nobody else could list it.
        "private": bool(private and username),
    }), "utf-8")


def update_owner(job_id: str, fields: dict) -> dict:
    """Admin edit of who uploaded a job and when (POST /api/admin/jobs/<id>).
    Keeps filename/size; a job without owner.json (uploaded before accounts)
    gets one. Storage quotas (limits.py) follow the new owner."""
    owner = read_owner(job_id) or {"user": None, "filename": "", "size": 0, "createdAt": 0}
    owner.update(fields)
    (JOBS_DIR / job_id / "owner.json").write_text(json.dumps(owner), "utf-8")
    return owner


def can_see_job(owner, user) -> bool:
    """Whether GET /api/jobs lists a job (owner: its owner.json) to user."""
    if not AUTH.enabled or not (owner and owner.get("private")):
        return True
    if not user:
        return False
    return user["role"] == "admin" or owner.get("user") == user["username"]


def can_delete_job(job_id: str, user) -> bool:
    """Open worker: anyone. With accounts: admins, or the account that
    uploaded it (jobs from before accounts were enabled: admins only)."""
    if not AUTH.enabled:
        return True
    if not user:
        return False
    if user["role"] == "admin":
        return True
    owner = read_owner(job_id)
    return bool(owner and owner.get("user") == user["username"])


def is_under_review(job_id: str, owner, user, hidden: set) -> bool:
    """A model reported by enough people (reports.py hidden_jobs) is left
    out for everyone but its owner and admins until an admin decides."""
    if job_id not in hidden:
        return False
    if user and (user.get("role") == "admin" or (owner and owner.get("user") == user.get("username"))):
        return False
    return True


def remove_job(job_id: str, host: str = "") -> bool:
    """Deletes a job's folder (input, converted files, renders) and purges
    it from Cloudflare. False when there was nothing to delete."""
    job_dir = JOBS_DIR / job_id
    if not JOB_ID_RE.fullmatch(job_id) or not job_dir.is_dir():
        return False
    shutil.rmtree(job_dir)
    with JOBS_LOCK:
        JOBS.pop(job_id, None)
    cloudflare.purge_paths_async([f"/files/{job_id}/"], host)
    return True


def jobs_owned_by(username: str) -> list:
    if not username or not JOBS_DIR.is_dir():
        return []
    return [
        job_dir.name for job_dir in JOBS_DIR.iterdir()
        if job_dir.is_dir() and JOB_ID_RE.fullmatch(job_dir.name)
        and (read_owner(job_dir.name) or {}).get("user") == username
    ]


def list_jobs(user=None):
    jobs = []
    if not JOBS_DIR.is_dir():
        return jobs
    hidden = REPORTS.hidden_jobs()
    for job_dir in JOBS_DIR.iterdir():
        if not job_dir.is_dir() or not JOB_ID_RE.fullmatch(job_dir.name):
            continue
        owner = read_owner(job_dir.name)
        if not can_see_job(owner, user):
            continue
        if is_under_review(job_dir.name, owner, user, hidden):
            continue
        try:
            job = scan_job(job_dir.name, job_dir)
        except OSError:
            continue
        if job is not None:
            job["canDelete"] = can_delete_job(job["id"], user)
            # null for formats that are not validated (point clouds, splats...)
            # and for jobs from before validation.
            job["validation"] = validate.read_summary(validation_path(job["id"]))
            # Shown as "Uploaded by {owner}" in the browse-models panel, to
            # anyone - including anonymous visitors, same as the rest of
            # GET /api/jobs. Jobs uploaded anonymously (accounts off, or
            # from before accounts were enabled) have no owner and the
            # field comes back null.
            job["owner"] = owner.get("user") if owner else None
            job["private"] = bool(owner and owner.get("private"))
            # Shown to its owner and admins: out of the list for the others
            # until an admin decides on the reports (reports.py).
            if job_dir.name in hidden:
                job["underReview"] = True
            # Name, type, author... (model_metadata.py); null for models
            # added without them.
            job["metadata"] = model_metadata.read(job_dir)
            # The upload time (editable by admins) over the model file's mtime.
            if owner and owner.get("createdAt"):
                job["createdAt"] = int(owner["createdAt"])
            jobs.append(job)
    jobs.sort(key=lambda job: job["createdAt"], reverse=True)
    return jobs


FAILURE_NAME = "failed.json"


def record_failure(job_id: str, message: str) -> None:
    """Keeps a failed conversion's reason next to owner.json (JOBS forgets
    it on a restart): the admin pages' Models list and statistics."""
    try:
        (JOBS_DIR / job_id / FAILURE_NAME).write_text(
            json.dumps({"message": message[:2000], "failedAt": int(time.time())}), "utf-8")
    except OSError as exc:
        print(f"[job {job_id}] could not record the failure: {exc}", file=sys.stderr)


def read_failure(job_id: str):
    try:
        return json.loads((JOBS_DIR / job_id / FAILURE_NAME).read_text("utf-8"))
    except (OSError, ValueError):
        return None


def upload_format(filename: str) -> str:
    """The uploaded file's format by its extension (a .nii.gz is NIfTI)."""
    name = (filename or "").lower()
    if name.endswith(".nii.gz"):
        return "nii.gz"
    return name.rsplit(".", 1)[1] if "." in name else ""


def job_state(job_id: str, job_dir: Path, live=None, scanned=None) -> str:
    """converting (in JOBS, still running), failed (failed.json), ready (a
    model to serve) or incomplete (neither: interrupted by a restart)."""
    if live and live.get("status") in ACTIVE_STATUSES:
        return "converting"
    if (live and live.get("status") == "failed") or (job_dir / FAILURE_NAME).is_file():
        return "failed"
    return "ready" if scanned else "incomplete"


def admin_models() -> dict:
    """GET /api/admin/models: every uploaded model for the admin pages'
    Models list (viewer/exadmin/sections/models.js) - its owner, format,
    size, state and reports - and the conversions running or queued now."""
    models = []
    hidden = REPORTS.hidden_jobs()
    open_reports = REPORTS.open_counts()
    with JOBS_LOCK:
        live_jobs = {job_id: dict(job) for job_id, job in JOBS.items()}
    if JOBS_DIR.is_dir():
        for job_dir in JOBS_DIR.iterdir():
            if not job_dir.is_dir() or not JOB_ID_RE.fullmatch(job_dir.name):
                continue
            job_id = job_dir.name
            owner = read_owner(job_id) or {}
            try:
                scanned = scan_job(job_id, job_dir)
                storage = limits_dir_size(job_dir)
                created = int(owner.get("createdAt") or job_dir.stat().st_mtime)
            except OSError:
                continue
            failure = read_failure(job_id)
            live = live_jobs.get(job_id)
            filename = owner.get("filename") or (scanned or {}).get("name") or ""
            metadata = model_metadata.read(job_dir) or {}
            models.append({
                "id": job_id,
                "name": metadata.get("name") or filename or job_id,
                "filename": filename,
                "format": upload_format(filename),
                "owner": owner.get("user"),
                "createdAt": created,
                "size": int(owner.get("size") or 0),
                "storage": storage,
                "private": bool(owner.get("private")),
                "underReview": job_id in hidden,
                "openReports": open_reports.get(job_id, 0),
                "state": job_state(job_id, job_dir, live, scanned),
                "error": (live or {}).get("message") if (live or {}).get("status") == "failed"
                else (failure or {}).get("message"),
                "modelUrl": (scanned or {}).get("modelUrl"),
                "imageUrl": ((scanned or {}).get("imageUrls") or [None])[0],
                "validation": validate.read_summary(validation_path(job_id)),
            })
    models.sort(key=lambda model: model["createdAt"], reverse=True)
    queue = []
    for job_id, job in live_jobs.items():
        if job.get("status") not in ACTIVE_STATUSES:
            continue
        owner = read_owner(job_id) or {}
        queue.append({
            "id": job_id,
            "status": job.get("status"),
            "progress": job.get("progress", 0),
            "message": job.get("message", ""),
            "owner": owner.get("user"),
            "filename": owner.get("filename", ""),
            "createdAt": owner.get("createdAt", 0),
        })
    queue.sort(key=lambda job: job["createdAt"])
    return {"models": models, "queue": queue}


def admin_summary() -> dict:
    """GET /api/admin/summary: the counters on the admin pages' navigation
    (viewer/exadmin/main.js) - cheap, read on every page."""
    return {
        "pendingUsers": sum(1 for u in AUTH.list_users() if u["status"] == "pending"),
        "openReports": len(REPORTS.list("open")),
        "disk": admin_watch.disk_usage(JOBS_DIR),
    }


def admin_digest(since: float, now: float) -> dict:
    """The numbers of the administrators' daily/weekly mail
    (admin_watch.py): what happened between since and now."""
    users = AUTH.list_users()
    new_accounts = [
        {"username": u["username"], "email": u["email"], "status": u["status"]}
        for u in sorted(users, key=lambda u: u.get("createdAt", 0))
        if since <= u.get("createdAt", 0) < now
    ]
    uploads = uploaded = failed = 0
    if JOBS_DIR.is_dir():
        for job_dir in JOBS_DIR.iterdir():
            if not job_dir.is_dir() or not JOB_ID_RE.fullmatch(job_dir.name):
                continue
            owner = read_owner(job_dir.name) or {}
            if since <= (owner.get("createdAt") or 0) < now:
                uploads += 1
                uploaded += int(owner.get("size") or 0)
                failed += (job_dir / FAILURE_NAME).is_file()
    return {
        "since": int(since),
        "newAccounts": new_accounts,
        "pending": sum(1 for u in users if u["status"] == "pending"),
        "uploads": uploads,
        "uploadedBytes": uploaded,
        "failed": failed,
        "openReports": len(REPORTS.list("open")),
        "disk": admin_watch.disk_usage(JOBS_DIR),
    }


def admin_mail_recipients() -> list:
    """Who gets the administrators' mail (new accounts, the disk, the
    digest): WORKER_SIGNUP_EMAIL, else the active admin accounts."""
    return mailer.signup_recipients(
        [u["email"] for u in AUTH.list_users() if u["role"] == "admin" and u["status"] == "active"])


def admin_stats() -> dict:
    """GET /api/admin/stats: the raw points of the admin panel's charts
    (viewer/exadmin/sections/stats.js), counted into days in the browser's
    time zone. No addresses, and names only in topStorage (the ten accounts
    using the most space): each account's creation time, role, status, plan
    tier and last activity; each model's upload time, uploaded size and the
    space it takes on disk (the upload and what was converted from it); the
    jobs volume's size and how full it is."""
    users = [
        {
            "createdAt": u.get("createdAt", 0),
            "role": u["role"],
            "status": u["status"],
            "plan": (u.get("plan") or {}).get("tier") or "free",
            "lastSeenAt": u.get("lastSeenAt", 0),
        }
        for u in AUTH.list_users()
    ]
    models = []
    if JOBS_DIR.is_dir():
        for job_dir in JOBS_DIR.iterdir():
            if not job_dir.is_dir() or not JOB_ID_RE.fullmatch(job_dir.name):
                continue
            owner = read_owner(job_dir.name) or {}
            try:
                created = int(owner.get("createdAt") or job_dir.stat().st_mtime)
                storage = limits_dir_size(job_dir)
            except OSError:
                continue
            models.append({
                "createdAt": created,
                "size": int(owner.get("size") or 0) or storage,
                "storage": storage,
                "private": bool(owner.get("private")),
                "anonymous": not owner.get("user"),
                "owner": owner.get("user"),
                "format": upload_format(owner.get("filename") or ""),
                # Failures are kept since failed.json was introduced.
                "failed": (get_job(job_dir.name) or {}).get("status") == "failed"
                or (job_dir / FAILURE_NAME).is_file(),
            })
    models.sort(key=lambda model: model["createdAt"])
    # The accounts using the most space (named: only admins read this).
    storage_by_owner = {}
    for model in models:
        if model["owner"]:
            entry = storage_by_owner.setdefault(model["owner"], {"username": model["owner"], "storage": 0, "models": 0})
            entry["storage"] += model["storage"]
            entry["models"] += 1
    top_storage = sorted(storage_by_owner.values(), key=lambda entry: entry["storage"], reverse=True)[:10]
    for model in models:
        model.pop("owner")
    return {"users": users, "models": models, "now": int(time.time()),
            "disk": admin_watch.disk_usage(JOBS_DIR), "topStorage": top_storage}


def optimize_converted_glb(job_id: str, glb_path: Path, work_path: Path) -> Path:
    """Runs optimize.py on the converted GLB; returns the path to serve.
    Best effort: on failure the unoptimized GLB is served as before."""
    set_job(job_id, status="processing", progress=60, message="Optimizing model...")
    target = work_path.parent / "gltf" / (work_path.stem + ".glb")
    try:
        result = optimize.optimize_glb(glb_path, target, log_prefix=f"[job {job_id}]")
    except (RuntimeError, subprocess.TimeoutExpired, OSError) as exc:
        print(f"[job {job_id}] optimization skipped: {exc}", file=sys.stderr)
        return glb_path
    print(
        f"[job {job_id}] optimized {glb_path.stat().st_size if glb_path.is_file() else '?'} -> "
        f"{result['model'].stat().st_size} bytes, preview={result['preview']}",
        file=sys.stderr,
    )
    return result["model"]


def build_converted_one4d(job_id: str, glb_path: Path) -> None:
    """Writes <name>.levels.one4d next to the served GLB (one4d_build.py), which the
    viewer opens instead: the coarse level first, the rest refining it.
    Best effort: on failure only the GLB is served, as before."""
    if not one4d_build.enabled():
        return
    set_job(job_id, status="processing", progress=65, message="Building levels of detail...")
    try:
        result = one4d_build.build_one4d(glb_path, log_prefix=f"[job {job_id}]")
    except (RuntimeError, subprocess.TimeoutExpired, OSError) as exc:
        print(f"[job {job_id}] .one4d skipped: {exc}", file=sys.stderr)
        return
    print(f"[job {job_id}] .one4d: {result.stat().st_size if result else 'skipped, the model is small'}", file=sys.stderr)


def convert_and_render(job_id: str, work_path: Path, ext: str, is_archive: bool, job_root: Path):
    """Converts work_path to GLB (unless it already is one) and renders its
    thumbnails. Returns (glb_path, image_urls). Runs inside a conversion
    slot - see limits.Limits.conversion_slot()."""
    # gltfpack (optimize.py) re-compresses the GLB with Meshopt and cannot
    # read Draco, so Blender skips its own Draco step when it will run.
    optimizing = optimize.enabled()
    if ext in PASSTHROUGH_FORMATS:
        glb_path = work_path
    elif ext in MESH_CONVERT_FORMATS:
        set_job(job_id, status="processing", progress=25, message="Converting model...")
        glb_path = work_path.parent / "gltf" / (work_path.stem + ".glb")
        # Print before running, not just after: some formats (notably .ifc,
        # handled below) can sit inside this call for a long time with no
        # other output, so without this line a slow-but-healthy conversion
        # looks identical to a hung one in `docker logs`.
        print(f"[job {job_id}] running convert_mesh.py on {work_path}...", file=sys.stderr)
        result = subprocess.run(
            [sys.executable, str(CONVERT_MESH_SCRIPT), "-i", str(work_path), "-o", str(glb_path)],
            capture_output=True, text=True, timeout=CONVERT_TIMEOUT,
        )
        # Always print, not just on a non-zero exit - see the render_thumbnails.py
        # logging below for why a 0 exit code alone isn't enough signal.
        print(
            f"[job {job_id}] convert_mesh.py exit={result.returncode}:\n"
            f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}",
            file=sys.stderr,
        )
        if result.returncode != 0:
            detail = result.stderr.strip() or result.stdout.strip()
            raise RuntimeError(f"convert_mesh.py failed (exit={result.returncode}): {detail}")
    else:
        set_job(job_id, status="processing", progress=25, message="Converting model...")
        print(f"[job {job_id}] running convert.py on {work_path}...", file=sys.stderr)
        result = subprocess.run(
            [sys.executable, str(CONVERT_SCRIPT), "-i", str(work_path), "-c", "false" if optimizing else "true", "-l", "3", "-b", "true", "-f", "true"],
            capture_output=True, text=True, timeout=CONVERT_TIMEOUT,
        )
        print(
            f"[job {job_id}] convert.py exit={result.returncode}:\n"
            f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}",
            file=sys.stderr,
        )
        if result.returncode != 0:
            detail = result.stderr.strip() or result.stdout.strip()
            raise RuntimeError(f"convert.py failed (exit={result.returncode}): {detail}")
        glb_path = work_path.parent / "gltf" / (work_path.stem + ".glb")

    if not glb_path.is_file():
        raise RuntimeError(f"Expected converted output missing: {glb_path}")

    # Before optimize.py: gltfpack's Meshopt/KTX2 output is the worker's own
    # and the validator cannot look into it.
    validate_model(job_id, glb_path, job_root)

    if optimizing:
        glb_path = optimize_converted_glb(job_id, glb_path, work_path)
    build_converted_one4d(job_id, glb_path)

    if not SKIP_RENDER:
        set_job(job_id, status="rendering", progress=70, message="Rendering thumbnails...")
        render_result = subprocess.run(
            [sys.executable, str(RENDER_SCRIPT), "-i", str(work_path), "-a", "true" if is_archive else "false", "-d", RENDER_DEVICE],
            capture_output=True, text=True, timeout=RENDER_TIMEOUT,
        )
        # Always print render_thumbnails.py's output (not just on a non-zero exit) -
        # a Python exception inside render.py can leave Blender's own
        # process exiting 0 while writing no output files, which a
        # returncode-only check would miss entirely.
        print(
            f"[job {job_id}] render_thumbnails.py exit={render_result.returncode}:\n"
            f"--- stdout ---\n{render_result.stdout}\n--- stderr ---\n{render_result.stderr}",
            file=sys.stderr,
        )
        if render_result.returncode != 0:
            # Thumbnails are best-effort - a converted model without
            # preview images is still a usable result.
            set_job(job_id, message=f"Model converted; thumbnail rendering failed: {render_result.stderr.strip()[:300]}")

    views_dir = work_path.parent / "views"
    image_urls = []
    if views_dir.is_dir():
        for img in sorted(views_dir.glob(f"{work_path.stem}_*.png")):
            image_urls.append(thumbnail_url(job_id, img, job_root))
    print(f"[job {job_id}] views_dir={views_dir} exists={views_dir.is_dir()} found={len(image_urls)} thumbnail(s)", file=sys.stderr)
    return glb_path, image_urls


def store_one_metadata(job_id: str, fields: dict, source: Path) -> None:
    """metadata.json from a .one4d's manifest (one4d.model_metadata_from),
    when the job has none: the name falls back to the file's, the type to
    "other". The viewer's form, saved later, replaces it."""
    job_dir = JOBS_DIR / job_id
    if model_metadata.read(job_dir) is not None:
        return
    candidate = {"name": source.stem.replace("_", " "), "type": "other", **fields}
    try:
        clean = model_metadata.validate(candidate)
    except model_metadata.MetadataError as exc:
        print(f"[job {job_id}] .one4d metadata skipped: {exc}", file=sys.stderr)
        return
    owner = read_owner(job_id) or {}
    stored = {**clean, "updatedAt": int(time.time()), "updatedBy": owner.get("username")}
    # Linked into place only if nothing is there yet: the form's metadata,
    # saved meanwhile, is never overwritten.
    partial = model_metadata.path(job_dir).with_name("metadata.json.one.tmp")
    try:
        partial.write_text(json.dumps(stored, ensure_ascii=False), "utf-8")
        os.link(partial, model_metadata.path(job_dir))
    except FileExistsError:
        pass
    except OSError as exc:
        print(f"[job {job_id}] .one4d metadata not stored: {exc}", file=sys.stderr)
    finally:
        partial.unlink(missing_ok=True)


def run_pipeline(job_id: str, input_path: Path, original_ext: str) -> None:
    job_root = input_path.parent
    try:
        set_job(job_id, status="preparing", progress=5, message="Preparing...")

        work_path = input_path
        # A .nii.gz is a NIfTI volume, not a gzip archive.
        is_archive = original_ext in ARCHIVE_FORMATS and raw_volume.model_ext(input_path) not in VOLUME_FORMATS

        if is_archive:
            set_job(job_id, status="processing", progress=10, message="Extracting archive...")
            extract_dir = job_root / "extracted"
            extract_archive(input_path, extract_dir, original_ext)
            model_file = find_model_file(extract_dir)
            if model_file is None:
                raise RuntimeError("No supported 3D model found in archive.")
            work_path = model_file

        ext = raw_volume.model_ext(work_path)
        if ext not in SUPPORTED_FORMATS and dicom_series.is_dicom(work_path):
            ext = "dcm"
        if ext not in SUPPORTED_FORMATS:
            raise RuntimeError(f"Unsupported source format: .{ext}")

        if pointcloud.is_point_cloud(work_path):
            tiles_dir = job_root / "tiles" / work_path.stem
            with LIMITS.conversion_slot(
                on_wait=lambda: set_job(job_id, status="queued", message="Waiting for a free conversion slot..."),
            ):
                set_job(job_id, status="processing", progress=25, message="Building streamed point cloud tiles...")
                # Potree 2 (metadata.json) or 3D Tiles (tileset.json), see pointcloud.py.
                tileset = pointcloud.convert_to_tiles(
                    work_path, tiles_dir, job_root / "tiles" / (work_path.stem + ".work"),
                    log_prefix=f"[job {job_id}]",
                    # A quick preview the viewer shows while the tiles are built.
                    preview=pointcloud.preview_path_for(tiles_dir),
                    on_preview=lambda preview: set_job(
                        job_id,
                        progress=40,
                        message="Preview ready, building streamed point cloud tiles...",
                        preview_url=f"/files/{job_id}/{preview.relative_to(job_root)}",
                    ),
                    # WORKER_POINTCLOUD_CLASSIFY (worker/classify.py).
                    on_classify=lambda: set_job(
                        job_id,
                        progress=45,
                        message="Classifying points (ground, vegetation, buildings)...",
                    ),
                )
            set_job(
                job_id,
                status="ready",
                progress=100,
                message=(
                    "Point cloud converted to Potree 2 (no thumbnails)"
                    if tileset.name == "metadata.json"
                    else "Point cloud converted to 3D Tiles (no thumbnails)"
                ),
                model_url=f"/files/{job_id}/{tileset.relative_to(job_root)}",
                image_urls=[],
            )
            return

        # A single image (not the slices of a .zip) is a 2D image the viewer
        # shows as it is (VIEWER_NATIVE_FORMATS, below).
        image_alone = ext in IMAGE_FORMATS and not is_archive
        if ext in VOLUME_FORMATS and not image_alone:
            with LIMITS.conversion_slot(
                on_wait=lambda: set_job(job_id, status="queued", message="Waiting for a free conversion slot..."),
            ):
                set_job(job_id, status="processing", progress=25, message="Converting image stacks to volumes...")
                options = {}
                manifest = volumes.manifest_path_for(work_path)
                if ext in dicom_series.FORMATS:
                    # A DICOM series is every file of the upload: named after it.
                    options["root"] = job_root / "extracted" if is_archive else work_path.parent
                    manifest = volumes.manifest_path_for(input_path)
                manifest.parent.mkdir(parents=True, exist_ok=True)
                try:
                    converted = VOLUME_CONVERTERS[ext](work_path, manifest, log_prefix=f"[job {job_id}]", **options)
                except volumes.VolumeError as exc:
                    raise RuntimeError(str(exc)) from exc
                # The thumbnail is a projection of the voxels, not a Blender render.
                image_urls = []
                try:
                    preview = volumes.write_preview(manifest, converted, manifest.parent.parent / "views" / f"{manifest.stem}_side45.png")
                    image_urls = [thumbnail_url(job_id, preview, job_root)]
                except Exception as exc:  # noqa: BLE001 - thumbnails are best-effort
                    print(f"[job {job_id}] volume thumbnail failed: {exc}", file=sys.stderr)
            set_job(
                job_id,
                status="ready",
                progress=100,
                message=f"{len(converted['series'])} image stack(s) converted to volumes",
                model_url=f"/files/{job_id}/{manifest.relative_to(job_root)}",
                image_urls=image_urls,
            )
            return

        if ext in one4d.FORMATS:
            set_job(job_id, status="processing", progress=30, message="Checking the .one4d container...")
            try:
                summary = one4d.check(work_path)
            except one4d.OneError as exc:
                raise RuntimeError(f"Not a valid .one4d file: {exc}") from exc
            print(f"[job {job_id}] .one4d: {len(summary['parts'])} part(s), {summary['files']} file(s), "
                  f"{summary['checked']} checksum(s) verified", file=sys.stderr)
            # The model's metadata from one.json, unless some is stored
            # already (the viewer's form, sent while the file was checked).
            store_one_metadata(job_id, summary["metadata"], work_path)
            # The container's own views and preview are the thumbnails (no
            # Blender render: it reads neither KTX2 textures nor meshopt).
            # The preview, the author's picture, is the main one (side45).
            # Views missing are rendered by the viewer once it shows the
            # model (editor/thumbnail-capture.js completeUploadThumbnails).
            views_dir = job_root / "views"
            images = {}
            try:
                images = one4d.write_views(work_path, views_dir, work_path.stem, summary["views"])
            except Exception as exc:  # noqa: BLE001 - thumbnails are best-effort
                print(f"[job {job_id}] .one4d views failed: {exc}", file=sys.stderr)
            try:
                preview = one4d.write_preview(work_path, views_dir / f"{work_path.stem}_side45.png", summary["preview"])
                if preview:
                    images["side45"] = preview
            except Exception as exc:  # noqa: BLE001 - thumbnails are best-effort
                print(f"[job {job_id}] .one4d preview failed: {exc}", file=sys.stderr)
            image_urls = [
                thumbnail_url(job_id, images[view], job_root)
                for view in sorted(images, key=lambda view: (view != "side45", one4d.VIEWS.index(view)))
            ]
            set_job(
                job_id,
                status="ready",
                progress=100,
                message=f"Uploaded .one4d ({len(summary['parts'])} part(s), checked)",
                model_url=f"/files/{job_id}/{work_path.relative_to(job_root)}",
                image_urls=image_urls,
            )
            return

        # A PLY of Gaussian splats is drawn by the viewer as it is.
        splat_ply = ext == "ply" and pointcloud.is_gaussian_splat_ply(work_path)
        if ext in VIEWER_NATIVE_FORMATS or splat_ply:
            # Nothing to convert or render: the viewer reads this format itself.
            if ext == "gltf":
                validate_model(job_id, work_path, job_root)
            model_path = work_path
            message = "Uploaded (viewer-native format, no conversion or thumbnails)"
            # Gaussian splats get their level-of-detail tree built once here
            # (splats.py), instead of in the browser on every load.
            if (ext in splats.LOD_SOURCE_FORMATS or splat_ply) and splats.available():
                with LIMITS.conversion_slot(
                    on_wait=lambda: set_job(job_id, status="queued", message="Waiting for a free conversion slot..."),
                ):
                    set_job(job_id, status="processing", progress=25, message="Building level of detail for the splats...")
                    rad = splats.build_rad(work_path, log_prefix=f"[job {job_id}]")
                if rad:
                    model_path = rad
                    message = "Splats converted to a level-of-detail .rad (no thumbnails)"
                else:
                    message = "Uploaded as it is - building the splats' level of detail failed (no thumbnails)"
            # And the volume of their surface, for lighting them in the
            # viewer (splat_volume.py), next to the model it is served with.
            if (ext in splats.LOD_SOURCE_FORMATS or splat_ply) and splat_volume.available():
                set_job(job_id, status="processing", progress=75, message="Building the splats' surface volume for lighting...")
                splat_volume.build_volume(work_path, splat_volume.volume_path_for(model_path), log_prefix=f"[job {job_id}]")
            set_job(
                job_id,
                status="ready",
                progress=100,
                message=message,
                model_url=f"/files/{job_id}/{model_path.relative_to(job_root)}",
                image_urls=[],
            )
            return

        # Blender/OpenCASCADE are the expensive part: only
        # WORKER_MAX_CONCURRENT_CONVERSIONS of them run at once, the rest wait.
        with LIMITS.conversion_slot(
            on_wait=lambda: set_job(job_id, status="queued", message="Waiting for a free conversion slot..."),
        ):
            glb_path, image_urls = convert_and_render(job_id, work_path, ext, is_archive, job_root)

        validation = (get_job(job_id) or {}).get("validation") or {}
        set_job(
            job_id,
            status="ready",
            progress=100,
            message=(
                f"Conversion finished - validation found {validation['errors']} error(s)"
                if validation.get("errors") else "Conversion finished"
            ),
            model_url=f"/files/{job_id}/{glb_path.relative_to(job_root)}",
            image_urls=image_urls,
        )
    except Exception as exc:  # noqa: BLE001 - reported back via job status
        print(f"[job {job_id}] pipeline failed: {exc}", file=sys.stderr)
        set_job(job_id, status="failed", progress=100, message=str(exc))
        record_failure(job_id, str(exc))


class UploadTooLarge(ValueError):
    pass


# Uploads sent in pieces, until finished: <id>/meta.json and a file per
# piece, <id>/pieces/<offset>, in a dot-directory the job listing and the
# storage quotas skip.
UPLOADS_DIR = JOBS_DIR / ".uploads"
UPLOAD_ID_RE = re.compile(r"[0-9a-f]{32}")
UPLOADS_LOCK = threading.Lock()


def remove_expired_uploads() -> None:
    if not UPLOADS_DIR.is_dir():
        return
    cutoff = time.time() - UPLOAD_EXPIRY_SECONDS
    for upload_dir in UPLOADS_DIR.iterdir():
        try:
            if upload_dir.is_dir() and upload_dir.stat().st_mtime < cutoff:
                shutil.rmtree(upload_dir, ignore_errors=True)
        except OSError:
            continue


def upload_received(upload_dir: Path) -> int:
    """Bytes of the pieces an upload has so far."""
    total = 0
    for piece in (upload_dir / "pieces").glob("*"):
        if piece.name.isdigit():
            try:
                total += piece.stat().st_size
            except OSError:
                continue
    return total


def read_upload(upload_id: str):
    """(directory, meta) of an unfinished upload, or None."""
    if not UPLOAD_ID_RE.fullmatch(upload_id):
        return None
    upload_dir = UPLOADS_DIR / upload_id
    try:
        return upload_dir, json.loads((upload_dir / "meta.json").read_text("utf-8"))
    except (OSError, ValueError):
        return None


def _multipart_parts(handler: "Handler", max_bytes: int = MAX_UPLOAD_BYTES):
    """Yields (headers_text, content) for each part of a multipart body."""
    content_type = handler.headers.get("Content-Type", "")
    if "multipart/form-data" not in content_type:
        raise ValueError("Expected multipart/form-data")

    boundary = None
    for part in content_type.split(";"):
        part = part.strip()
        if part.startswith("boundary="):
            boundary = part[len("boundary="):].strip('"')
    if not boundary:
        raise ValueError("Missing multipart boundary")

    length = int(handler.headers.get("Content-Length", "0"))
    if length > max_bytes:
        raise UploadTooLarge(f"Upload exceeds the {max_bytes // (1024 * 1024)} MB limit")
    if length <= 0:
        raise ValueError("Empty upload")
    body = handler.rfile.read(length)

    boundary_bytes = ("--" + boundary).encode()
    for part in body.split(boundary_bytes):
        # Each segment is framed as exactly "\r\n" + headers + "\r\n\r\n" +
        # content + "\r\n" (that trailing CRLF belongs to the delimiter, not
        # the file). Strip precisely those 2-byte markers positionally -
        # never bytes.strip(b"\r\n"), which would eat real \r/\n bytes at the
        # edges of arbitrary binary content instead of just the framing.
        if part in (b"", b"--", b"--\r\n"):
            continue
        if part.startswith(b"\r\n"):
            part = part[2:]
        else:
            continue
        header_blob, sep, content = part.partition(b"\r\n\r\n")
        if not sep:
            continue
        if content.endswith(b"\r\n"):
            content = content[:-2]
        yield header_blob.decode("latin-1"), content


def parse_multipart_file(handler: "Handler"):
    for headers_text, content in _multipart_parts(handler):
        match = re.search(r'filename="([^"]*)"', headers_text)
        if not match or not match.group(1):
            continue
        return match.group(1), content

    raise ValueError("No file part found in upload")


def parse_multipart_form(handler: "Handler", max_bytes: int):
    """(fields, files) of a multipart form: text fields by name, and the
    file parts' content by name."""
    fields, files = {}, {}
    for headers_text, content in _multipart_parts(handler, max_bytes):
        name = re.search(r'\bname="([^"]*)"', headers_text)
        if not name:
            continue
        if re.search(r'filename="', headers_text):
            files[name.group(1)] = content
        else:
            fields[name.group(1)] = content.decode("utf-8", "replace")
    return fields, files


class Handler(BaseHTTPRequestHandler):
    server_version = "DFG3DWorker/0.1"

    def _send_json(self, status: int, payload: dict, cookie=None, headers: dict = None) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        for value in ([cookie] if isinstance(cookie, str) else cookie or []):
            if value:
                self.send_header("Set-Cookie", value)
        self.end_headers()
        self.wfile.write(body)

    def _current_user(self):
        # An app (another origin, no cookie) sends the session token
        # it got from POST /api/auth/login {"session": "token"}.
        scheme, _, token = self.headers.get("Authorization", "").partition(" ")
        if scheme.lower() == "bearer" and token.strip():
            return AUTH.user_from_token(token.strip())
        return AUTH.user_from_cookie_header(self.headers.get("Cookie", ""))

    def _client_ip(self) -> str:
        forwarded = [part.strip() for part in self.headers.get("X-Forwarded-For", "").split(",") if part.strip()]
        if TRUSTED_PROXIES > 0 and len(forwarded) >= TRUSTED_PROXIES:
            return forwarded[-TRUSTED_PROXIES]
        return self.client_address[0]

    def _limit_context(self, user):
        """(key, username, effective limits) of the caller."""
        # An app's Business subscribers (no account; entitlements module)
        # get their own limits, counted per app user instead of per IP.
        app_user_id = self.headers.get("X-App-User-Id", "").strip()
        if ENTITLEMENTS and not user and app_user_id and ENTITLEMENTS.is_business(app_user_id):
            return f"app:{app_user_id}", None, business_limits()
        username = (user or {}).get("username")
        overrides = AUTH.get_limits(username) if username else {}
        return Limits.key_for(user, self._client_ip()), username, Limits.effective_limits(user, overrides)

    def _send_limit_error(self, exc: LimitError) -> None:
        headers = {"Retry-After": str(exc.retry_after)} if exc.retry_after else None
        self._send_json(exc.status, exc.payload(), headers=headers)

    def _require_user(self):
        """Returns the account allowed to change things, or None after
        sending a 401. With accounts off, everyone is allowed (returns {})."""
        if not AUTH.enabled:
            return {}
        user = self._current_user()
        if user is None:
            self._send_json(401, {"error": "Login required"})
        return user

    def _second_step_state(self, user) -> str:
        """For an admin: "ok", "setup" (no authenticator app set up yet) or
        "verify" (no code given in the last ADMIN_2FA_TTL seconds)."""
        if not ADMIN_2FA or not user or user.get("role") != "admin":
            return "ok"
        if not user.get("twoFactor"):
            return "setup"
        if time.time() - (user.get("mfaAt") or 0) > ADMIN_2FA_TTL and not self._device_remembered(user):
            return "verify"
        return "ok"

    def _turnstile_ok(self, action: str, data: dict) -> bool:
        """The widget's token of a protected action (turnstile.py), checked
        once with Cloudflare; on failure 403 with code turnstile_failed (the
        page shows the widget again) and False."""
        if not turnstile.protects(action):
            return True
        ok, codes = turnstile.verify(data.get("turnstileToken", ""), self._client_ip())
        if ok:
            return True
        unavailable = "verification-unavailable" in codes
        self._send_json(503 if unavailable else 403, {
            "error": "The check could not be completed right now. Try again in a moment." if unavailable
            else "Confirm that you are not a robot, then try again.",
            "code": "turnstile_failed",
        })
        return False

    def _device_remembered(self, user) -> bool:
        """The device was remembered after a code (auth.py
        issue_device_token): its cookie, or the app's X-Admin-Device header."""
        if not ADMIN_2FA_REMEMBER_DAYS:
            return False
        token = self.headers.get("X-Admin-Device", "").strip() or \
            AUTH.device_token_from_cookie_header(self.headers.get("Cookie", ""))
        return AUTH.device_remembered(user["username"], token)

    def _admin_second_step_ok(self) -> bool:
        """Every /api/admin/* request of an admin: refused with 403 and
        code 2fa_setup_required / 2fa_required until the second step
        (POST /api/auth/2fa/...). Others are left to the handler (401/403)."""
        if not AUTH.enabled:
            return True
        state = self._second_step_state(self._current_user())
        if state == "ok":
            return True
        if state == "setup":
            self._send_json(403, {"error": "Set up two-step verification to use the admin pages.",
                                  "code": "2fa_setup_required"})
        else:
            self._send_json(403, {"error": "Enter the code from your authenticator app.", "code": "2fa_required"})
        return False

    def _handle_two_factor(self, action: str) -> None:
        """POST /api/auth/2fa/setup -> {secret, uri}; /enable {code} ->
        {recoveryCodes}; /verify {code} (or a recovery code). enable and
        verify hand back a session that passed the second step: the cookie,
        and the token itself for an app ({"session": "token"}, as at login)."""
        user = self._current_user()
        if not AUTH.enabled:
            self._send_json(404, {"error": "Accounts are not enabled."})
            return
        if user is None:
            self._send_json(401, {"error": "Login required"})
            return
        if user["role"] != "admin":
            self._send_json(403, {"error": "Admin role required"})
            return
        try:
            data = self._read_json_body()
            if action == "setup":
                self._send_json(200, AUTH.two_factor_setup(user["username"], ADMIN_2FA_ISSUER))
                return
            if action == "forget-devices":
                AUTH.forget_devices(user["username"])
                AUDIT.record(user["username"], "2fa-forget-devices", user["username"])
                self._send_json(200, {"status": "ok"}, cookie=AUTH.device_cookie_header(
                    "", self._cookie_is_secure(), clear=True))
                return
            if not self._turnstile_ok("2fa", data):
                return
            if action == "enable":
                result = AUTH.two_factor_enable(user["username"], data.get("code", ""))
                payload = {"recoveryCodes": result["recoveryCodes"]}
                at = result["enabledAt"]
                AUDIT.record(user["username"], "2fa-enable", user["username"])
            else:
                result = AUTH.two_factor_verify(user["username"], data.get("code", ""))
                payload = {"recoveryLeft": result["recoveryLeft"]}
                at = result["at"]
            token = AUTH.issue_token(user["username"], mfa_at=at)
            cookies = [AUTH.cookie_header(token, self._cookie_is_secure())]
            if data.get("session") == "token":
                payload["token"] = token
            # "Remember this device": no code asked here for
            # ADMIN_2FA_REMEMBER_DAYS (a cookie; for the app, in the answer).
            if data.get("remember") is True and ADMIN_2FA_REMEMBER_DAYS:
                device = AUTH.issue_device_token(user["username"], ADMIN_2FA_REMEMBER_DAYS)
                cookies.append(AUTH.device_cookie_header(device, self._cookie_is_secure(), ADMIN_2FA_REMEMBER_DAYS))
                if data.get("session") == "token":
                    payload["deviceToken"] = device
            self._send_json(200, payload, cookie=cookies)
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _require_admin(self):
        """Returns the admin account calling this endpoint, or None after
        sending 404 (accounts off - nothing to administer), 401 (not logged
        in) or 403 (logged in but not an admin)."""
        if not AUTH.enabled:
            self._send_json(404, {"error": "Accounts are not enabled."})
            return None
        user = self._current_user()
        if user is None:
            self._send_json(401, {"error": "Login required"})
            return None
        if user["role"] != "admin":
            self._send_json(403, {"error": "Admin role required"})
            return None
        return user

    def _read_json_body(self, max_bytes: int = 4096) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > max_bytes:
            raise AuthError(400, "Invalid request body")
        try:
            data = json.loads(self.rfile.read(length))
        except ValueError:
            raise AuthError(400, "Body must be JSON")
        if not isinstance(data, dict):
            raise AuthError(400, "Body must be a JSON object")
        return data

    def _is_business_caller(self, user) -> bool:
        if is_business_account(user):
            return True
        app_user_id = self.headers.get("X-App-User-Id", "").strip()
        return bool(ENTITLEMENTS and not user and app_user_id and ENTITLEMENTS.is_business(app_user_id))

    def _handle_ai(self, feature: str, job_id: str = None) -> None:
        """POST /api/ai/* (worker/ai.py): the caller's access and hourly
        limit first, then one Claude request."""
        try:
            user = self._current_user()
            if not ai.enabled():
                raise ai.AIError(404, "AI features are not enabled on this server.", "ai_disabled")
            if not ai.allowed(user, self._is_business_caller(user)):
                raise ai.AIError(403, "AI features are not available for this account.", "ai_forbidden")
            length = int(self.headers.get("Content-Length", "0") or 0)
            if length > (ai.MAX_IMAGE_BODY_BYTES if feature == "old-map" else ai.MAX_BODY_BYTES):
                raise ai.AIError(413, "Request too large.", "too_large")
            try:
                data = json.loads(self.rfile.read(length)) if length > 0 else {}
            except ValueError:
                raise ai.AIError(400, "Body must be JSON.", "bad_request")
            if not isinstance(data, dict):
                raise ai.AIError(400, "Body must be a JSON object.", "bad_request")
            key, _, _ = self._limit_context(user)
            lang = data.get("lang", "en")
            if feature == "validation":
                try:
                    report = json.loads(validation_path(job_id).read_text("utf-8"))
                except (OSError, ValueError):
                    raise ai.AIError(404, "This model has no validation report.", "no_report")
                ai.RATE_LIMITER.check(key)
                answer = ai.explain_validation(report, lang)
            elif feature == "ifc-query":
                ai.RATE_LIMITER.check(key)
                answer = ai.ifc_query(data.get("question", ""), data.get("schema"), lang, data.get("selection"))
            elif feature == "old-map":
                ai.RATE_LIMITER.check(key)
                self._send_json(202, ai.start_old_map(data, lang))
                return
            else:
                ai.RATE_LIMITER.check(key)
                answer = ai.describe_variants(data, lang)
        except ai.AIError as exc:
            if exc.status >= 500:
                print(f"[ai] {feature}: {exc.code}: {exc.message}", file=sys.stderr)
            retry = getattr(exc, "retry_after", 0)
            self._send_json(exc.status, exc.payload(), headers={"Retry-After": str(retry)} if retry else None)
            return
        except Exception as exc:  # noqa: BLE001 - an answer instead of a dropped connection
            traceback.print_exc()
            self._send_json(500, {"error": ai.UNAVAILABLE, "code": "ai_internal"})
            return
        self._send_json(200, answer)

    def _handle_geo_places(self) -> None:
        """POST /api/geo/places (worker/geonames.py): the places a text names,
        for the viewer's suggested scene. Offline, so open to everyone."""
        if geonames.INDEX.state != "ready":
            state = geonames.INDEX.state
            status = 503 if state == "building" else 404
            self._send_json(status, {"error": "Place search is not available.", "code": f"geo_{state}"})
            return
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length > 256 * 1024:
            self._send_json(413, {"error": "Request too large.", "code": "too_large"})
            return
        try:
            data = json.loads(self.rfile.read(length)) if length > 0 else {}
        except ValueError:
            data = None
        if not isinstance(data, dict) or not isinstance(data.get("text", ""), str):
            self._send_json(400, {"error": "Body must be a JSON object with a text.", "code": "bad_request"})
            return
        try:
            places = geonames.INDEX.find(data.get("text", ""))
        except Exception:  # noqa: BLE001 - an answer instead of a dropped connection
            traceback.print_exc()
            self._send_json(500, {"error": "Place search failed.", "code": "geo_internal"})
            return
        self._send_json(200, {"places": places, "source": "GeoNames (CC BY 4.0)"})

    def _cookie_is_secure(self) -> bool:
        return self.headers.get("X-Forwarded-Proto", "").lower() == "https"

    def _handle_auth(self, action: str) -> None:
        try:
            if action == "logout":
                self._send_json(200, {"status": "ok"}, cookie=AUTH.cookie_header("", self._cookie_is_secure(), clear=True))
                return
            if action == "delete-account":
                self._handle_delete_account()
                return
            if action == "change-password":
                self._handle_change_password()
                return
            data = self._read_json_body()
            # Before the password is even looked at (turnstile.py).
            if action in ("register", "login", "forgot-password") and not self._turnstile_ok(action, data):
                return
            if action == "register":
                result = AUTH.register(data.get("username", ""), data.get("password", ""), data.get("email", ""),
                                       accepted_terms=data.get("acceptedTerms") is True)
                mailer.send_new_account(
                    {"username": result["username"], "status": result["status"],
                     "email": str(data.get("email", "")).strip()},
                    [u["email"] for u in AUTH.list_users() if u["role"] == "admin" and u["status"] == "active"],
                )
                self._send_json(201, result)
            elif action == "login":
                user = AUTH.login(data.get("username", ""), data.get("password", ""))
                token = AUTH.issue_token(user["username"])
                payload = dict(user, plan=AUTH.user_from_token(token)["plan"])
                # Only on request: the token is otherwise kept away from
                # page scripts in the HttpOnly cookie.
                if data.get("session") == "token":
                    payload["token"] = token
                self._send_json(200, payload, cookie=AUTH.cookie_header(token, self._cookie_is_secure()))
            elif action == "forgot-password":
                # The same answer whether or not the account exists, so this
                # does not tell which e-mail addresses are registered.
                if not mailer.password_reset_enabled():
                    raise AuthError(404, "Password reset by e-mail is not available on this server.")
                reset = AUTH.request_password_reset(data.get("identifier", ""))
                if reset:
                    mailer.send_password_reset(reset["username"], reset["email"], reset["token"],
                                               RESET_TTL // 60)
                self._send_json(200, {"status": "ok"})
            elif action == "reset-password":
                username = AUTH.reset_password(data.get("token", ""), data.get("password", ""))
                print(f"[account] {username} reset their password", file=sys.stderr)
                self._send_json(200, {"status": "ok", "username": username})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_change_password(self) -> None:
        """POST /api/auth/change-password {"currentPassword", "password"}:
        the signed-in account sets a new password. The answer carries a new
        session (cookie, and the token when asked for {"session": "token"}),
        since the new password ends every older one."""
        user = self._current_user()
        if not AUTH.enabled:
            raise AuthError(404, "Accounts are not enabled.")
        if user is None:
            raise AuthError(401, "Login required")
        data = self._read_json_body()
        AUTH.change_password(user["username"], data.get("currentPassword", ""), data.get("password", ""))
        token = AUTH.issue_token(user["username"])
        payload = {"status": "ok"}
        if data.get("session") == "token":
            payload["token"] = token
        self._send_json(200, payload, cookie=AUTH.cookie_header(token, self._cookie_is_secure()))

    def _handle_delete_account(self) -> None:
        """POST /api/auth/delete-account {"password"}: the signed-in account
        deletes itself and everything it owns on this server, at once (App
        Store guideline 5.1.1(v)): its uploaded models, the app purchase
        linked to it (and, when the entitlements module can, its customer
        record at the purchase service) and its name in the reports it sent. Purchases stay with
        the store account (Apple ID / Google account) that made them, and a
        subscription is not cancelled - only the store can do that."""
        user = self._current_user()
        if not AUTH.enabled:
            raise AuthError(404, "Accounts are not enabled.")
        if user is None:
            raise AuthError(401, "Login required")
        data = self._read_json_body()
        username = user["username"]
        record = AUTH.delete_own_account(username, data.get("password", ""))
        host = self.headers.get("Host", "")
        removed = sum(1 for job_id in jobs_owned_by(username) if remove_job(job_id, host))
        REPORTS.forget_reporter_user(username)
        app_user_id = (record.get("appPlan") or {}).get("appUserId")
        store_customer_deleted = False
        delete_customer = getattr(ENTITLEMENTS, "delete_customer", None)
        if app_user_id and delete_customer:
            try:
                store_customer_deleted = bool(delete_customer(app_user_id))
            except Exception as exc:  # noqa: BLE001 - the account is gone either way
                print(f"[account] {username}: store customer not deleted: {exc}", file=sys.stderr)
        print(f"[account] {username} deleted their account ({removed} models)", file=sys.stderr)
        self._send_json(200, {
            "status": "deleted",
            "removedModels": removed,
            "storeCustomerDeleted": store_customer_deleted,
        }, cookie=AUTH.cookie_header("", self._cookie_is_secure(), clear=True))

    def _reporter_key(self, user) -> str:
        """Who sent a report: one report per model each, and the hourly
        limit. An account, else the app's user id, else the IP."""
        if user:
            return f"user:{user['username']}"
        app_user_id = self.headers.get("X-App-User-Id", "").strip()
        if app_user_id and re.fullmatch(r"[A-Za-z0-9_$:.@-]{1,200}", app_user_id):
            return f"app:{app_user_id}"
        return f"ip:{self._client_ip()}"

    def _handle_report(self, job_id: str) -> None:
        """POST /api/jobs/<id>/report {"reason", "details"}: anyone who sees
        the model in the list may report it (reports.py)."""
        user = self._current_user()
        owner = read_owner(job_id)
        if not (JOBS_DIR / job_id).is_dir() or not can_see_job(owner, user):
            self._send_json(404, {"error": "not found"})
            return
        try:
            data = self._read_json_body(8192)
            report = REPORTS.add(
                job_id, (owner or {}).get("user"), self._reporter_key(user),
                user["username"] if user else None, data.get("reason", ""), data.get("details", ""),
            )
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        except reports.ReportError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        mailer.send_content_report(report)
        print(f"[report] {job_id}: {report['reason']} by {report['reporter']}", file=sys.stderr)
        self._send_json(201, {"status": "reported", "id": report["id"]})

    def _admin_reports_payload(self) -> dict:
        items = REPORTS.list()
        for item in items:
            owner = read_owner(item["jobId"])
            job_dir = JOBS_DIR / item["jobId"]
            item["modelExists"] = job_dir.is_dir()
            try:
                item["modelUrl"] = (scan_job(item["jobId"], job_dir) or {}).get("modelUrl") if job_dir.is_dir() else None
            except OSError:
                item["modelUrl"] = None
            item["modelName"] = ((model_metadata.read(job_dir) or {}).get("name") if job_dir.is_dir() else None) \
                or (owner or {}).get("filename")
            # Reporters are kept apart, not named: an IP or app id stays here.
            item.pop("reporter", None)
        return {"reports": items, "hideThreshold": REPORTS.hide_threshold}

    def _handle_admin_resolve_report(self, report_id: str) -> None:
        """POST /api/admin/reports/<id> {"action": "dismiss" | "remove-model"
        | "disable-user"}: closes the report (and the model's other open
        ones), deleting the model or disabling its uploader on the way."""
        admin = self._require_admin()
        if admin is None:
            return
        try:
            action = self._read_json_body().get("action")
            report = REPORTS.get(report_id)
            if report is None:
                raise reports.ReportError(404, "No such report.")
            if action not in reports.ACTIONS:
                raise reports.ReportError(400, f"action must be one of {', '.join(reports.ACTIONS)}")
            if action == "remove-model":
                remove_job(report["jobId"], self.headers.get("Host", ""))
            elif action == "disable-user":
                owner = report.get("owner")
                if not owner:
                    raise reports.ReportError(400, "This model has no owner to disable.")
                if owner == admin["username"]:
                    raise reports.ReportError(400, "You cannot demote or disable your own account.")
                AUTH.update_user(owner, status="disabled")
            REPORTS.resolve(report_id, action, admin["username"])
            AUDIT.record(admin["username"], "report", report["jobId"], {
                "decision": action, "reason": report.get("reason"), "owner": report.get("owner")})
            self._send_json(200, {"status": "ok"})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
        except reports.ReportError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _verified_app_plan(self, app_user_id: str, claimed_tier: str = "") -> dict:
        """The plan of the calling app, from the store (never from the app,
        unless WORKER_APP_PLANS_UNVERIFIED is set for testing)."""
        if ENTITLEMENTS and ENTITLEMENTS.enabled:
            try:
                return ENTITLEMENTS.plan(app_user_id, fresh=True)
            except (OSError, ValueError) as exc:
                print(f"[entitlements] plan check failed: {exc}")
                raise AuthError(502, "The purchase could not be verified right now. Try again later.")
        if APP_PLANS_UNVERIFIED:
            return {"tier": claimed_tier if claimed_tier in APP_TIERS else "free", "expiresAt": None}
        raise AuthError(503, "Purchase verification is not configured on this server.")

    def _handle_app_plan(self, action: str) -> None:
        """The app's purchase on an account: link (with the account's
        credentials), sync (re-verify the linked plan, e.g. after a
        purchase) and unlink. The app is identified by X-App-User-Id."""
        app_user_id = self.headers.get("X-App-User-Id", "").strip()
        try:
            if ENTITLEMENTS is None:
                raise AuthError(404, "Not found")
            if not AUTH.enabled:
                raise AuthError(404, "Accounts are not enabled.")
            if not Entitlements.valid_id(app_user_id):
                raise AuthError(400, "Missing or invalid X-App-User-Id.")
            if action == "unlink":
                AUTH.unlink_app(app_user_id)
                self._send_json(200, {"user": None, "plan": None})
                return
            data = self._read_json_body() if int(self.headers.get("Content-Length", "0") or 0) else {}
            claimed = str(data.get("tier", ""))
            if action == "link":
                # With the account's credentials, or as the signed-in account
                # (the app's session token) - then no password is needed.
                session = self._current_user() if not data.get("username") else None
                if session:
                    username = session["username"]
                else:
                    username = AUTH.login(data.get("username", ""), data.get("password", ""))["username"]
            else:
                username = AUTH.user_for_app_id(app_user_id)
                if not username:
                    self._send_json(200, {"user": None, "plan": None})
                    return
            plan = self._verified_app_plan(app_user_id, claimed)
            AUTH.set_app_plan(username, app_user_id, plan)
            self._send_json(200, {"user": username, "plan": plan})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_admin_user_action(self, username: str, action: str) -> None:
        admin = self._require_admin()
        if admin is None:
            return
        if username == admin["username"] and action in ("disable", "demote"):
            self._send_json(400, {"error": "You cannot demote or disable your own account."})
            return
        try:
            if action == "approve":
                approved = AUTH.approve_user(username)
                if approved:
                    mailer.send_account_approved(approved["username"], approved["email"])
            elif action == "disable":
                AUTH.update_user(username, status="disabled")
            elif action == "promote":
                AUTH.update_user(username, role="admin")
            elif action == "demote":
                AUTH.update_user(username, role="user")
            AUDIT.record(admin["username"], action, username)
            self._send_json(200, {"status": "ok"})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_admin_two_factor_reset(self, username: str) -> None:
        """POST /api/admin/users/<u>/2fa-reset: another admin lost their
        phone - they set the app up again on their next visit."""
        admin = self._require_admin()
        if admin is None:
            return
        if username == admin["username"]:
            self._send_json(400, {"error": "Your own: ask another administrator, or use the command line."})
            return
        try:
            AUTH.two_factor_reset(username)
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        AUDIT.record(admin["username"], "2fa-reset", username)
        self._send_json(200, {"status": "ok"})

    def _handle_admin_reject_user(self, username: str) -> None:
        """POST /api/admin/users/<u>/reject {"reason": "..."}: an account
        waiting for approval is deleted and its owner mailed the reason."""
        admin = self._require_admin()
        if admin is None:
            return
        try:
            data = self._read_json_body()
            reason = str(data.get("reason") or "").strip()[:2000]
            rejected = AUTH.reject_user(username)
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        mailer.send_account_rejected(rejected["username"], rejected["email"], reason)
        AUDIT.record(admin["username"], "reject", username, {"reason": reason} if reason else None)
        self._send_json(200, {"status": "rejected", "mailed": bool(mailer.enabled() and rejected["email"])})

    def _handle_admin_set_limits(self, username: str) -> None:
        admin = self._require_admin()
        if admin is None:
            return
        try:
            overrides = normalize_overrides(self._read_json_body())
            limits = AUTH.set_limits(username, overrides)
            AUDIT.record(admin["username"], "limits", username, {"limits": limits})
            self._send_json(200, {"status": "ok", "limits": limits})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_admin_set_plan(self, username: str) -> None:
        """POST /api/admin/users/<u>/plan {"tier": "pro"|"business"|"enterprise"|null,
        "expiresAt": unix seconds|null}: grants a plan (null = only what the
        account bought in the app)."""
        admin = self._require_admin()
        if admin is None:
            return
        try:
            data = self._read_json_body()
            AUTH.set_plan_grant(username, data.get("tier"), data.get("expiresAt"))
            AUDIT.record(admin["username"], "plan", username,
                         {"tier": data.get("tier"), "expiresAt": data.get("expiresAt")})
            self._send_json(200, {"status": "ok"})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_admin_delete_user(self, username: str) -> None:
        admin = self._require_admin()
        if admin is None:
            return
        if username == admin["username"]:
            self._send_json(400, {"error": "You cannot delete your own account."})
            return
        try:
            AUTH.delete_user(username)
            AUDIT.record(admin["username"], "delete-user", username)
            self._send_json(200, {"status": "deleted"})
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})

    def _handle_admin_update_job(self, job_id: str) -> None:
        admin = self._require_admin()
        if admin is None:
            return
        if not (JOBS_DIR / job_id).is_dir():
            self._send_json(404, {"error": "not found"})
            return
        try:
            data = self._read_json_body()
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        fields = {}
        if "owner" in data:
            owner = data["owner"]
            if owner in (None, ""):
                fields["user"] = None
            elif not isinstance(owner, str) or owner not in {u["username"] for u in AUTH.list_users()}:
                self._send_json(400, {"error": "Unknown user"})
                return
            else:
                fields["user"] = owner
        if "createdAt" in data:
            created = data["createdAt"]
            if isinstance(created, bool) or not isinstance(created, (int, float)) or not 0 < created <= time.time() + 86400:
                self._send_json(400, {"error": "Invalid upload date"})
                return
            fields["createdAt"] = int(created)
        if not fields:
            self._send_json(400, {"error": "Nothing to update"})
            return
        before = read_owner(job_id) or {}
        owner = update_owner(job_id, fields)
        AUDIT.record(admin["username"], "edit-model", job_id, {
            "name": owner.get("filename") or "",
            "owner": [before.get("user"), owner.get("user")] if "user" in fields else None,
            "createdAt": [before.get("createdAt"), owner.get("createdAt")] if "createdAt" in fields else None,
        })
        self._send_json(200, {"status": "ok", "owner": owner.get("user"), "createdAt": owner.get("createdAt")})

    def log_message(self, fmt, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, DELETE, OPTIONS")
        # Range: Potree clouds read octree.bin by ranges (static_files.py).
        self.send_header("Access-Control-Allow-Headers",
                         "Content-Type, X-App-User-Id, X-Admin-Device, Authorization, Range, If-None-Match")
        self.end_headers()

    def do_HEAD(self) -> None:
        path = unquote(urlparse(self.path).path)
        match = re.match(r"/files/([A-Za-z0-9_-]+)/(.+)", path)
        if match:
            self._serve_file(match.group(1), match.group(2), head=True)
            return
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _handle_live_session(self, room: str, action: str) -> None:
        """Shared live sessions (live_sessions.py): "join" comes in under a
        nickname, "publish" posts a viewer's state, "wait" waits for the
        next one, "manage" is the host's, "mine" a signed-in host's rooms."""
        try:
            user = (self._current_user() or {}).get("username") if AUTH.enabled else None
            if action == "mine":
                if not AUTH.enabled:
                    self._send_json(200, {"sessions": [], "accounts": False})
                    return
                if not user:
                    self._send_json(401, {"error": "Login required"})
                    return
                self._send_json(200, {"sessions": LIVE_SESSIONS.owned(user), "accounts": True})
                return
            if action == "wait":
                query = parse_qs(urlparse(self.path).query)
                first = lambda name, default: (query.get(name) or [default])[0]
                try:
                    since, wait, roster = int(first("since", "0")), float(first("wait", "20")), int(first("roster", "-1"))
                except ValueError:
                    raise live_sessions.LiveError(400, "since, roster and wait must be numbers")
                result = LIVE_SESSIONS.wait(room, first("client", ""), since, wait, roster)
            else:
                body = self._read_json_body(live_sessions.MAX_STATE_BYTES if action == "publish" else 4096)
                client = str(body.get("client") or "")
                if action == "publish":
                    result = LIVE_SESSIONS.publish(room, client, body.get("state"))
                elif action == "join":
                    result = LIVE_SESSIONS.join(room, client, body.get("nick"), user=user,
                                                host_key=body.get("hostKey"), title=body.get("title"),
                                                passcode=body.get("passcode"), ip=self._client_ip())
                else:
                    result = LIVE_SESSIONS.manage(room, str(body.get("action") or ""), user=user,
                                                  host_key=body.get("hostKey"), client=client or None,
                                                  target=body.get("target"), approval=body.get("approval"),
                                                  value=body.get("value"))
        except live_sessions.LiveError as error:
            retry = error.extra.get("retryAfter")
            self._send_json(error.status, error.payload(), headers={"Retry-After": str(retry)} if retry else None)
            return
        except AuthError as error:
            self._send_json(error.status, {"error": error.message})
            return
        self._send_json(200, result)

    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path.startswith("/api/admin/") and not self._admin_second_step_ok():
            return

        if path == "/healthz":
            self._send_json(200, {"status": "ok"})
            return

        if path == "/api/live/mine":
            self._handle_live_session("", "mine")
            return
        match = re.fullmatch(r"/api/live/([^/]+)", path)
        if match:
            self._handle_live_session(match.group(1), "wait")
            return

        match = re.fullmatch(r"/api/model/status/([A-Za-z0-9_-]+)", path)
        if match:
            job = get_job(match.group(1))
            if job is None:
                self._send_json(404, {"error": "not found"})
                return
            self._send_json(200, {
                "progress": job["progress"],
                "status": job["status"],
                "message": job["message"],
                "modelUrl": job.get("model_url"),
                # A point cloud's quick preview (LAS) while its tiles are built.
                "previewUrl": job.get("preview_url"),
                "imageUrls": job.get("image_urls", []),
                "validation": job.get("validation"),
            })
            return

        match = re.fullmatch(r"/api/model/validation/([A-Za-z0-9_-]+)", path)
        if match:
            try:
                report = json.loads(validation_path(match.group(1)).read_text("utf-8"))
            except (OSError, ValueError):
                self._send_json(404, {"error": "not found"})
                return
            self._send_json(200, report)
            return

        if path == "/api/geo/config":
            self._send_json(200, {"enabled": geonames.INDEX.state == "ready", "state": geonames.INDEX.state})
            return

        if path == "/api/ai/config":
            user = self._current_user()
            self._send_json(200, ai.config(user, self._is_business_caller(user)))
            return

        # How the reading of an old map goes (worker/ai.py, start_old_map).
        match = re.fullmatch(r"/api/ai/old-map/([0-9a-f]{32})", path)
        if match:
            try:
                self._send_json(200, ai.old_map_job(match.group(1)))
            except ai.AIError as exc:
                self._send_json(exc.status, exc.payload())
            return

        if path == "/api/auth/config":
            self._send_json(200, {
                "mode": AUTH.mode,
                "registration": AUTH.registration,
                "passwordReset": AUTH.enabled and mailer.password_reset_enabled(),
                "maxUploadBytes": MAX_UPLOAD_BYTES,
                # Cloudflare Turnstile before a login, a registration...
                # (turnstile.py): the widget's site key and where it shows.
                "turnstile": turnstile.public_config(),
            })
            return

        if path == "/api/auth/me":
            user = self._current_user()
            payload = {
                "user": user["username"] if user else None,
                "role": user["role"] if user else None,
                "plan": user.get("plan") if user else None,
            }
            # An admin's second step for the admin pages (exadmin/main.js).
            if user and user["role"] == "admin":
                payload["twoFactor"] = {
                    "required": ADMIN_2FA,
                    "enabled": bool(user.get("twoFactor")),
                    "state": self._second_step_state(user),
                    "recoveryLeft": AUTH.two_factor_status(user["username"])["recoveryLeft"],
                    "rememberDays": ADMIN_2FA_REMEMBER_DAYS,
                    "remembered": bool(user.get("twoFactor")) and self._device_remembered(user),
                }
            self._send_json(200, payload)
            return

        if path == "/api/jobs":
            self._send_json(200, {"jobs": list_jobs(self._current_user())})
            return

        if path == "/api/limits":
            user = self._current_user()
            key, username, limits = self._limit_context(user)
            self._send_json(200, {
                "limits": limits,
                "usage": LIMITS.usage(key, username, active_jobs_for(key)),
                "maxConcurrentConversions": MAX_CONCURRENT_CONVERSIONS,
            })
            return

        if path == "/api/admin/users":
            admin = self._require_admin()
            if admin is None:
                return
            users = AUTH.list_users()
            for user in users:
                key = Limits.key_for(user, "")
                user["effectiveLimits"] = Limits.effective_limits(user, user.get("limits"))
                user["usage"] = LIMITS.usage(key, user["username"], active_jobs_for(key))
            self._send_json(200, {
                "users": users,
                "defaultLimits": default_limits(),
                # What accounts with the app's Business plan start from.
                "businessLimits": account_business_limits(),
            })
            return

        match = re.fullmatch(r"/api/jobs/([A-Za-z0-9_-]+)/metadata", path)
        if match:
            self._handle_metadata_get(match.group(1))
            return

        if path == "/api/admin/models":
            if self._require_admin() is None:
                return
            self._send_json(200, admin_models())
            return

        if path == "/api/admin/audit":
            if self._require_admin() is None:
                return
            query = parse_qs(urlparse(self.path).query)

            def number(name):
                try:
                    return int(query[name][0])
                except (KeyError, ValueError, IndexError):
                    return None

            limit = max(1, min(500, number("limit") or 100))
            entries = AUDIT.entries(limit + 1, before=number("before"),
                                    admin=(query.get("admin") or [None])[0] or None,
                                    action=(query.get("action") or [None])[0] or None)
            self._send_json(200, {"entries": entries[:limit], "more": len(entries) > limit})
            return

        if path == "/api/admin/summary":
            if self._require_admin() is None:
                return
            self._send_json(200, admin_summary())
            return

        if path == "/api/admin/stats":
            if self._require_admin() is None:
                return
            self._send_json(200, admin_stats())
            return

        if path == "/api/admin/reports":
            if self._require_admin() is None:
                return
            self._send_json(200, self._admin_reports_payload())
            return

        if path == "/api/manifests":
            self._send_json(200, {"manifests": manifests.list_names(MANIFESTS_DIR)})
            return
        match = re.fullmatch(r"/api/manifests/([^/]+)\.json", path)
        if match:
            self._serve_manifest(match.group(1))
            return
        match = re.fullmatch(r"/api/manifests/([^/]+)/([^/]+\.png)", path)
        if match:
            self._serve_manifest_image(match.group(1), match.group(2))
            return

        if path == "/api/examples/thumbnails":
            self._send_json(200, {"thumbnails": example_thumbnails.list_sets(EXAMPLE_THUMBNAILS_DIR)})
            return
        match = re.fullmatch(r"/api/examples/thumbnails/([^/]+)/([^/]+\.png)", path)
        if match:
            self._serve_example_thumbnail(match.group(1), match.group(2))
            return

        match = re.match(r"/files/([A-Za-z0-9_-]+)/(.+)", path)
        if match:
            self._serve_file(match.group(1), match.group(2))
            return

        self._send_json(404, {"error": "not found"})

    def do_POST(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path.startswith("/api/admin/") and not self._admin_second_step_ok():
            return
        match = re.fullmatch(r"/api/auth/2fa/(setup|enable|verify|forget-devices)", path)
        if match:
            self._handle_two_factor(match.group(1))
            return
        match = re.fullmatch(r"/api/live/([^/]+?)(?:/(join|manage))?", path)
        if match:
            self._handle_live_session(match.group(1), match.group(2) or "publish")
            return
        if path == "/api/model/create":
            self._handle_create()
            return
        if path == "/api/model/create-from-url":
            self._handle_create_from_url()
            return
        if path == "/api/model/upload/start":
            self._handle_upload_start()
            return
        match = re.fullmatch(r"/api/model/upload/([0-9a-f]{32})/finish", path)
        if match:
            self._handle_upload_finish(match.group(1))
            return
        # The viewer's "Render preview". /api/editor/upload-thumbnail is the
        # Drupal module's route; still accepted here for older viewers.
        if path in ("/api/model/thumbnail", "/api/editor/upload-thumbnail"):
            self._handle_thumbnail_upload()
            return
        match = re.fullmatch(r"/api/manifests/([^/]+)/thumbnails", path)
        if match:
            self._handle_manifest_thumbnails(match.group(1))
            return
        if path == "/api/examples/thumbnails":
            self._handle_example_thumbnails()
            return
        # The viewer's "Save settings" (metadata-persistence.js); the Drupal
        # module has /api/editor/save-metadata for the same.
        if path == "/api/model/settings":
            self._handle_settings_save()
            return
        match = re.fullmatch(r"/api/auth/(register|login|logout|delete-account|change-password|forgot-password|reset-password)", path)
        if match:
            self._handle_auth(match.group(1))
            return
        if path == "/api/geo/places":
            self._handle_geo_places()
            return
        match = re.fullmatch(r"/api/ai/(validation)/([A-Za-z0-9_-]+)|/api/ai/(ifc-query|variants|old-map)", path)
        if match:
            self._handle_ai(match.group(1) or match.group(3), match.group(2))
            return
        match = re.fullmatch(r"/api/app/(link|sync|unlink)", path)
        if match:
            self._handle_app_plan(match.group(1))
            return
        match = re.fullmatch(r"/api/jobs/([A-Za-z0-9_-]+)/visibility", path)
        if match:
            self._handle_visibility(match.group(1))
            return
        match = re.fullmatch(r"/api/jobs/([A-Za-z0-9_-]+)/metadata", path)
        if match:
            self._handle_metadata_save(match.group(1))
            return
        match = re.fullmatch(r"/api/jobs/([A-Za-z0-9_-]+)/report", path)
        if match:
            self._handle_report(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/reports/([0-9a-f]{16})", path)
        if match:
            self._handle_admin_resolve_report(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/jobs/([A-Za-z0-9_-]+)", path)
        if match:
            self._handle_admin_update_job(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)/limits", path)
        if match:
            self._handle_admin_set_limits(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)/plan", path)
        if match:
            self._handle_admin_set_plan(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)/2fa-reset", path)
        if match:
            self._handle_admin_two_factor_reset(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)/reject", path)
        if match:
            self._handle_admin_reject_user(match.group(1))
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)/(approve|disable|promote|demote)", path)
        if match:
            self._handle_admin_user_action(match.group(1), match.group(2))
            return
        self._send_json(404, {"error": "not found"})

    def do_PUT(self) -> None:
        path = unquote(urlparse(self.path).path)
        match = re.fullmatch(r"/api/model/upload/([0-9a-f]{32})", path)
        if match:
            self._handle_upload_chunk(match.group(1))
            return
        self._send_json(404, {"error": "not found"})

    def do_DELETE(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path.startswith("/api/admin/") and not self._admin_second_step_ok():
            return
        match = re.fullmatch(r"/api/admin/users/([A-Za-z0-9_.-]+)", path)
        if match:
            self._handle_admin_delete_user(match.group(1))
            return
        match = re.fullmatch(r"/api/jobs/([A-Za-z0-9_-]+)", path)
        if match:
            self._handle_delete(match.group(1))
            return
        if path == "/api/examples/thumbnails":
            self._handle_example_thumbnails_delete()
            return
        self._send_json(404, {"error": "not found"})

    def _handle_visibility(self, job_id: str) -> None:
        """POST /api/jobs/<id>/visibility {"private": bool}: whether others
        see the model in their list - for its owner and admins (who may
        delete it, can_delete_job). Needs accounts: without them nobody
        owns a model."""
        user = self._require_user()
        if user is None:
            return
        if not AUTH.enabled:
            self._send_json(404, {"error": "Accounts are not enabled."})
            return
        if not (JOBS_DIR / job_id).is_dir():
            self._send_json(404, {"error": "not found"})
            return
        if not can_delete_job(job_id, user):
            self._send_json(403, {"error": "You can only change your own uploads"})
            return
        try:
            private = self._read_json_body().get("private")
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        if not isinstance(private, bool):
            self._send_json(400, {"error": "private must be true or false"})
            return
        owner = read_owner(job_id)
        if private and not (owner and owner.get("user")):
            self._send_json(400, {"error": "A model without an owner cannot be private"})
            return
        update_owner(job_id, {"private": private})
        owner = owner or {}
        if user.get("role") == "admin" and owner.get("user") != user["username"]:
            AUDIT.record(user["username"], "visibility", job_id,
                         {"name": owner.get("filename") or "", "owner": owner.get("user"), "private": private})
        self._send_json(200, {"status": "ok", "private": private})

    def _handle_metadata_get(self, job_id: str) -> None:
        """GET /api/jobs/<id>/metadata: the model's name, type... (null when
        added without them) and whether the caller may change them. A
        private model's only to those who see it in the list."""
        job_dir = JOBS_DIR / job_id
        user = self._current_user()
        if not job_dir.is_dir() or not can_see_job(read_owner(job_id), user):
            self._send_json(404, {"error": "not found"})
            return
        self._send_json(200, {
            "metadata": model_metadata.read(job_dir),
            "canEdit": can_delete_job(job_id, user),
        })

    def _handle_metadata_save(self, job_id: str) -> None:
        """POST /api/jobs/<id>/metadata {name, type, author, copyright,
        license, date, location, unit, description}: entered when the model
        is added, changed later - by its owner (and admins), like
        deleting it (can_delete_job). The whole set each time."""
        user = self._require_user()
        if user is None:
            return
        job_dir = JOBS_DIR / job_id
        if not job_dir.is_dir():
            self._send_json(404, {"error": "not found"})
            return
        if not can_delete_job(job_id, user):
            self._send_json(403, {"error": "You can only describe your own uploads"})
            return
        try:
            # The description's 4000 characters, up to 4 bytes each, and the rest.
            metadata = model_metadata.validate(self._read_json_body(32768))
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        except model_metadata.MetadataError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        stored = model_metadata.write(job_dir, metadata, user.get("username") if user else None)
        self._send_json(200, {"status": "ok", "metadata": stored})

    def _handle_delete(self, job_id: str) -> None:
        user = self._require_user()
        if user is None:
            return
        job_dir = JOBS_DIR / job_id
        if not job_dir.is_dir():
            self._send_json(404, {"error": "not found"})
            return
        if not can_delete_job(job_id, user or None):
            self._send_json(403, {"error": "You can only delete your own uploads"})
            return
        owner = read_owner(job_id) or {}
        remove_job(job_id, self.headers.get("Host", ""))
        # An admin deleting someone else's model (or one without an owner).
        if user and user.get("role") == "admin" and owner.get("user") != user["username"]:
            AUDIT.record(user["username"], "delete-model", job_id,
                         {"name": owner.get("filename") or "", "owner": owner.get("user")})
        self._send_json(200, {"status": "deleted"})

    def _handle_create(self) -> None:
        # Authenticate before reading the (up to MAX_UPLOAD_BYTES) body, so
        # anonymous clients can't make the worker buffer uploads.
        user = self._require_user()
        if user is None:
            return
        # Likewise check the limits (using the declared size) before reading
        # the body; reserve() below re-checks them atomically.
        key, username, limits = self._limit_context(user)
        declared_size = int(self.headers.get("Content-Length", "0") or 0)
        try:
            LIMITS.check(key, username, limits, declared_size, active_jobs_for(key))
        except LimitError as exc:
            self._send_limit_error(exc)
            return
        try:
            filename, content = parse_multipart_file(self)
        except UploadTooLarge as exc:
            self._send_json(413, {"error": str(exc)})
            return
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return

        ext = Path(filename).suffix.lower().lstrip(".")
        if ext not in SUPPORTED_FORMATS | ARCHIVE_FORMATS:
            self._send_json(400, {"error": f"Unsupported file type: .{ext}"})
            return
        self._start_job(user, key, username, limits, filename, content, private=self._query_flag("private"))

    def _query_flag(self, name: str) -> bool:
        return parse_qs(urlparse(self.path).query).get(name, [""])[0].lower() in ("1", "true", "yes")

    def _handle_create_from_url(self) -> None:
        """POST /api/model/create-from-url {"url": ...}: the worker downloads
        the model (remote_fetch.py: public http(s) only, the upload size cap
        and formats) and converts it like an uploaded file."""
        user = self._require_user()
        if user is None:
            return
        try:
            data = self._read_json_body()
            url = str(data.get("url", "")).strip()
            private = data.get("private") is True
            remote_fetch.check_url(url)
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        except remote_fetch.FetchError as exc:
            self._send_json(exc.status, {"error": str(exc)})
            return
        # The size is unknown until downloaded: check everything else first,
        # reserve() below re-checks with the real size.
        key, username, limits = self._limit_context(user)
        try:
            LIMITS.check(key, username, limits, 0, active_jobs_for(key))
        except LimitError as exc:
            self._send_limit_error(exc)
            return
        try:
            filename, content = remote_fetch.fetch(url, MAX_UPLOAD_BYTES, SUPPORTED_FORMATS | ARCHIVE_FORMATS)
        except remote_fetch.FetchError as exc:
            self._send_json(exc.status, {"error": str(exc)})
            return
        filename = re.sub(r"[^A-Za-z0-9_.-]", "_", Path(filename).name).lstrip(".") or "model"
        self._start_job(user, key, username, limits, filename, content, private=private)

    def _start_job(self, user, key, username, limits, filename: str, content: bytes = None, source: Path = None,
                   cleanup: Path = None, private: bool = False) -> None:
        """Converts `content`, or the file `source` (moved into the job;
        the folder `cleanup` is then deleted, before the answer). `private`:
        left out of the model list for others (write_owner)."""
        ext = Path(filename).suffix.lower().lstrip(".")
        size = len(content) if content is not None else source.stat().st_size
        try:
            job_id = LIMITS.reserve(
                key, username, limits, size,
                active_jobs_fn=lambda: active_jobs_for(key),
                create_job=lambda: new_job(key),
            )
        except LimitError as exc:
            self._send_limit_error(exc)
            return
        input_dir = JOBS_DIR / job_id / "input"
        input_dir.mkdir(parents=True, exist_ok=True)
        input_path = input_dir / Path(filename).name
        if content is not None:
            input_path.write_bytes(content)
        else:
            shutil.move(str(source), input_path)
            if cleanup:
                shutil.rmtree(cleanup, ignore_errors=True)
        write_owner(job_id, user.get("username") if user else None, input_path.name, size, private)

        thread = threading.Thread(target=run_pipeline, args=(job_id, input_path, ext), daemon=True)
        thread.start()

        self._send_json(200, {"entity_id": job_id, "status": "started"})

    def _handle_upload_start(self) -> None:
        """POST /api/model/upload/start {"name", "size"}: an upload sent in
        pieces (PUT /api/model/upload/<id>), checked against the formats,
        the size cap and the limits before any of it is sent."""
        user = self._require_user()
        if user is None:
            return
        try:
            data = self._read_json_body()
        except AuthError as exc:
            self._send_json(exc.status, {"error": exc.message})
            return
        filename = re.sub(r"[^A-Za-z0-9_.-]", "_", Path(str(data.get("name", ""))).name).lstrip(".") or "model"
        try:
            size = int(data.get("size"))
        except (TypeError, ValueError):
            size = 0
        if size <= 0:
            self._send_json(400, {"error": "Empty upload"})
            return
        if size > MAX_UPLOAD_BYTES:
            self._send_json(413, {"error": f"Upload exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit"})
            return
        ext = Path(filename).suffix.lower().lstrip(".")
        if ext not in SUPPORTED_FORMATS | ARCHIVE_FORMATS:
            self._send_json(400, {"error": f"Unsupported file type: .{ext}"})
            return
        key, username, limits = self._limit_context(user)
        try:
            LIMITS.check(key, username, limits, size, active_jobs_for(key))
        except LimitError as exc:
            self._send_limit_error(exc)
            return
        remove_expired_uploads()
        upload_id = uuid.uuid4().hex
        upload_dir = UPLOADS_DIR / upload_id
        (upload_dir / "pieces").mkdir(parents=True)
        (upload_dir / "meta.json").write_text(json.dumps({
            "key": key, "name": filename, "size": size, "chunkBytes": UPLOAD_CHUNK_BYTES,
            "private": data.get("private") is True,
        }), "utf-8")
        self._send_json(200, {"uploadId": upload_id, "chunkBytes": UPLOAD_CHUNK_BYTES})

    def _own_upload(self, upload_id: str):
        """(user, key, username, limits, directory, meta) of the caller's
        unfinished upload, or None after sending an error."""
        user = self._require_user()
        if user is None:
            return None
        found = read_upload(upload_id)
        key, username, limits = self._limit_context(user)
        if found is None or found[1].get("key") != key:
            self._send_json(404, {"error": "No such upload"})
            return None
        return user, key, username, limits, found[0], found[1]

    def _handle_upload_chunk(self, upload_id: str) -> None:
        """PUT /api/model/upload/<id>?offset=N: the piece of the file that
        starts at byte N, a multiple of the upload's chunkBytes; all but the
        last are that long. Pieces come several at once, in any order; one
        sent again (a retry) replaces itself."""
        owned = self._own_upload(upload_id)
        if owned is None:
            return
        upload_dir, meta = owned[4], owned[5]
        chunk = meta["chunkBytes"]
        try:
            offset = int(parse_qs(urlparse(self.path).query).get("offset", ["-1"])[0])
        except ValueError:
            offset = -1
        length = int(self.headers.get("Content-Length", "0") or 0)
        if offset < 0 or offset >= meta["size"] or offset % chunk:
            self._send_json(400, {"error": "Invalid offset"})
            return
        if length != min(chunk, meta["size"] - offset):
            self._send_json(413 if length > chunk else 400, {"error": "Invalid piece size"})
            return
        content = self.rfile.read(length)
        if len(content) != length:
            self._send_json(400, {"error": "Incomplete piece"})
            return
        # Written aside and renamed: a piece is there whole or not at all.
        piece = upload_dir / "pieces" / str(offset)
        partial = piece.with_name(f"{offset}.{uuid.uuid4().hex}.tmp")
        partial.write_bytes(content)
        partial.replace(piece)
        self._send_json(200, {"received": upload_received(upload_dir)})

    def _handle_upload_finish(self, upload_id: str) -> None:
        """POST /api/model/upload/<id>/finish: joins the pieces and converts
        the file, like POST /api/model/create. 409 with the missing offsets
        while any piece is missing."""
        owned = self._own_upload(upload_id)
        if owned is None:
            return
        user, key, username, limits, upload_dir, meta = owned
        with UPLOADS_LOCK:
            if read_upload(upload_id) is None:
                self._send_json(404, {"error": "No such upload"})
                return
            chunk, size = meta["chunkBytes"], meta["size"]
            pieces = upload_dir / "pieces"
            missing = [
                offset for offset in range(0, size, chunk)
                if not (pieces / str(offset)).is_file()
                or (pieces / str(offset)).stat().st_size != min(chunk, size - offset)
            ]
            if missing:
                self._send_json(409, {
                    "error": "Upload incomplete", "received": upload_received(upload_dir), "missing": missing[:100],
                })
                return
            data_path = upload_dir / "data"
            with data_path.open("wb") as joined:
                for offset in range(0, size, chunk):
                    with (pieces / str(offset)).open("rb") as part:
                        shutil.copyfileobj(part, joined, 1024 * 1024)
            shutil.rmtree(pieces, ignore_errors=True)
            self._start_job(
                user, key, username, limits, meta["name"], source=data_path, cleanup=upload_dir,
                private=meta.get("private") is True,
            )

    def _handle_thumbnail_upload(self) -> None:
        """The viewer's thumbnails: a PNG saved as the model's <name>_<view>.png
        in its views/ folder - the files the Blender render writes too.
        `view` is side0..side315 or top ("Generate thumbnails" sends each);
        without it side45, the main thumbnail ("Change main thumbnail", like
        Drupal's ThumbnailUploadController). `path` is the model's folder URL
        (/files/<job>/...)."""
        user = self._require_user()
        if user is None:
            return
        try:
            fields, files = parse_multipart_form(self, MAX_THUMBNAIL_BYTES)
        except UploadTooLarge as exc:
            self._send_json(413, {"error": str(exc)})
            return
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return

        image = files.get("data")
        if not image or not image.startswith(b"\x89PNG\r\n\x1a\n"):
            self._send_json(415, {"error": "Expected a PNG image"})
            return
        name = re.sub(r"[^A-Za-z0-9_.-]", "_", fields.get("filename", "")).strip(".")
        if not name:
            self._send_json(400, {"error": "Invalid filename"})
            return
        # One of the views render.py writes ("Generate thumbnails" sends all).
        view = fields.get("view", "") or "side45"
        if view not in THUMBNAIL_VIEWS:
            self._send_json(400, {"error": "Invalid view"})
            return
        match = re.fullmatch(r"/files/([A-Za-z0-9_-]+)(?:/(.*))?", unquote(urlparse(fields.get("path", "")).path))
        if not match or not JOB_ID_RE.fullmatch(match.group(1)):
            self._send_json(400, {"error": "Not an uploaded model"})
            return
        job_id = match.group(1)
        job_root = (JOBS_DIR / job_id / "input").resolve()
        model_dir = (job_root / (match.group(2) or "")).resolve()
        if not (model_dir == job_root or str(model_dir).startswith(str(job_root) + os.sep)) or not model_dir.is_dir():
            self._send_json(404, {"error": "not found"})
            return
        if not can_delete_job(job_id, user or None):
            self._send_json(403, {"error": "You can only change your own uploads"})
            return

        views_dir = model_dir / "views"
        views_dir.mkdir(exist_ok=True)
        target = views_dir / f"{name}_{view}.png"
        target.write_bytes(image)
        image_url = thumbnail_url(job_id, target, job_root)
        plain_url = image_url.split("?")[0]
        with JOBS_LOCK:
            job = JOBS.get(job_id)
            if job is not None:
                # Replaces an older version of the same view.
                urls = [url for url in job.get("image_urls", []) if url.split("?")[0] != plain_url]
                job["image_urls"] = sorted(
                    [*urls, image_url], key=lambda url: (not url.split("?")[0].endswith("_side45.png"), url))
        # Cloudflare's copies of the older render (any ?v=, or none).
        cloudflare.purge_paths_async([plain_url], self.headers.get("Host", ""))
        self._send_json(200, {"message": f"Thumbnail saved ({len(image)} bytes)", "imageUrl": image_url})

    def _handle_manifest_thumbnails(self, name: str) -> None:
        """The viewer's "Generate thumbnails" / "Change main thumbnail" for
        one of its bundled AIM3D manifests (manifests/<name>.json): admins
        only. Multipart: `manifest` (the manifest as shown, JSON), `baseUrl`
        (where the client reaches /api/manifests/<name>/) and a PNG per view
        (side0..side315, top). Answers {manifest}: the manifest with the new
        thumbnails, served from now on by GET /api/manifests/<name>.json."""
        if self._require_admin() is None:
            return
        if not manifests.valid_name(name):
            self._send_json(400, {"error": "Invalid manifest name"})
            return
        try:
            fields, files = parse_multipart_form(self, MAX_THUMBNAIL_BYTES * len(manifests.VIEWS))
        except UploadTooLarge as exc:
            self._send_json(413, {"error": str(exc)})
            return
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        try:
            manifest = json.loads(fields.get("manifest", ""))
            if not isinstance(manifest, dict):
                raise ValueError
        except ValueError:
            self._send_json(400, {"error": "Expected the manifest as a JSON object"})
            return
        base_url = fields.get("baseUrl", "")
        if not manifests.valid_base_url(base_url, name):
            self._send_json(400, {"error": "Invalid baseUrl"})
            return
        images = {view: data for view, data in files.items() if view in manifests.VIEWS}
        if not images or len(images) != len(files):
            self._send_json(400, {"error": "Expected PNG images named by their view"})
            return
        if any(not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > MAX_THUMBNAIL_BYTES for data in images.values()):
            self._send_json(415, {"error": "Expected PNG images"})
            return
        saved = manifests.save(MANIFESTS_DIR, name, manifest, base_url, images)
        # Cloudflare's copies of the older renders (any ?v=, or none).
        cloudflare.purge_paths_async(
            [urlparse(f"{base_url}{name}_{view}.png").path for view in images], self.headers.get("Host", ""))
        self._send_json(200, {"manifest": saved})

    def _handle_example_thumbnails(self) -> None:
        """The viewer's "Generate thumbnails" / "Change main thumbnail" on
        one of its bundled example models: admins only. Multipart: `dir` and
        `basename` (the set's name, example_thumbnails.py) and a PNG per view
        (side0..side315, top). Answers {key, views, version}."""
        if self._require_admin() is None:
            return
        try:
            fields, files = parse_multipart_form(self, MAX_THUMBNAIL_BYTES * len(example_thumbnails.VIEWS))
        except UploadTooLarge as exc:
            self._send_json(413, {"error": str(exc)})
            return
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        folder, basename = fields.get("dir", ""), fields.get("basename", "")
        if not (example_thumbnails.valid_name(folder) and example_thumbnails.valid_name(basename)):
            self._send_json(400, {"error": "Invalid example name"})
            return
        images = {view: data for view, data in files.items() if view in example_thumbnails.VIEWS}
        if not images or len(images) != len(files):
            self._send_json(400, {"error": "Expected PNG images named by their view"})
            return
        if any(not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > MAX_THUMBNAIL_BYTES for data in images.values()):
            self._send_json(415, {"error": "Expected PNG images"})
            return
        saved = example_thumbnails.save(EXAMPLE_THUMBNAILS_DIR, folder, basename, images)
        cloudflare.purge_paths_async(
            [f"/api/examples/thumbnails/{folder}/{basename}_{view}.png" for view in images], self.headers.get("Host", ""))
        self._send_json(200, {"key": f"{folder}/{basename}", **saved})

    def _handle_example_thumbnails_delete(self) -> None:
        """DELETE /api/examples/thumbnails?dir=&basename=: admins remove a
        set rendered in the viewer - the bundled renders show again."""
        if self._require_admin() is None:
            return
        query = parse_qs(urlparse(self.path).query)
        folder, basename = query.get("dir", [""])[0], query.get("basename", [""])[0]
        if not (example_thumbnails.valid_name(folder) and example_thumbnails.valid_name(basename)):
            self._send_json(400, {"error": "Invalid example name"})
            return
        removed = example_thumbnails.delete(EXAMPLE_THUMBNAILS_DIR, folder, basename)
        self._send_json(200 if removed else 404, {"removed": removed} if removed else {"error": "not found"})

    def _serve_example_thumbnail(self, folder: str, filename: str) -> None:
        match = example_thumbnails.IMAGE_RE.fullmatch(filename)
        target = example_thumbnails.image_path(EXAMPLE_THUMBNAILS_DIR, folder, match.group(1), match.group(2)) \
            if match else None
        if target is None or not target.is_file():
            self._send_json(404, {"error": "not found"})
            return
        # The viewer asks for them versioned (?v=, the set's newest image).
        versioned = "v" in parse_qs(urlparse(self.path).query)
        headers = {
            "Cache-Control": "public, max-age=2592000, s-maxage=2592000" if versioned
            else "public, max-age=300, s-maxage=2592000",
            "Last-Modified": formatdate(target.stat().st_mtime, usegmt=True),
            "Access-Control-Allow-Origin": "*",
        }
        static_files.send_file(self, target, "image/png", headers)

    def _serve_manifest(self, name: str) -> None:
        manifest = manifests.read_manifest(MANIFESTS_DIR, name) if manifests.valid_name(name) else None
        if manifest is None:
            self._send_json(404, {"error": "not found"})
            return
        # Rewritten in place, like the bundled manifests (docker/nginx.conf).
        body = json.dumps(manifest, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _serve_manifest_image(self, name: str, filename: str) -> None:
        match = re.fullmatch(rf"{re.escape(name)}_([a-z0-9]+)\.png", filename)
        target = manifests.image_path(MANIFESTS_DIR, name, match.group(1)) \
            if match and match.group(1) in manifests.VIEWS and manifests.valid_name(name) else None
        if target is None or not target.is_file():
            self._send_json(404, {"error": "not found"})
            return
        # The manifest hands them out versioned (?v=), like a model's views.
        versioned = "v" in parse_qs(urlparse(self.path).query)
        headers = {
            "Cache-Control": "public, max-age=2592000, s-maxage=2592000" if versioned
            else "public, max-age=300, s-maxage=2592000",
            "Last-Modified": formatdate(target.stat().st_mtime, usegmt=True),
            "Access-Control-Allow-Origin": "*",
        }
        static_files.send_file(self, target, "image/png", headers)

    def _handle_settings_save(self) -> None:
        """The viewer's "Save settings": the model's transforms, camera,
        lights, edited materials and annotations as <model dir>/metadata/<file>_viewer.json -
        the file and place Drupal's SaveMetadataController uses, read back
        by the viewer (metadata.js) when the model opens. Body: {path: the
        model's folder URL (/files/<job>/...), filename, content: the JSON}.
        Only the uploader or an admin, like thumbnails."""
        user = self._require_user()
        if user is None:
            return
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > MAX_SETTINGS_BYTES:
            self._send_json(413 if length > 0 else 400, {"error": "Invalid request body"})
            return
        try:
            data = json.loads(self.rfile.read(length))
            content = data["content"]
            settings = json.loads(content) if isinstance(content, str) else content
            if not isinstance(settings, dict):
                raise ValueError
        except (ValueError, KeyError, TypeError):
            self._send_json(400, {"error": "Expected {path, filename, content} with the settings as a JSON object"})
            return
        filename = str(data.get("filename", ""))
        # The model's own file name, next to which the settings go.
        if not filename or filename.startswith(".") or "/" in filename or "\\" in filename or "\0" in filename:
            self._send_json(400, {"error": "Invalid filename"})
            return
        match = re.fullmatch(r"/files/([A-Za-z0-9_-]+)(?:/(.*))?", unquote(urlparse(str(data.get("path", ""))).path))
        if not match or not JOB_ID_RE.fullmatch(match.group(1)):
            self._send_json(400, {"error": "Not an uploaded model"})
            return
        job_id = match.group(1)
        job_root = (JOBS_DIR / job_id / "input").resolve()
        model_dir = (job_root / (match.group(2) or "")).resolve()
        if not (model_dir == job_root or str(model_dir).startswith(str(job_root) + os.sep)) or not (model_dir / filename).is_file():
            self._send_json(404, {"error": "not found"})
            return
        if not can_delete_job(job_id, user or None):
            self._send_json(403, {"error": "You can only change your own uploads"})
            return
        target = model_dir / "metadata" / f"{filename}_viewer.json"
        target.parent.mkdir(exist_ok=True)
        partial = target.with_name(target.name + ".tmp")
        partial.write_text(json.dumps(settings, indent="\t", ensure_ascii=False), "utf-8")
        partial.replace(target)
        # Its gzip copy (static_files.py) is of the old settings.
        for stale in (target.with_name(target.name + ".gz"), target.with_name(target.name + ".nogz")):
            stale.unlink(missing_ok=True)
        url = f"/files/{job_id}/{target.relative_to(job_root)}"
        cloudflare.purge_paths_async([url], self.headers.get("Host", ""))
        self._send_json(200, {"message": "Settings saved", "url": url})

    def _serve_file(self, job_id: str, rel_path: str, head: bool = False) -> None:
        job_root = (JOBS_DIR / job_id / "input").resolve()
        target = (job_root / rel_path).resolve()
        if (
            not str(target).startswith(str(job_root) + os.sep)
            or not target.is_file()
            or static_files.is_derived_file(target)
        ):
            self._send_json(404, {"error": "not found"})
            return

        # Converted output never changes under its URL (job ids are random),
        # so browsers and Cloudflare may keep it; Cloudflare's copy is purged
        # when the job is deleted (_handle_delete). views/*.png thumbnails
        # are overwritten in place by "Render preview": the API hands them
        # out versioned (thumbnail_url), and an unversioned URL - from a
        # manifest or an older client - only stays in the browser briefly.
        versioned = "v" in parse_qs(urlparse(self.path).query)
        if "metadata" in Path(rel_path).parts and rel_path.endswith("_viewer.json"):
            # Saved settings, rewritten in place ("Save settings").
            cache_control = "no-cache"
        elif "views" in Path(rel_path).parts and not versioned:
            cache_control = "public, max-age=300, s-maxage=2592000"
        else:
            cache_control = "public, max-age=2592000, s-maxage=2592000"
        headers = {
            "Cache-Control": cache_control,
            "Last-Modified": formatdate(target.stat().st_mtime, usegmt=True),
            "Access-Control-Allow-Origin": "*",
        }
        content_type = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        # Ranges (Potree's octree.bin), gzip, ETag: see static_files.py.
        static_files.send_file(self, target, content_type, headers, head=head)


def rebuild_splats_cli(args) -> None:
    """admin rebuild-splats [--force] [<job id> ...]: the level-of-detail
    .rad (splats.py) and the surface volume (splat_volume.py) of every splat
    upload that has none - uploaded before they were built, or when it
    failed. --force rebuilds the existing ones too (new build-lod or
    WORKER_SPLAT_LOD_ARGS), purging their cached copies from Cloudflare.
    Without build-lod only the volumes are built. GET /api/jobs reads the jobs from
    disk, so the new .rad is served without a restart."""
    force = "--force" in args
    job_ids = [arg for arg in args if arg != "--force"]
    lod = splats.available()
    if not lod and not splat_volume.available():
        sys.exit(f"build-lod not found ({splats.BUILD_LOD}) or WORKER_SPLAT_LOD=off, and WORKER_SPLAT_VOLUME=off")
    for job_id in job_ids:
        if not JOB_ID_RE.fullmatch(job_id) or not (JOBS_DIR / job_id / "input").is_dir():
            sys.exit(f"No such job: {job_id}")
    jobs = job_ids or sorted(
        d.name for d in JOBS_DIR.iterdir() if d.is_dir() and JOB_ID_RE.fullmatch(d.name) and (d / "input").is_dir()
    )
    counts = {"kept": 0, "built": 0, "failed": 0}
    volume_counts = {"kept": 0, "built": 0, "failed": 0}
    purge = []
    for job_id in jobs:
        job_root = JOBS_DIR / job_id / "input"
        for source in splats.sources(job_root, pointcloud.is_gaussian_splat_ply):
            had_rad = splats.expected_rad(source).is_file()
            rad = splats.expected_rad(source) if had_rad else None
            if lod:
                if not (had_rad and not force):
                    print(f"{job_id}  building  {source.relative_to(job_root)} ...", flush=True)
                result, rad = splats.rebuild(source, force=force, log_prefix=f"[job {job_id}]")
                counts[result] += 1
                name = rad.relative_to(job_root) if rad else "-"
                print(f"{job_id}  {result:<6}  {name}")
                if result == "built" and had_rad:
                    purge.append(f"/files/{job_id}/{rad.relative_to(job_root)}")
            # The surface volume (splat_volume.py) of the model as served.
            model = rad if rad and rad.is_file() else source
            had_volume = splat_volume.volume_path_for(model).is_file()
            v_result, volume = splat_volume.rebuild(source, model, force=force, log_prefix=f"[job {job_id}]")
            if v_result in volume_counts:
                volume_counts[v_result] += 1
                print(f"{job_id}  {v_result:<6}  {volume.relative_to(job_root) if volume else '-'}")
            if v_result == "built" and had_volume:
                purge.append(f"/files/{job_id}/{volume.relative_to(job_root)}")
    print(f"{counts['built']} built, {counts['kept']} kept (have a .rad; --force rebuilds), {counts['failed']} failed")
    print(f"Surface volumes: {volume_counts['built']} built, {volume_counts['kept']} kept, {volume_counts['failed']} failed")
    if purge and cloudflare.enabled():
        hosts = cloudflare.public_hosts()
        if not hosts:
            print("Cloudflare: set WORKER_PUBLIC_HOSTS to purge the rebuilt files' cached copies")
        else:
            try:
                cloudflare.purge_prefixes([host + path for host in hosts for path in purge])
                print(f"Cloudflare: purged {len(purge)} file(s)")
            except RuntimeError as exc:
                print(f"Cloudflare purge failed: {exc}")


def import_cli(args) -> None:
    """admin import <file> [--user <name>]: converts a file already on the
    server (e.g. copied in with docker cp) like an upload through the viewer,
    without the proxies' upload size limits. Runs in this process and waits
    for the result; GET /api/jobs reads the jobs from disk, so the model is
    listed without a restart. The running server's conversion slots
    (WORKER_MAX_CONCURRENT_CONVERSIONS) do not count it."""
    username = None
    paths = []
    rest = list(args)
    while rest:
        arg = rest.pop(0)
        if arg == "--user" and rest:
            username = rest.pop(0)
        else:
            paths.append(arg)
    if len(paths) != 1:
        sys.exit("usage: server.py admin import <file> [--user <name>]")
    source = Path(paths[0])
    if not source.is_file():
        sys.exit(f"No such file: {source}")
    ext = source.suffix.lower().lstrip(".")
    if ext not in SUPPORTED_FORMATS | ARCHIVE_FORMATS:
        sys.exit(f"Unsupported file format: .{ext}")
    if username and not any(u["username"] == username for u in AUTH.list_users()):
        sys.exit(f"No such user: {username}")

    job_id = new_job()
    filename = re.sub(r"[^A-Za-z0-9_.-]", "_", source.name).lstrip(".") or "model"
    input_dir = JOBS_DIR / job_id / "input"
    input_dir.mkdir(parents=True, exist_ok=True)
    input_path = input_dir / filename
    print(f"{job_id}  copying {source} ({source.stat().st_size / 1048576:.1f} MB) ...", flush=True)
    shutil.copyfile(source, input_path)
    write_owner(job_id, username, input_path.name, input_path.stat().st_size)

    thread = threading.Thread(target=run_pipeline, args=(job_id, input_path, ext), daemon=True)
    thread.start()
    last = None
    while thread.is_alive():
        thread.join(1)
        job = get_job(job_id) or {}
        state = (job.get("status"), job.get("progress"), job.get("message"))
        if state != last:
            last = state
            print(f"{job_id}  {state[1]:>3}%  {state[0]:<10} {state[2]}", flush=True)
    job = get_job(job_id) or {}
    if job.get("status") != "ready":
        sys.exit(f"{job_id}  failed: {job.get('message')}")
    print(f"{job_id}  ready  {job.get('model_url')}")


def admin_cli(args) -> None:
    """docker compose exec worker python3 /app/worker/server.py admin <command>"""
    commands = (
        "users | uploads | usage | limits <user> [key=value|key=default ...] | "
        "plan <user> [free|pro|business|enterprise|purchase] [days] | "
        "approve <user> | disable <user> | promote <user> | demote <user> | delete-user <user> | "
        "reports [all] | report <id> dismiss|remove-model|disable-user | audit [count] | 2fa-reset <user> | "
        "rebuild-splats [--force] [<job id> ...] | import <file> [--user <name>]"
    )
    if not args:
        sys.exit(f"usage: server.py admin {commands}")
    command, rest = args[0], args[1:]
    try:
        if command == "users":
            for u in AUTH.list_users():
                created = time.strftime("%Y-%m-%d", time.localtime(u["createdAt"]))
                print(f"{u['username']:<32} {u['email']:<32} {u['role']:<6} {u['status']:<9} created {created}")
        elif command == "uploads":
            rows = []
            for job_dir in JOBS_DIR.iterdir():
                if job_dir.is_dir() and JOB_ID_RE.fullmatch(job_dir.name):
                    owner = read_owner(job_dir.name) or {}
                    rows.append((owner.get("createdAt", 0), job_dir.name, owner.get("user") or "(none)",
                                 owner.get("filename", "?") + ("  [private]" if owner.get("private") else ""),
                                 owner.get("size", 0)))
            for created, job_id, user, filename, size in sorted(rows):
                when = time.strftime("%Y-%m-%d %H:%M", time.localtime(created)) if created else "unknown"
                print(f"{when}  {job_id}  {user:<20} {size / 1048576:8.1f} MB  {filename}")
        elif command == "usage":
            print(f"defaults: {default_limits()}  (0 = unlimited)")
            for u in AUTH.list_users():
                key = Limits.key_for(u, "")
                usage = LIMITS.usage(key, u["username"], 0)
                limits = Limits.effective_limits(u, u.get("limits"))
                print(
                    f"{u['username']:<32} uploads {usage['uploadsLastHour']}/{limits['uploadsPerHour'] or '-'} h, "
                    f"{usage['uploadsLastDay']}/{limits['uploadsPerDay'] or '-'} day  "
                    f"storage {usage['storageBytes'] / 1048576:.1f}/{limits['storageMb'] or '-'} MB  "
                    f"models {usage['models']}/{limits['maxModels'] or '-'}"
                )
        elif command == "limits" and rest:
            user, assignments = rest[0], rest[1:]
            if assignments:
                overrides = {}
                for assignment in assignments:
                    name, sep, value = assignment.partition("=")
                    if not sep:
                        sys.exit(f"expected key=value, got {assignment!r} (keys: {', '.join(LIMIT_KEYS)})")
                    overrides[name] = None if value == "default" else value
                try:
                    limits = AUTH.set_limits(user, normalize_overrides(overrides))
                except ValueError as exc:
                    sys.exit(str(exc))
                AUDIT.record(audit.CLI_ADMIN, "limits", user, {"limits": limits})
            record = next((u for u in AUTH.list_users() if u["username"] == user), None)
            if record is None:
                sys.exit(f"No such user: {user}")
            effective = Limits.effective_limits(record, record.get("limits"))
            for name in LIMIT_KEYS:
                source = "override" if name in record.get("limits", {}) else (
                    "business plan" if is_business_account(record) else "default")
                if record["role"] == "admin":
                    source = "admin"
                print(f"{name:<16} {effective[name] or 'unlimited':<10} ({source})")
        elif command == "plan" and rest:
            user = rest[0]
            if len(rest) > 1:
                # "purchase" drops the grant: only what was bought in the app.
                tier = None if rest[1] == "purchase" else rest[1]
                expires = time.time() + float(rest[2]) * 86400 if len(rest) > 2 else None
                AUTH.set_plan_grant(user, tier, expires)
                AUDIT.record(audit.CLI_ADMIN, "plan", user, {"tier": tier, "expiresAt": int(expires) if expires else None})
            record = next((u for u in AUTH.list_users() if u["username"] == user), None)
            if record is None:
                sys.exit(f"No such user: {user}")
            print(json.dumps(record["plan"], indent=2))
        elif command == "reports":
            for item in REPORTS.list(None if rest[:1] == ["all"] else "open"):
                when = time.strftime("%Y-%m-%d %H:%M", time.localtime(item["createdAt"]))
                state = item["status"] if item["status"] == "open" else f"{item['status']}: {item.get('action')}"
                print(f"{when}  {item['id']}  {item['jobId']}  {item.get('owner') or '(none)':<20} "
                      f"{item['reason']:<10} [{state}]  {item.get('details', '')[:60]}")
        elif command == "report" and len(rest) == 2:
            report = REPORTS.get(rest[0])
            if report is None:
                sys.exit(f"No such report: {rest[0]}")
            if rest[1] == "remove-model":
                remove_job(report["jobId"])
            elif rest[1] == "disable-user" and report.get("owner"):
                AUTH.update_user(report["owner"], status="disabled")
            REPORTS.resolve(rest[0], rest[1], "cli")
            AUDIT.record(audit.CLI_ADMIN, "report", report["jobId"], {
                "decision": rest[1], "reason": report.get("reason"), "owner": report.get("owner")})
            print(f"ok: {rest[1]} ({report['jobId']})")
        elif command == "2fa-reset" and len(rest) == 1:
            AUTH.two_factor_reset(rest[0])
            AUDIT.record(audit.CLI_ADMIN, "2fa-reset", rest[0])
            print(f"ok: two-step verification of {rest[0]} is off; set up again on the next visit of /exadmin/")
        elif command == "audit":
            count = int(rest[0]) if rest and rest[0].isdigit() else 50
            for entry in reversed(AUDIT.entries(count)):
                when = time.strftime("%Y-%m-%d %H:%M", time.localtime(entry["at"]))
                details = json.dumps(entry["details"], sort_keys=True) if entry.get("details") else ""
                print(f"{when}  {entry['admin']:<20} {entry['action']:<12} {entry['target']:<34} {details}")
        elif command == "rebuild-splats":
            rebuild_splats_cli(rest)
        elif command == "import":
            import_cli(rest)
        elif command in ("approve", "disable", "promote", "demote", "delete-user") and len(rest) == 1:
            user = rest[0]
            if command == "approve":
                approved = AUTH.approve_user(user)
                if approved:
                    # The CLI process exits right after, so send inline.
                    mailer.send_account_approved(approved["username"], approved["email"], background=False)
            elif command == "disable":
                AUTH.update_user(user, status="disabled")
            elif command == "promote":
                AUTH.update_user(user, role="admin")
            elif command == "demote":
                AUTH.update_user(user, role="user")
            else:
                AUTH.delete_user(user)
            AUDIT.record(audit.CLI_ADMIN, command, user)
            print(f"ok: {command} {user}")
        else:
            sys.exit(f"usage: server.py admin {commands}")
    except (AuthError, reports.ReportError) as exc:
        sys.exit(exc.message)


class WorkerHTTPServer(ThreadingHTTPServer):
    """ThreadingHTTPServer with a real listen backlog. socketserver's default
    of 5 is too small for a page that asks for many images at once (the
    example list's thumbnails, ~140 requests): the kernel drops the
    connections that do not fit, nginx re-sends its SYN after 1, 3, 7, 15,
    31 s... and gives up at 60 s - a 502/504 for images that exist. The
    kernel caps it at net.core.somaxconn (4096 on current kernels)."""

    request_queue_size = 1024
    daemon_threads = True


def main() -> None:
    if len(sys.argv) > 1 and sys.argv[1] == "admin":
        admin_cli(sys.argv[2:])
        return

    JOBS_DIR.mkdir(parents=True, exist_ok=True)
    admin_user = os.environ.get("WORKER_ADMIN_USER", "")
    admin_password = os.environ.get("WORKER_ADMIN_PASSWORD", "")
    if AUTH.enabled and admin_user and admin_password:
        AUTH.ensure_admin(admin_user, admin_password)
        print(f"Accounts enabled (registration: {AUTH.registration}); admin '{admin_user}' ensured.")
    elif AUTH.enabled:
        print(f"Accounts enabled (registration: {AUTH.registration}); no WORKER_ADMIN_USER/PASSWORD set.")
    print(f"Upload limits: {default_limits()} per account (0 = unlimited), "
          f"{MAX_CONCURRENT_CONVERSIONS or 'unlimited'} concurrent conversion(s).")
    if ai.enabled():
        print(f"AI assistance on ({ai.model()}): {', '.join(ai.enabled_features()) or 'no features'}, access: {ai.access_level()}.")
    elif os.environ.get("WORKER_AI_ENABLED", "").lower() in ("1", "true", "yes", "on"):
        print("WORKER_AI_ENABLED is set but the anthropic package is missing - AI assistance stays off.")
    admin_watch.AdminWatch(JOBS_DIR / ".admin", JOBS_DIR, admin_mail_recipients, mailer, admin_digest).start()
    if admin_watch.digest_mode() != "off":
        print(f"Admin digest: {admin_watch.digest_mode()} from {admin_watch.digest_hour()}:00.")
    geonames.INDEX.start()
    if geonames.INDEX.state != "off":
        print(f"Place search (GeoNames): {geonames.INDEX.state}, index {geonames.INDEX.db_path}.")
    if not CONVERT_SCRIPT.is_file():
        sys.exit(f"convert.py not found at {CONVERT_SCRIPT} - set WORKER_SCRIPTS_DIR")
    if not CONVERT_MESH_SCRIPT.is_file():
        sys.exit(f"convert_mesh.py not found at {CONVERT_MESH_SCRIPT} - set WORKER_SCRIPTS_DIR")

    server = WorkerHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"DFG 3D Viewer worker listening on :{PORT} (jobs dir: {JOBS_DIR})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
