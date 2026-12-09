"""Uploaded .one4d files (The One, docs/one-format.md): checked and kept as
they are - the viewer reads them by range from /files/ (static_files.py).

  check(path)            -> summary dict, or OneError naming what is wrong:
                            a ZIP whose first entry is one.json, a manifest
                            this version reads (viewer/one/one-container.js,
                            validateOneManifest), safe names, no ZIP64, every
                            file the manifest names present, and every
                            file's size and SHA-256 as the manifest gives them
                            (a damaged upload is refused, not served).
  write_preview(path, png) -> the manifest's preview image as a PNG
                            thumbnail (views/<name>_side45.png), or None.
  write_views(path, folder, stem) -> the manifest's views (`views`: side0
                            ... side315, top) as PNG thumbnails
                            (<folder>/<stem>_<view>.png), those written.
  model_metadata_from(manifest) -> the repository's model metadata
                            (model_metadata.py) the manifest gives: title,
                            creator, rights, date... (the summary's
                            "metadata").

Nothing is extracted: entries are read one at a time, in pieces.
"""

import hashlib
import io
import json
import os
import zipfile
from pathlib import Path

FORMATS = {"one4d", "one"}
MANIFEST_NAME = "one.json"
FORMAT_NAME = "one"
# The newest version this reader reads (ONE_READ_VERSION in
# one-container.js): 0.2, a ZIP64 container over 4 GB.
VERSION = (0, 2)
PART_KINDS = {"mesh", "points", "splats", "tiles"}
# What the entries may add up to, unpacked (ZIP64 lets a container pass
# 4 GB): bounds what deflated entries may expand to, and the time their
# checksums take. WORKER_ONE4D_MAX_TOTAL_BYTES, default 64 GiB.
MAX_TOTAL_BYTES = int(os.environ.get("WORKER_ONE4D_MAX_TOTAL_BYTES", str(64 * 1024 ** 3)))
PIECE_BYTES = 1024 * 1024
# The preview is read whole: a thumbnail, not a texture.
MAX_PREVIEW_BYTES = 32 * 1024 * 1024
# The views a container may carry (`views`), named as the server's renders
# (scripts/render.py): around the up axis from the model's front, and from
# above. ONE_VIEWS in one-container.js.
VIEWS = ("side0", "side45", "side90", "side135", "side180", "side225", "side270", "side315", "top")


class OneError(ValueError):
    pass


def _normal(path) -> str:
    """A manifest path as a container name (normalizePath in one-container.js)."""
    text = str(path or "").replace("\\", "/")
    while text.startswith("./"):
        text = text[2:]
    return text


def _safe_name(name: str) -> bool:
    parts = name.split("/")
    return bool(name) and not name.startswith("/") and ":" not in parts[0] and ".." not in parts


def _lods(part: dict) -> list:
    lods = part.get("lods")
    if isinstance(lods, list) and lods:
        return [{"path": lod} if isinstance(lod, str) else (lod if isinstance(lod, dict) else {}) for lod in lods]
    return [{"path": part["path"]}] if part.get("path") else []


def _version(text) -> tuple:
    try:
        major, minor = (int(value) for value in str(text).split(".")[:2])
    except ValueError:
        raise OneError('one.json: version is missing ("major.minor")') from None
    return major, minor


