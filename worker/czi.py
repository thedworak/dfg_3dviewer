"""Zeiss CZI image stacks -> volumes the viewer renders (viewer/volume.js).

A .czi (ZEN) holds sub-blocks of pixels placed by their dimensions - X, Y,
Z (the stack), C (channels), T (time), S (scenes: separate places on a
slide), M (the tiles of a mosaic) - and an XML document of metadata. It is
read with Zeiss' own library, pylibCZIrw (libCZI), which composes a
mosaic's tiles into one plane and decompresses JPEG XR and zstd sub-blocks.

Each scene that is a Z stack becomes a volume of 8-bit voxels (output and
manifest: volumes.py):

- the voxel size from Metadata/Scaling (metres, in the file);
- the channels' names and colours from the metadata (the display setting's
  colour, else Information/Image/Dimensions/Channels), else the palette;
- grey pixels of 8, 16 or 32 bits (float) as they are; colour pixels
  (Bgr24, Bgr48: brightfield) taken as their luminance;
- of a time series only the first time point is drawn (`frames` says how
  many there are); a single plane is listed under "skipped".

Also usable on its own: python3 czi.py sample.czi [out_dir]
"""

from pathlib import Path

import numpy as np

from volumes import MAX_SIZE, ManifestWriter, VolumeError, default_colors, run_cli

FORMATS = {"czi"}
# Luminance of B, G, R (CZI's colour pixels are BGR).
BGR_LUMA = np.array([0.0722, 0.7152, 0.2126], dtype=np.float32)


class CziError(VolumeError):
    """Nothing in the .czi can be shown as a volume."""


def _czi():
    try:
        from pylibCZIrw import czi  # noqa: PLC0415 - optional: only for .czi files
    except ImportError as exc:  # pragma: no cover - the worker image has it
        raise CziError("Reading .czi needs pylibCZIrw (pip install pylibCZIrw)") from exc
    return czi


def _list(value):
    """An XML element read by xmltodict: one item or a list of them."""
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def _get(tree, *path):
    for key in path:
        if not isinstance(tree, dict):
            return None
        tree = tree.get(key)
    return tree


def voxel_size_um(metadata):
    """[x, y, z] in µm from Metadata/Scaling (metres), 1 µm when missing."""
    sizes = {}
    for item in _list(_get(metadata, "ImageDocument", "Metadata", "Scaling", "Items", "Distance")):
        try:
            sizes[item.get("@Id")] = float(item.get("Value")) * 1e6
        except (TypeError, ValueError):
            continue
    known = [sizes.get(axis) for axis in "XYZ"]
    if all(v and v > 0 for v in known):
        return known, "µm"
    if known[0] and known[0] > 0:
        return [known[0], known[1] or known[0], known[2] or known[0]], "µm"
    return [1.0, 1.0, 1.0], "px"


def _hex_colour(value):
    """#AARRGGBB or #RRGGBB (ZEN's colours) -> #rrggbb, or None."""
    text = str(value or "").strip().lstrip("#")
    if len(text) == 8:
        text = text[2:]
    if len(text) != 6:
        return None
    try:
        int(text, 16)
    except ValueError:
        return None
    return f"#{text.lower()}"


def channel_info(metadata, count):
    """[(name, colour)] of the `count` channels."""
    image = _list(_get(metadata, "ImageDocument", "Metadata", "Information", "Image", "Dimensions", "Channels", "Channel"))
    display = _list(_get(metadata, "ImageDocument", "Metadata", "DisplaySetting", "Channels", "Channel"))
    colours = default_colors(count)
    out = []
    for c in range(count):
        item = image[c] if c < len(image) and isinstance(image[c], dict) else {}
        shown = display[c] if c < len(display) and isinstance(display[c], dict) else {}
        name = item.get("@Name") or shown.get("@Name") or shown.get("ShortName") or f"Channel {c + 1}"
        colour = _hex_colour(shown.get("Color")) or _hex_colour(item.get("Color")) or colours[c]
        out.append((str(name), colour))
    return out


