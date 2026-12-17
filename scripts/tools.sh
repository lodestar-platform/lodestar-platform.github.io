#!/usr/bin/env bash
# Install the pinned dev toolchain into ./.tools (never system-wide, never via a piped installer).
#
# Usage: scripts/tools.sh [--dry-run] install [name...]   install all pins, or just the named ones
#        scripts/tools.sh list                            show the pins for this platform
#
# Every download goes to a temp file, is checked against the sha256 in tools/pins.tsv, and only
# then extracted. A mismatch aborts before anything lands in .tools. Python tools install from
# hash-pinned requirements (tools/requirements/<name>.txt) into their own venv.
# Env overrides (used by the tests): PINS, TOOLS_DIR, TOOLS_PROTO (curl --proto, default =https).
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PINS="${PINS:-${ROOT}/tools/pins.tsv}"
REQS="${REQS:-${ROOT}/tools/requirements}"
TOOLS_DIR="${TOOLS_DIR:-${ROOT}/.tools}"
readonly ROOT PINS REQS TOOLS_DIR
dry_run=false # only --dry-run sets it

die() {
  echo "tools: $*" >&2
  exit 1
}
cleanup() { rm -rf "${tmp:-}" "${part:-}"; }
trap cleanup EXIT

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) PLATFORM=linux-amd64 ;;
  Darwin-arm64) PLATFORM=darwin-arm64 ;;
  *) die "unsupported platform $(uname -s)-$(uname -m)" ;;
esac
readonly PLATFORM

# run: print the argv and execute nothing under --dry-run.
run() {
  if [[ "${dry_run}" == "true" ]]; then echo "  -> $*"; else "$@"; fi
}

# Executable path(s) inside the unpacked artifact: "<relpath>:<link name>" (pin_ver is the pinned version).
exes_for() {
  case "$1" in
    bats) echo "bats-core-${pin_ver}/bin/bats:bats" ;;
    shellcheck) echo "shellcheck-v${pin_ver}/shellcheck:shellcheck" ;;
    node) echo "node-v${pin_ver}-linux-x64/bin/node:node" ;;
    pnpm) echo "pnpm:pnpm" ;;
    lychee) echo "lychee-x86_64-unknown-linux-gnu/lychee:lychee" ;;
    *) echo "$1:$1" ;;
  esac
}

# Entry points a Python tool's venv exposes in .tools/bin.
uv_exes_for() {
  case "$1" in
    *) echo "$1" ;;
  esac
}

verify() { # file sha256
  local got
  got="$(sha256sum "$1" | cut -d' ' -f1)"
  [[ "${got}" == "$2" ]] || die "checksum mismatch for ${pin_name} ${pin_ver}: expected $2, got ${got}; refusing to install"
}

# Interpreter for scripts/safe_extract.py: a system python3 >= 3.12, else the uv-managed one.
safe_python() {
  if python3 -c 'import sys; sys.exit(sys.version_info < (3, 12))' 2>/dev/null; then
    command -v python3
  else
    uv python find --managed-python "$(pin_version python)" 2>/dev/null ||
      die "${pin_name}: needs python >= 3.12 (system python3 too old; run 'scripts/tools.sh install python')"
  fi
}

# Extract with tarfile's "data" filter (refuses escaping names, links, devices; strips setuid).
safe_extract() { # archive dest
  local py
  py="$(safe_python)"
  "${py}" -I "${ROOT}/scripts/safe_extract.py" "$1" "$2" || die "${pin_name}: unsafe archive; refusing to install"
}

link_exes() { # dir of the unpacked artifact
  local pair rel name
  for pair in $(exes_for "${pin_name}"); do
    rel="${pair%%:*}"
    name="${pair##*:}"
    [[ "${dry_run}" == "true" || -f "$1/${rel}" ]] || die "${pin_name}: '${rel}' not found in the artifact"
    run chmod +x "$1/${rel}"
    run ln -sfn "$1/${rel}" "${TOOLS_DIR}/bin/${name}"
  done
}