def manifest_problems(manifest, names: set) -> list:
    """Errors in one.json, as validateOneManifest finds them (warnings, such
    as an unknown part kind, are not errors: the viewer skips those parts)."""
    if not isinstance(manifest, dict):
        return ["one.json is not a JSON object"]
    errors = []
    if manifest.get("format") != FORMAT_NAME:
        errors.append(f'format must be "{FORMAT_NAME}"')
    try:
        if _version(manifest.get("version"))[0] > VERSION[0]:
            errors.append(f"version {manifest.get('version')} is newer than this server reads ({VERSION[0]}.{VERSION[1]})")
    except OneError as exc:
        errors.append(str(exc))
    for field in ("preview", "scene"):
        if manifest.get(field) is not None and _normal(manifest[field]) not in names:
            errors.append(f"{field} {manifest[field]} is not in the container")
    views = manifest.get("views")
    if views is not None:
        if not isinstance(views, dict):
            errors.append("views must be an object (view: path)")
        else:
            for view, view_path in views.items():
                if not isinstance(view_path, str) or _normal(view_path) not in names:
                    errors.append(f"views.{view}: {view_path} is not in the container")
    parts = manifest.get("parts")
    if not isinstance(parts, list) or not parts:
        errors.append("parts must list at least one part")
        return errors
    ids = set()
    for index, part in enumerate(parts):
        if not isinstance(part, dict):
            errors.append(f"parts[{index}] is not an object")
            continue
        label = f'part "{part["id"]}"' if part.get("id") else f"parts[{index}]"
        if not part.get("id"):
            errors.append(f"{label} has no id")
        elif part["id"] in ids:
            errors.append(f"{label}: the id is used twice")
        ids.add(part.get("id"))
        lods = _lods(part)
        if not lods:
            errors.append(f"{label} has neither path nor lods")
        for index, lod in enumerate(lods):
            if not lod.get("path"):
                errors.append(f"{label}: a level of detail has no path")
            elif _normal(lod["path"]) not in names:
                errors.append(f"{label}: {lod['path']} is not in the container")
            # A level that refines another (a .oneref) names a level before it.
            refines = lod.get("refines")
            if "refines" in lod and not (type(refines) is int and 0 <= refines < index):
                errors.append(f"{label}: level {index} refines {json.dumps(refines)}, not a level before it")
            elif "refines" not in lod and str(lod.get("path") or "").lower().endswith(".oneref"):
                errors.append(f"{label}: {lod['path']} is a refinement but names no level it refines (refines)")
    if not any(isinstance(part, dict) and part.get("kind") in PART_KINDS for part in parts):
        errors.append("no part of a kind this version shows (" + ", ".join(sorted(PART_KINDS)) + ")")
    stages = (manifest.get("timeline") or {}).get("stages") if isinstance(manifest.get("timeline"), dict) else None
    if isinstance(stages, list):
        for index, stage in enumerate(stages):
            named = stage.get("parts") if isinstance(stage, dict) else None
            for part_id in named if isinstance(named, list) else ([named] if named is not None else []):
                if part_id not in ids:
                    errors.append(f'timeline.stages[{index}] names part "{part_id}", which is not in parts')
    # Reconstruction variants: items naming parts (validateOneManifest).
    variants = manifest.get("variants")
    if variants is not None:
        items = variants.get("items") if isinstance(variants, dict) else None
        if not isinstance(items, list):
            errors.append("variants must be an object with items")
        else:
            variant_ids = set()
            for index, item in enumerate(items):
                item_id = item.get("id") if isinstance(item, dict) else None
                if not isinstance(item_id, str) or not item_id:
                    errors.append(f"variants.items[{index}] has no id")
                elif item_id in variant_ids:
                    errors.append(f'variants.items[{index}]: the id "{item_id}" is used twice')
                variant_ids.add(item_id)
                named = item.get("parts") if isinstance(item, dict) else None
                for part_id in named if isinstance(named, list) else ([named] if named is not None else []):
                    if part_id not in ids:
                        errors.append(f'variants.items[{index}] names part "{part_id}", which is not in parts')
                group = item.get("group") if isinstance(item, dict) else None
                if group is not None and (not isinstance(group, str) or not group):
                    errors.append(f"variants.items[{index}].group must be a group's id")
            groups = variants.get("groups")
            if groups is not None and not isinstance(groups, list):
                errors.append("variants.groups must be an array")
    return errors


def _open(path: Path) -> zipfile.ZipFile:
    try:
        archive = zipfile.ZipFile(path)
    except (zipfile.BadZipFile, OSError) as exc:
        raise OneError(f"not a .one4d container (not a ZIP archive): {exc}") from None
    return archive


def _sha256(archive: zipfile.ZipFile, info: zipfile.ZipInfo) -> str:
    digest = hashlib.sha256()
    with archive.open(info) as entry:
        while piece := entry.read(PIECE_BYTES):
            digest.update(piece)
    return digest.hexdigest()


