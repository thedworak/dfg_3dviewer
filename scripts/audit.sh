#!/usr/bin/env bash
# Local vulnerability and version audit: what Dependabot would report, and
# what it cannot see (the Docker images and the tools the Dockerfiles
# download). Run from anywhere; it works in the repository root.
#
#   scripts/audit.sh [check...]
#
# Checks (default: all of them, in this order):
#   pnpm       pnpm audit over pnpm-lock.yaml (the whole workspace)
#   images     Trivy over the built compose images and the images compose
#              pulls: OS packages (apt/apk) and libraries (pip, npm,
#              composer) inside them. Build them first (docker compose build),
#              an image that is not there is skipped.
#   config     Trivy's lint of the Dockerfiles and compose files (unpinned
#              tags, root user...)
#   binaries   the tools worker/Dockerfile.base downloads or builds from a
#              pinned version (ARG ..._VERSION): the pinned version against
#              the latest upstream release. No scanner sees these.
#
# Settings (environment):
#   AUDIT_SEVERITY   severities to report (HIGH,CRITICAL); pnpm audit gets
#                    the lowest of them as --audit-level
#   AUDIT_UNFIXED    1: also report vulnerabilities without a fixed version
#                    (default 0: base images list hundreds of those)
#   AUDIT_IMAGES     images to scan instead of compose's list (space separated)
#   DOCKER           the docker command (default docker; e.g. "sudo docker")
#   TRIVY            the trivy command; default: trivy if installed, else the
#                    aquasec/trivy image, with its database cached in
#                    ~/.cache/trivy
#
# Exit status: 1 if a check found something or could not run, else 0.

set -uo pipefail
cd "$(dirname "$0")/.." || exit 2

AUDIT_SEVERITY="${AUDIT_SEVERITY:-HIGH,CRITICAL}"
AUDIT_UNFIXED="${AUDIT_UNFIXED:-0}"
read -r -a DOCKER_CMD <<<"${DOCKER:-docker}"

failed=()
bold() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
warn() { printf '\033[33m%s\033[0m\n' "$*" >&2; }

trivy_cmd() {
  if [[ -n "${TRIVY:-}" ]]; then
    read -r -a cmd <<<"$TRIVY"
    "${cmd[@]}" "$@"
  elif command -v trivy >/dev/null; then
    trivy "$@"
  else
    mkdir -p "$HOME/.cache/trivy"
    "${DOCKER_CMD[@]}" run --rm \
      -v /var/run/docker.sock:/var/run/docker.sock \
      -v "$HOME/.cache/trivy:/root/.cache/trivy" \
      -v "$PWD:/src:ro" -w /src \
      aquasec/trivy:latest "$@"
  fi
}

trivy_vuln_flags() {
  local flags=(--scanners vuln --severity "$AUDIT_SEVERITY" --exit-code 1)
  [[ "$AUDIT_UNFIXED" == 1 ]] || flags+=(--ignore-unfixed)
  printf '%s\n' "${flags[@]}"
}

check_pnpm() {
  bold "pnpm audit"
  local level=critical
  case ",$AUDIT_SEVERITY," in
    *,LOW,*) level=low ;;
    *,MEDIUM,*) level=moderate ;;
    *,HIGH,*) level=high ;;
  esac
  pnpm audit --audit-level "$level" || failed+=(pnpm)
}

compose_images() {
  if [[ -n "${AUDIT_IMAGES:-}" ]]; then
    printf '%s\n' $AUDIT_IMAGES
    return
  fi
  # Every profile, so drupal and overpass are listed too.
  "${DOCKER_CMD[@]}" compose --profile '*' config --images 2>/dev/null | sort -u
}