pin_version() { # name -> version of that pin (platform "any")
  awk -F'\t' -v n="$1" '!/^#/ && $1==n && $3=="any" {print $2; exit}' "${PINS}"
}

install_uv() { # pkg
  local pkg="$1" req venv py exe pybin
  req="${REQS}/${pin_name}.txt"
  [[ -f "${req}" ]] || die "${pin_name}: missing hash-pinned requirements ${req}; refusing to install"
  grep -qiE "^${pkg//./\\.}==${pin_ver//./\\.}([[:space:]\\]|\$)" "${req}" || die "${pin_name}: ${req} does not pin ${pkg}==${pin_ver}; refusing to install"
  grep -q -- '--hash=sha256:' "${req}" || die "${pin_name}: ${req} has no hashes; refusing to install"
  py="$(pin_version python)"
  venv="${TOOLS_DIR}/uv-tools/${pin_name}"
  echo "==> ${pin_name} ${pin_ver} (uv, --require-hashes, python ${py:-default})"
  # The uv-managed interpreter by path, never a system python that happens to match 3.13.
  if [[ "${dry_run}" == "true" ]]; then
    pybin="<uv-managed python ${py:-3.13}>"
  else
    pybin="$(uv python find --managed-python "${py:-3.13}" 2>/dev/null || true)"
    if [[ -z "${pybin}" ]]; then
      UV_PYTHON_BIN_DIR="${TOOLS_DIR}/bin" uv python install "${py:-3.13}"
      pybin="$(uv python find --managed-python "${py:-3.13}")" || die "${pin_name}: no uv-managed python ${py:-3.13}"
    fi
  fi
  run rm -rf "${venv}"
  run uv venv --quiet --python "${pybin}" "${venv}"
  run uv pip install --quiet --python "${venv}/bin/python" --require-hashes --no-deps -r "${req}"
  run mkdir -p "${TOOLS_DIR}/bin"
  for exe in $(uv_exes_for "${pin_name}"); do
    run ln -sfn "${venv}/bin/${exe}" "${TOOLS_DIR}/bin/${exe}"
  done
}

install_pin() { # uses pin_name pin_ver pin_url pin_sha
  local dest file tmp="" part="" attempt rc
  case "${pin_url}" in
    uv:python)
      run env UV_PYTHON_BIN_DIR="${TOOLS_DIR}/bin" uv python install "${pin_ver}"
      return
      ;;
    uv:*)
      install_uv "${pin_url#uv:}"
      return
      ;;
  esac
  dest="${TOOLS_DIR}/opt/${pin_name}-${pin_ver}"
  if [[ -d "${dest}" && "${dry_run}" != "true" ]]; then
    echo "${pin_name} ${pin_ver} already installed"
  else
    echo "==> ${pin_name} ${pin_ver} (${pin_url})"
    if [[ "${dry_run}" == "true" ]]; then
      echo "  -> download, verify sha256 ${pin_sha}, extract to ${dest}"
    else
      tmp="$(mktemp -d)"
      file="${tmp}/${pin_url##*/}"
      # curl's own --retry skips a reset connection (exit 35, 52, 56); those get 2 more tries here, 5 s apart. Any other exit fails at once, with curl's status.
      # A partial file from a failed try is overwritten by the next one (-o) and removed with tmp; verify never sees it.
      # The failure lines use echo and exit "${rc}", not die: die always exits 1, and the status must stay curl's.
      attempt=1
      while :; do
        rc=0
        curl -fsSL --retry 3 --retry-delay 5 --retry-connrefused --connect-timeout 10 --max-time 300 --proto "${TOOLS_PROTO:-=https}" --proto-redir =https -o "${file}" "${pin_url}" || rc=$?
        [[ "${rc}" -ne 0 ]] || break
        case "${rc}" in
          35 | 52 | 56) ;;
          *)
            echo "tools: download of ${pin_name} ${pin_ver} failed (curl exit ${rc})" >&2
            exit "${rc}"
            ;;
        esac
        if [[ "${attempt}" -ge 3 ]]; then
          echo "tools: download of ${pin_name} ${pin_ver} failed (curl exit ${rc}) after ${attempt} attempts" >&2
          exit "${rc}"
        fi
        attempt=$((attempt + 1))
        echo "⚠ download of ${pin_name} reset (curl exit ${rc}), attempt ${attempt} of 3" >&2
        sleep 5
      done
      verify "${file}" "${pin_sha}"
      part="${dest}.part"
      rm -rf "${part}"
      mkdir -p "${part}"
      if [[ "${pin_url}" == *.tar.* || "${pin_url}" == *.tgz || "${pin_url}" == *.zip ]]; then
        safe_extract "${file}" "${part}"
      else
        cp "${file}" "${part}/${pin_name}"
      fi
      mv "${part}" "${dest}"
      part=""
      rm -rf "${tmp}"
      tmp=""
    fi
  fi
  run mkdir -p "${TOOLS_DIR}/bin"
  link_exes "${dest}"
}