def _acquisition(metadata):
    info = {}
    microscope = _list(_get(metadata, "ImageDocument", "Metadata", "Information", "Instrument", "Microscopes", "Microscope"))
    if microscope and isinstance(microscope[0], dict):
        name = microscope[0].get("@Name") or microscope[0].get("System")
        if name:
            info["system"] = str(name)
    objective = _list(_get(metadata, "ImageDocument", "Metadata", "Information", "Instrument", "Objectives", "Objective"))
    if objective and isinstance(objective[0], dict):
        name = objective[0].get("@Name")
        if name:
            info["objective"] = str(name)
    return info


class CziPlaneView:
    """A (z, y, x) view of one channel of one scene, read when sliced."""

    def __init__(self, reader, scene, rectangle, channel, nz, pixel_type):
        self.reader, self.scene, self.rectangle, self.channel = reader, scene, rectangle, channel
        self.pixel_type = pixel_type
        self.shape = (nz, rectangle.h, rectangle.w)

    def __getitem__(self, key):
        planes = []
        for z in range(*key.indices(self.shape[0])):
            plane = self.reader.read(
                roi=(self.rectangle.x, self.rectangle.y, self.rectangle.w, self.rectangle.h),
                plane={"C": self.channel, "Z": z, "T": 0}, scene=self.scene,
            )
            values = np.asarray(plane, dtype=np.float32)
            # (y, x, 1) grey, (y, x, 3) BGR: a colour plane by its luminance.
            values = values @ BGR_LUMA if values.shape[-1] == 3 else values[..., 0]
            planes.append(values)
        return np.stack(planes)


def _bits(pixel_type):
    return {"Gray8": 8, "Bgr24": 8, "Gray16": 16, "Bgr48": 16, "Gray32Float": 32, "Gray32": 32}.get(pixel_type, 16)


def convert(source: Path, manifest: Path, max_size: int = MAX_SIZE, log_prefix: str = "") -> dict:
    """Writes the manifest and the volumes of every scene of `source` that
    is a Z stack. Raises CziError when nothing can be shown."""
    czi = _czi()
    writer = ManifestWriter(source, manifest, max_size, log_prefix, label="CZI scene")
    try:
        with czi.open_czi(str(source)) as reader:
            box = reader.total_bounding_box
            metadata = reader.metadata
            nz = box.get("Z", (0, 1))[1] - box.get("Z", (0, 1))[0]
            first_c = box.get("C", (0, 1))[0]
            nc = box.get("C", (0, 1))[1] - first_c
            nt = box.get("T", (0, 1))[1] - box.get("T", (0, 1))[0]
            scenes = reader.scenes_bounding_rectangle or {None: reader.total_bounding_rectangle}
            voxel, unit = voxel_size_um(metadata)
            channels = channel_info(metadata, nc)
            document = str(_get(metadata, "ImageDocument", "Metadata", "Information", "Document", "Name") or source.stem)
            for scene, rectangle in sorted(scenes.items(), key=lambda item: -1 if item[0] is None else item[0]):
                name = document if len(scenes) == 1 else f"{document} - scene {scene + 1}"
                path = source.name if len(scenes) == 1 else f"{source.name} / scene {scene + 1}"
                if nz < 2:
                    writer.skip(name, path, "a single plane, not a stack")
                    continue
                pixel_types = [reader.get_channel_pixel_type(first_c + c) for c in range(nc)]
                views = [CziPlaneView(reader, scene, rectangle, first_c + c, nz, pixel_types[c]) for c in range(nc)]
                writer.add(
                    name, path, views,
                    [{"name": channels[c][0], "color": channels[c][1], "bits": _bits(pixel_types[c])} for c in range(nc)],
                    voxel, unit=unit, frames=max(1, nt), acquisition=_acquisition(metadata),
                )
    except VolumeError:
        raise
    except Exception as exc:  # noqa: BLE001 - libCZI's errors: a file it cannot read
        raise CziError(f"{source.name} is not a readable CZI file: {exc}") from exc
    try:
        return writer.finish()
    except VolumeError as exc:
        raise CziError(str(exc)) from exc


if __name__ == "__main__":
    run_cli(convert, "Usage: python3 czi.py sample.czi [out_dir]")