check_images() {
  bold "Docker images (Trivy, $AUDIT_SEVERITY)"
  local images image any=0
  mapfile -t images < <(compose_images)
  if [[ ${#images[@]} -eq 0 ]]; then
    warn "No images: docker compose config failed (is docker reachable? DOCKER=\"sudo docker\")"
    failed+=(images)
    return
  fi
  mapfile -t flags < <(trivy_vuln_flags)
  for image in "${images[@]}"; do
    if ! "${DOCKER_CMD[@]}" image inspect "$image" >/dev/null 2>&1; then
      # Images compose pulls (postgres, overpass...) are pulled for the scan;
      # the ones it builds are only scanned once built.
      if ! "${DOCKER_CMD[@]}" pull -q "$image" >/dev/null 2>&1; then
        warn "skipped $image: not built (docker compose build) and not pullable"
        continue
      fi
    fi
    any=1
    printf '\n\033[1m-- %s\033[0m\n' "$image"
    trivy_cmd image "${flags[@]}" "$image" || failed+=("image:$image")
  done
  [[ $any == 1 ]] || failed+=(images)
}

check_config() {
  bold "Dockerfiles and compose files (Trivy config)"
  trivy_cmd config --severity "$AUDIT_SEVERITY" --exit-code 1 . || failed+=(config)
}

arg_value() { # arg_value <file> <ARG name>: the ARG's default value
  sed -nE "s/^ARG $2=([^[:space:]]+).*/\1/p" "$1" | head -n 1
}

latest_github() { # latest_github <owner/repo>: latest release, else latest tag
  local tag=""
  if command -v gh >/dev/null; then
    tag=$(gh api "repos/$1/releases?per_page=1" --jq '.[0].tag_name // empty' 2>/dev/null)
    [[ -n "$tag" ]] || tag=$(gh api "repos/$1/tags?per_page=1" --jq '.[0].name // empty' 2>/dev/null)
  else
    tag=$(curl -fsSL "https://api.github.com/repos/$1/releases?per_page=1" 2>/dev/null |
      sed -nE 's/.*"tag_name": *"([^"]+)".*/\1/p' | head -n 1)
    [[ -n "$tag" ]] || tag=$(curl -fsSL "https://api.github.com/repos/$1/tags?per_page=1" 2>/dev/null |
      sed -nE 's/.*"name": *"([^"]+)".*/\1/p' | head -n 1)
  fi
  printf '%s' "$tag"
}

latest_blender() {
  local series
  series=$(curl -fsSL https://download.blender.org/release/ 2>/dev/null |
    sed -nE 's/.*href="Blender([0-9]+\.[0-9]+)\/".*/\1/p' | sort -V | tail -n 1)
  [[ -n "$series" ]] || return
  curl -fsSL "https://download.blender.org/release/Blender$series/" 2>/dev/null |
    sed -nE 's/.*blender-([0-9]+\.[0-9]+\.[0-9]+)-linux-x64\.tar\.xz.*/\1/p' | sort -V | tail -n 1
}

check_binaries() {
  bold "Pinned tools in worker/Dockerfile.base"
  local file=worker/Dockerfile.base outdated=0
  # name | ARG | GitHub repository (or "blender")
  local tools=(
    "Spark build-lod|SPARK_VERSION|sparkjsdev/spark"
    "gltfpack|GLTFPACK_VERSION|zeux/meshoptimizer"
    "PotreeConverter|POTREECONVERTER_VERSION|potree/PotreeConverter"
    "glTF-Validator|GLTF_VALIDATOR_VERSION|KhronosGroup/glTF-Validator"
    "triangle|TRIANGLE_VERSION|drufat/triangle"
    "Blender|BLENDER_VERSION|blender"
  )
  printf '%-18s %-18s %-18s\n' tool pinned latest
  local entry name arg repo pinned latest
  for entry in "${tools[@]}"; do
    IFS='|' read -r name arg repo <<<"$entry"
    pinned=$(arg_value "$file" "$arg")
    if [[ "$repo" == blender ]]; then
      latest=$(latest_blender)
    else
      latest=$(latest_github "$repo")
    fi
    latest="${latest#v}"
    if [[ -z "$latest" ]]; then
      printf '%-18s %-18s %s\n' "$name" "$pinned" "? (lookup failed)"
    elif [[ "$latest" == "$pinned" ]]; then
      printf '%-18s %-18s %-18s\n' "$name" "$pinned" "$latest"
    else
      printf '%-18s %-18s \033[33m%-18s\033[0m\n' "$name" "$pinned" "$latest"
      outdated=1
    fi
  done
  echo "(the release notes say whether an update fixes anything; ARG ${file})"
  [[ $outdated == 0 ]] || failed+=(binaries)
}

checks=("$@")
[[ ${#checks[@]} -gt 0 ]] || checks=(pnpm images config binaries)
for check in "${checks[@]}"; do
  case "$check" in
    pnpm | images | config | binaries) "check_$check" ;;
    *) echo "unknown check: $check (pnpm, images, config, binaries)" >&2; exit 2 ;;
  esac
done

bold "Summary"
if [[ ${#failed[@]} -eq 0 ]]; then
  echo "nothing found"
else
  printf 'to look at: %s\n' "${failed[*]}"
  exit 1
fi