# split_row LINE: set pin_name pin_ver pin_plat pin_url pin_sha from exactly five tab-separated, non-empty fields.
split_row() {
  local line="$1" rest tabs
  tabs="${line//[^$'\t']/}"
  [[ ${#tabs} -eq 4 ]] || die "malformed pin (need exactly 5 tab-separated fields): ${line}"
  pin_name="${line%%$'\t'*}"
  rest="${line#*$'\t'}"
  pin_ver="${rest%%$'\t'*}"
  rest="${rest#*$'\t'}"
  pin_plat="${rest%%$'\t'*}"
  rest="${rest#*$'\t'}"
  pin_url="${rest%%$'\t'*}"
  pin_sha="${rest#*$'\t'}"
  [[ -n "${pin_name}" && -n "${pin_ver}" && -n "${pin_plat}" && -n "${pin_url}" && -n "${pin_sha}" ]] || die "malformed pin (empty field): ${line}"
}

cmd_install() {
  local wanted=" $* " found=" " line n pin_name pin_ver pin_plat pin_url pin_sha
  [[ -r "${PINS}" ]] || die "cannot read ${PINS}"
  while IFS= read -r line || [[ -n "${line}" ]]; do
    [[ -z "${line}" || "${line}" == \#* ]] && continue
    split_row "${line}"
    [[ "${pin_plat}" == any || "${pin_plat}" == "${PLATFORM}" ]] || continue
    [[ $# -eq 0 || "${wanted}" == *" ${pin_name} "* ]] || continue
    found+="${pin_name} "
    [[ "${pin_url}" == uv:* || "${pin_sha}" =~ ^[0-9a-f]{64}$ ]] || die "${pin_name}: pin has no sha256"
    install_pin
  done <"${PINS}"
  for n in "$@"; do [[ "${found}" == *" ${n} "* ]] || die "no pin named '${n}' for ${PLATFORM}"; done
  if [[ "${dry_run}" == "true" ]]; then echo "dry-run: nothing was installed"; else echo "done: tools in ${TOOLS_DIR}/bin"; fi
}

cmd_list() {
  awk -F'\t' -v p="${PLATFORM}" '!/^#/ && NF && ($3=="any" || $3==p) {print $1, $2}' "${PINS}"
}

args=()
for arg in "$@"; do
  if [[ "${arg}" == --dry-run ]]; then dry_run=true; else args+=("${arg}"); fi
done
set -- "${args[@]:-}"
case "${1:-}" in
  install)
    shift
    cmd_install "$@"
    ;;
  list) cmd_list ;;
  *) die "usage: tools.sh [--dry-run] install [name...] | list" ;;
esac
