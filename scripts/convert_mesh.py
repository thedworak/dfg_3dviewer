#!/usr/bin/env python3
"""Converts formats Blender can't import to GLB, without Blender.

  STEP/STP, IGES/IGS   B-rep CAD, tessellated with OpenCASCADE (cascadio)
  3MF                  3D-printing container, read with trimesh
  SKP                  SketchUp (4-2020 and 2021+ files), read with OpenSKP - no
                       SketchUp SDK; components stay instanced, textures embedded

Usage: convert_mesh.py -i model.step -o gltf/model.glb [--tol-linear 0.01]

Exit code 0 only when a non-empty GLB was written. Called by
worker/server.py for these extensions (scripts/convert.py handles the
Blender-importable ones); the worker image installs cascadio, trimesh and
openskp (see worker/Dockerfile.base).
"""

import argparse
import json
import struct
import sys
import tempfile
from pathlib import Path

CAD_FORMATS = {"step": "step", "stp": "step", "iges": "iges", "igs": "iges"}
MESH_FORMATS = {"3mf"}
SKP_FORMATS = {"skp"}
SUPPORTED = set(CAD_FORMATS) | MESH_FORMATS | SKP_FORMATS


def convert_cad(source: Path, kind: str, tol_linear: float) -> bytes:
    import cascadio  # noqa: PLC0415 - heavy import, only when needed

    file_type = cascadio.FileType.STEP if kind == "step" else cascadio.FileType.IGES
    # tol_relative: tolerance scales with the part instead of being absolute,
    # so both tiny and huge assemblies get a sensible tessellation.
    return cascadio.to_glb_bytes(
        source.read_bytes(), file_type=file_type, tol_linear=tol_linear, tol_relative=True
    )


def convert_mesh(source: Path) -> bytes:
    import trimesh  # noqa: PLC0415

    scene = trimesh.load(str(source), force="scene")
    if len(scene.geometry) == 0:
        return b""
    return scene.export(file_type="glb")


def convert_skp(source: Path) -> bytes:
    from openskp import SkpFile  # noqa: PLC0415
    from openskp.export import instanced_glb  # noqa: PLC0415

    skp = SkpFile.open(str(source))
    skp.parse()
    # The instanced export keeps a component placed many times as one mesh
    # plus its placements; textures=True embeds the materials' images.
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp, "model.glb")
        instanced_glb.export(skp, str(out), textures=True)
        data = out.read_bytes()
    # OpenSKP writes millimetres (its only unit); glTF is in metres.
    return scale_glb(data, 0.001, "SketchUp model")


def scale_glb(data: bytes, factor: float, name: str) -> bytes:
    """Puts the GLB's scene under one node scaled by factor (geometry untouched).
    Returns b"" for a GLB with no meshes."""
    magic, version, _ = struct.unpack_from("<4sII", data, 0)
    length, kind = struct.unpack_from("<I4s", data, 12)
    if magic != b"glTF" or version != 2 or kind != b"JSON":
        raise ValueError("not a glTF 2.0 binary")
    gltf = json.loads(data[20:20 + length])
    rest = data[20 + length:]
    if not gltf.get("meshes"):
        return b""
    nodes = gltf.setdefault("nodes", [])
    scene = gltf.get("scenes", [{}])[gltf.get("scene", 0)]
    nodes.append({"name": name, "scale": [factor] * 3, "children": scene.get("nodes", [])})
    scene["nodes"] = [len(nodes) - 1]
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    chunk = struct.pack("<I4s", len(text), b"JSON") + text
    return struct.pack("<4sII", b"glTF", 2, 12 + len(chunk) + len(rest)) + chunk + rest


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("-i", "--input", required=True, type=Path)
    parser.add_argument("-o", "--output", required=True, type=Path)
    parser.add_argument("--tol-linear", type=float, default=0.01,
                        help="CAD tessellation tolerance (relative to part size, default 0.01)")
    args = parser.parse_args()

    ext = args.input.suffix.lower().lstrip(".")
    if ext not in SUPPORTED:
        print(f"Unsupported format: .{ext}", file=sys.stderr)
        return 2
    if not args.input.is_file():
        print(f"Input not found: {args.input}", file=sys.stderr)
        return 2

    if ext in CAD_FORMATS:
        data = convert_cad(args.input, CAD_FORMATS[ext], args.tol_linear)
    elif ext in SKP_FORMATS:
        data = convert_skp(args.input)
    else:
        data = convert_mesh(args.input)
    if not data:
        print(f"Conversion produced no geometry for {args.input.name} (empty or invalid file?)", file=sys.stderr)
        return 1

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(data)
    print(f"Wrote {args.output} ({len(data)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