def check(path: Path, checksums: bool = True) -> dict:
    """The container's summary: {title, version, parts: [{id, kind}],
    files, bytes, preview}. Raises OneError with the first problems found."""
    path = Path(path)
    with _open(path) as archive:
        infos = archive.infolist()
        if not infos or infos[0].filename != MANIFEST_NAME:
            raise OneError(f"the first entry must be {MANIFEST_NAME}")
        names = set()
        total = 0
        for info in infos:
            if not _safe_name(info.filename):
                raise OneError(f"unsafe name in the container: {info.filename!r}")
            if info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
                raise OneError(f"{info.filename}: only stored or deflated entries are allowed")
            total += info.file_size
            names.add(info.filename)
        if total > MAX_TOTAL_BYTES:
            raise OneError(f"the container's files add up to more than {MAX_TOTAL_BYTES // 1024 ** 3} GB")

        manifest_info = infos[0]
        if manifest_info.file_size > MAX_PREVIEW_BYTES:
            raise OneError(f"{MANIFEST_NAME} is too large")
        try:
            manifest = json.loads(archive.read(manifest_info).decode("utf-8"))
        except (UnicodeDecodeError, ValueError, zipfile.BadZipFile) as exc:
            raise OneError(f"{MANIFEST_NAME} is not valid JSON: {exc}") from None
        problems = manifest_problems(manifest, names)
        if problems:
            more = f" (and {len(problems) - 3} more)" if len(problems) > 3 else ""
            raise OneError("one.json: " + "; ".join(problems[:3]) + more)

        files = manifest.get("files") if isinstance(manifest.get("files"), dict) else {}
        checked = 0
        for name, entry in files.items():
            info_name = _normal(name)
            if info_name not in names:
                raise OneError(f"{name} is listed in files but not in the container")
            if not isinstance(entry, dict):
                continue
            info = archive.getinfo(info_name)
            if entry.get("size") is not None and entry["size"] != info.file_size:
                raise OneError(f"{name} is damaged: {info.file_size} bytes, the manifest says {entry['size']}")
            if checksums and entry.get("sha256"):
                try:
                    actual = _sha256(archive, info)
                except (zipfile.BadZipFile, OSError, EOFError) as exc:
                    raise OneError(f"{name} cannot be read: {exc}") from None
                if actual != str(entry["sha256"]).lower():
                    raise OneError(f"{name} is damaged: its SHA-256 differs from the manifest's")
                checked += 1

    return {
        "metadata": model_metadata_from(manifest),
        "title": manifest.get("title") if isinstance(manifest.get("title"), str) else "",
        "version": str(manifest.get("version")),
        "parts": [
            {"id": part.get("id"), "kind": part.get("kind")}
            for part in manifest["parts"] if isinstance(part, dict)
        ],
        "files": len(infos),
        "checked": checked,
        "bytes": total,
        "preview": _normal(manifest["preview"]) if manifest.get("preview") else None,
        # The views this server knows; others are skipped.
        "views": {
            view: _normal(view_path)
            for view, view_path in (manifest.get("views") or {}).items() if view in VIEWS
        },
    }


def _image_bytes(archive: zipfile.ZipFile, name: str):
    try:
        info = archive.getinfo(name)
    except KeyError:
        return None
    if info.file_size > MAX_PREVIEW_BYTES:
        return None
    return archive.read(info)


def _save_png(data: bytes, target: Path):
    """data (any image Pillow reads) as a PNG at target, or None."""
    try:
        from PIL import Image
    except ImportError:
        return None
    try:
        with Image.open(io.BytesIO(data)) as image:
            image.load()
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA")
            target.parent.mkdir(parents=True, exist_ok=True)
            image.save(target, "PNG")
    except (OSError, ValueError, Image.DecompressionBombError):
        return None
    return target


def _read_manifest(archive: zipfile.ZipFile):
    try:
        manifest = json.loads(archive.read(MANIFEST_NAME).decode("utf-8"))
    except (KeyError, UnicodeDecodeError, ValueError):
        return None
    return manifest if isinstance(manifest, dict) else None


def write_preview(path: Path, target: Path, preview: str = None):
    """The manifest's preview as a PNG at target, or None when the file has
    none or Pillow cannot read it (a thumbnail is best effort)."""
    with _open(Path(path)) as archive:
        if preview is None:
            manifest = _read_manifest(archive)
            preview = _normal(manifest.get("preview")) if manifest and manifest.get("preview") else None
        if not preview:
            return None
        data = _image_bytes(archive, preview)
    return _save_png(data, target) if data is not None else None


