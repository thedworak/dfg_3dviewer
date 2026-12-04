"""A .one4d next to every converted model (docs/one-format.md, "Levels
that refine" and "Meshlets"), stdlib only.

After optimize.py the worker writes, next to the GLB it serves:

  <name>.levels.one4d   a coarse level and what refines it to the full model
                 (scripts/one-refine.mjs): a .oneref that grows the coarse
                 level into the full model, or - for a model of at least
                 WORKER_ONE4D_CLUSTERS_ABOVE triangles - meshlets (.onemesh)
                 the viewer reads by range as the camera needs them

The viewer looks for it first (viewer.progressive.one4d) and opens it
instead of the GLB and its preview: the model is shown from the coarse
level and is not downloaded twice. The GLB stays the model: downloads,
the repository and older viewers use it.

Configuration (environment):
  WORKER_ONE4D                 auto (default: on when Node.js and the script are there) | true | false
  WORKER_NODE_BIN              node executable (default: node)
  WORKER_ONE4D_CLUSTERS_ABOVE  triangles from which meshlets are written (default 1000000; 0: always)
  WORKER_ONE4D_MIN_BYTES       only for served GLBs at least this big (default 1 MB)
  WORKER_ONE4D_TIMEOUT         seconds (default 1800)
  WORKER_ONE4D_MEMORY_MB       Node.js heap limit (default 8192)

Also usable on its own, e.g. for models uploaded before:
  python3 one4d_build.py model.glb [model2.glb ...]
  python3 one4d_build.py --jobs /data/jobs     (every job's GLB without a .one4d)
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(os.environ.get("WORKER_SCRIPTS_DIR", str(APP_DIR / "scripts")))
REFINE_SCRIPT = SCRIPTS_DIR / "one-refine.mjs"
NODE_BIN = os.environ.get("WORKER_NODE_BIN", "node")
CLUSTERS_ABOVE = int(os.environ.get("WORKER_ONE4D_CLUSTERS_ABOVE", "1000000"))
MIN_BYTES = int(os.environ.get("WORKER_ONE4D_MIN_BYTES", str(1024 * 1024)))
TIMEOUT = int(os.environ.get("WORKER_ONE4D_TIMEOUT", "1800"))
MEMORY_MB = int(os.environ.get("WORKER_ONE4D_MEMORY_MB", "8192"))
# Its own name: a .one4d made by hand next to a GLB is not taken for it.
SUFFIX = ".levels.one4d"


def node_path():
    return shutil.which(NODE_BIN)


def enabled() -> bool:
    setting = os.environ.get("WORKER_ONE4D", "auto").lower()
    if setting in ("false", "0", "off", "no"):
        return False
    available = node_path() is not None and REFINE_SCRIPT.is_file()
    if setting in ("true", "1", "on", "yes") and not available:
        print(f"WORKER_ONE4D is on but {NODE_BIN!r} or {REFINE_SCRIPT} was not found - no .one4d", file=sys.stderr)
    return available


def one4d_path_for(glb_path: Path) -> Path:
    glb_path = Path(glb_path)
    return glb_path.with_name(glb_path.stem + SUFFIX)


def build_one4d(glb_path: Path, log_prefix: str = "", title: str = "") -> Path | None:
    """Writes <name>.levels.one4d next to glb_path; returns it, or None when the
    model is too small to gain from it. Raises on failure, leaving no
    .one4d behind (the GLB is served as before)."""
    glb_path = Path(glb_path)
    target = one4d_path_for(glb_path)
    temp = target.with_name(glb_path.stem + ".tmp.one4d")
    target.unlink(missing_ok=True)
    if glb_path.stat().st_size < MIN_BYTES:
        return None
    command = [
        node_path() or NODE_BIN, f"--max-old-space-size={MEMORY_MB}", str(REFINE_SCRIPT), str(glb_path),
        "-o", str(temp), "--clusters-above", str(CLUSTERS_ABOVE),
    ]
    if title:
        command += ["--title", title]
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=TIMEOUT)
        print(
            f"{log_prefix} one-refine exit={result.returncode}:\n"
            f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}",
            file=sys.stderr,
        )
        if result.returncode != 0:
            detail = (result.stderr.strip() or result.stdout.strip())[-300:]
            raise RuntimeError(f"one-refine failed (exit={result.returncode}): {detail or 'killed, most likely out of memory'}")
        if not temp.is_file() or temp.stat().st_size == 0:
            raise RuntimeError("one-refine produced no output")
        os.replace(temp, target)
    finally:
        temp.unlink(missing_ok=True)
    return target


def job_models(jobs_dir: Path):
    """The served GLB of every job under jobs_dir: the converted one (in a
    "gltf" folder) when there is one, as server.scan_job picks it."""
    for job_root in sorted(Path(jobs_dir).glob("*/input")):
        candidates = sorted(
            p for p in job_root.rglob("*.glb")
            if not p.name.endswith((".preview.glb", ".tmp.glb"))
        )
        if candidates:
            yield next((p for p in candidates if "gltf" in p.relative_to(job_root).parts), candidates[0])


def main(argv) -> None:
    if not argv or argv[0] in ("-h", "--help"):
        sys.exit("usage: one4d_build.py <model.glb>... | --jobs <jobs dir> [--again]")
    if node_path() is None or not REFINE_SCRIPT.is_file():
        sys.exit(f"{NODE_BIN!r} or {REFINE_SCRIPT} not found - install Node.js or set WORKER_NODE_BIN / WORKER_SCRIPTS_DIR")
    again = "--again" in argv
    argv = [arg for arg in argv if arg != "--again"]
    if argv[0] == "--jobs":
        models = [glb for glb in job_models(Path(argv[1])) if again or not one4d_path_for(glb).is_file()]
    else:
        models = [Path(arg) for arg in argv]
    failed = 0
    for glb in models:
        try:
            result = build_one4d(glb, log_prefix=f"[{glb.name}]")
            print(f"{glb}: {result.stat().st_size} bytes" if result else f"{glb}: too small, skipped")
        except (RuntimeError, subprocess.TimeoutExpired, OSError) as exc:
            failed += 1
            print(f"{glb}: {exc}", file=sys.stderr)
    if failed:
        sys.exit(f"{failed} of {len(models)} failed")


if __name__ == "__main__":
    main(sys.argv[1:])