def write_views(path: Path, folder: Path, stem: str, views: dict = None) -> dict:
    """The manifest's views (`views`) as PNGs at <folder>/<stem>_<view>.png:
    {view: path} of those written. Views this server does not know, and
    images Pillow cannot read, are skipped (thumbnails are best effort)."""
    written = {}
    with _open(Path(path)) as archive:
        if views is None:
            manifest = _read_manifest(archive) or {}
            views = manifest.get("views") if isinstance(manifest.get("views"), dict) else {}
        for view, name in views.items():
            if view not in VIEWS or not isinstance(name, str):
                continue
            data = _image_bytes(archive, _normal(name))
            target = _save_png(data, Path(folder) / f"{stem}_{view}.png") if data is not None else None
            if target:
                written[view] = target
    return written


# The model metadata of the repository (model_metadata.py) a manifest gives,
# as viewer/one/one-model-metadata.js modelMetadataFromOne reads it.
_TYPES = ("building", "interior", "urban", "site", "object", "sculpture", "other")
_UNITS = ("m", "cm", "mm", "in", "ft")
_LICENSE_PATHS = {
    "CC-BY-4.0": "licenses/by/4.0",
    "CC-BY-SA-4.0": "licenses/by-sa/4.0",
    "CC-BY-NC-4.0": "licenses/by-nc/4.0",
    "CC-BY-NC-SA-4.0": "licenses/by-nc-sa/4.0",
    "CC-BY-ND-4.0": "licenses/by-nd/4.0",
    "CC-BY-NC-ND-4.0": "licenses/by-nc-nd/4.0",
    "CC0-1.0": "publicdomain/zero/1.0",
    "public-domain": "publicdomain/mark/1.0",
}


def license_from_rights(rights) -> str:
    text = rights.strip() if isinstance(rights, str) else ""
    if not text:
        return ""
    lower = text.lower()
    for key in (*_LICENSE_PATHS, "all-rights-reserved"):
        if key.lower() == lower:
            return key
    for key, path in _LICENSE_PATHS.items():
        if f"creativecommons.org/{path}" in lower:
            return key
    return ""


def _person(value) -> str:
    if isinstance(value, list):
        return ", ".join(filter(None, (_person(item) for item in value)))
    if isinstance(value, dict):
        return _person(value.get("name") or value.get("label") or value.get("@value") or "")
    return value.strip() if isinstance(value, str) else ""


def _text(value) -> str:
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return str(value)
    if isinstance(value, dict) and value:
        first = next(iter(value.values()))
        return _text(first[0] if isinstance(first, list) and first else first)
    return ""


def model_metadata_from(manifest) -> dict:
    """The fields of model_metadata.py the manifest gives (only those)."""
    if not isinstance(manifest, dict):
        return {}
    meta = manifest.get("metadata") if isinstance(manifest.get("metadata"), dict) else {}
    result = {}

    def put(field, value, limit):
        text = value[:limit].strip()
        if text:
            result[field] = text

    put("name", _text(manifest.get("title")), 200)
    put("author", _person(meta.get("creator", meta.get("author"))), 200)
    put("date", _text(meta.get("date", meta.get("created"))), 100)
    put("location", _text(meta.get("location", meta.get("place"))), 200)
    put("description", _text(meta.get("description")), 4000)
    license_id = license_from_rights(meta.get("rights")) or license_from_rights(meta.get("license"))
    if license_id:
        result["license"] = license_id
    rights = meta.get("rights")
    copyright_text = _text(meta.get("copyright")) or (
        rights.strip() if not license_id and isinstance(rights, str) and not rights.lower().startswith(("http:", "https:")) else ""
    )
    put("copyright", copyright_text, 300)
    if meta.get("type") in _TYPES:
        result["type"] = meta["type"]
    if manifest.get("units") in _UNITS:
        result["unit"] = manifest["units"]
    return result


def read_manifest(path: Path) -> dict:
    with _open(Path(path)) as archive:
        try:
            return json.loads(archive.read(MANIFEST_NAME).decode("utf-8"))
        except (KeyError, UnicodeDecodeError, ValueError) as exc:
            raise OneError(f"{MANIFEST_NAME} cannot be read: {exc}") from None
