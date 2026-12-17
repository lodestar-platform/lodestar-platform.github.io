#!/usr/bin/env bats
# shellcheck shell=bats disable=SC2154 # BATS_* are bats's
# scripts/tools.sh against fake pins: file:// artifacts, a temp TOOLS_DIR, nothing from the network.

bats_require_minimum_version 1.5.0

setup() {
  ROOT="$(cd "${BATS_TEST_DIRNAME}/.." && pwd)"
  ART="${BATS_TEST_TMPDIR}/art"
  mkdir -p "${ART}"
  export PINS="${BATS_TEST_TMPDIR}/pins.tsv" TOOLS_DIR="${BATS_TEST_TMPDIR}/tools" TOOLS_PROTO='=file'
  : >"${PINS}"
  SCRATCH="${BATS_TEST_TMPDIR}/scratch"
  mkdir -p "${SCRATCH}"
  export TMPDIR="${SCRATCH}"
}

# pin NAME VERSION FILE: append a platform-any pin for FILE (a file:// URL, its real sha256).
pin() {
  printf '%s\t%s\tany\tfile://%s\t%s\n' "$1" "$2" "$3" "$(sha256sum "$3" | cut -d' ' -f1)" >>"${PINS}"
}

# tarball NAME VERSION PATH: a tar.gz holding one executable stub at PATH.
tarball() {
  local src="${BATS_TEST_TMPDIR}/src-$1"
  mkdir -p "${src}/$(dirname "$3")"
  printf '#!/bin/sh\necho %s-stub\n' "$1" >"${src}/$3"
  tar -czf "${ART}/$1-$2.tar.gz" -C "${src}" .
}

@test "tools.sh: bats installs from the tag archive layout bats-core-<version>/bin/bats" {
  tarball bats 1.14.0 bats-core-1.14.0/bin/bats
  pin bats 1.14.0 "${ART}/bats-1.14.0.tar.gz"
  run "${ROOT}/scripts/tools.sh" install
  [ "${status}" -eq 0 ]
  run "${TOOLS_DIR}/bin/bats"
  [ "${output}" = "bats-stub" ]
}

@test "tools.sh: shellcheck installs from the release layout shellcheck-v<version>/shellcheck" {
  tarball shellcheck 0.11.0 shellcheck-v0.11.0/shellcheck
  pin shellcheck 0.11.0 "${ART}/shellcheck-0.11.0.tar.gz"
  run "${ROOT}/scripts/tools.sh" install
  [ "${status}" -eq 0 ]
  run "${TOOLS_DIR}/bin/shellcheck"
  [ "${output}" = "shellcheck-stub" ]
}

@test "tools.sh: shfmt installs as a raw single-file binary" {
  printf '#!/bin/sh\necho shfmt-stub\n' >"${ART}/shfmt_v3.14.1_linux_amd64"
  pin shfmt v3.14.1 "${ART}/shfmt_v3.14.1_linux_amd64"
  run "${ROOT}/scripts/tools.sh" install
  [ "${status}" -eq 0 ]
  run "${TOOLS_DIR}/bin/shfmt"
  [ "${output}" = "shfmt-stub" ]
}

@test "tools.sh: install with a name installs only that pin" {
  tarball bats 1.14.0 bats-core-1.14.0/bin/bats
  tarball shellcheck 0.11.0 shellcheck-v0.11.0/shellcheck
  pin bats 1.14.0 "${ART}/bats-1.14.0.tar.gz"
  pin shellcheck 0.11.0 "${ART}/shellcheck-0.11.0.tar.gz"
  run "${ROOT}/scripts/tools.sh" install bats
  [ "${status}" -eq 0 ]
  [ -e "${TOOLS_DIR}/bin/bats" ]
  [ ! -e "${TOOLS_DIR}/bin/shellcheck" ]
  [ ! -e "${TOOLS_DIR}/opt/shellcheck-0.11.0" ]
}

@test "tools.sh: install of an unknown name fails" {
  tarball bats 1.14.0 bats-core-1.14.0/bin/bats
  pin bats 1.14.0 "${ART}/bats-1.14.0.tar.gz"
  run "${ROOT}/scripts/tools.sh" install nope
  [ "${status}" -eq 1 ]
  [[ "${output}" == *"no pin named 'nope'"* ]]
}

# fakepin SHA: one platform-any pin "kind" for a plain executable fixture.
fakepin() {
  printf '#!/bin/sh\necho fake\n' >"${ART}/kind"
  printf 'kind\t9.9.9\tany\tfile://%s\t%s\n' "${ART}/kind" "$1" >"${PINS}"
}

# stubcurl: a curl on PATH that logs its argv to $CURL_LOG and copies the kind fixture to -o.
stubcurl() {
  mkdir -p "${BATS_TEST_TMPDIR}/stubs"
  cat >"${BATS_TEST_TMPDIR}/stubs/curl" <<STUB
#!/bin/sh
printf '%s\n' "\$*" >>"${BATS_TEST_TMPDIR}/curl.log"
while [ \$# -gt 0 ]; do
  [ "\$1" = -o ] && out="\$2"
  shift
done
cp "${ART}/kind" "\$out"
STUB
  chmod +x "${BATS_TEST_TMPDIR}/stubs/curl"
}

@test "tools.sh: SIGTERM during a download exits and removes its temp directory" {
  fakepin "$(printf '0%.0s' {1..64})"
  mkdir -p "${BATS_TEST_TMPDIR}/stubs"
  printf '#!/bin/sh\necho $$ >"%s/curl.pid"\nexec sleep 60\n' "${BATS_TEST_TMPDIR}" >"${BATS_TEST_TMPDIR}/stubs/curl"
  chmod +x "${BATS_TEST_TMPDIR}/stubs/curl"
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" "${ROOT}/scripts/tools.sh" install kind >/dev/null 2>&1 3>&- & # 3>&-: a failed assertion must not leave bats waiting on the stub
  pid=$!
  for _ in $(seq 100); do
    [ -s "${BATS_TEST_TMPDIR}/curl.pid" ] && break
    sleep 0.1
  done
  [ -s "${BATS_TEST_TMPDIR}/curl.pid" ]
  kill -TERM "${pid}"
  # The script must die from the signal itself, while its download child still runs.
  for _ in $(seq 50); do
    kill -0 "${pid}" 2>/dev/null || break
    sleep 0.1
  done
  alive=0
  ! kill -0 "${pid}" 2>/dev/null || alive=1
  kill "$(cat "${BATS_TEST_TMPDIR}/curl.pid")" # the test's own stub child
  rc=0
  wait "${pid}" || rc=$?
  [ "${alive}" -eq 0 ]
  [ "${rc}" -ne 0 ]
  [ -z "$(ls -A "${SCRATCH}")" ]
  [ ! -e "${TOOLS_DIR}/bin" ]
}

@test "tools.sh: the download passes --connect-timeout 10 and --max-time 300 to curl" {
  fakepin "$(printf '#!/bin/sh\necho fake\n' | sha256sum | cut -d' ' -f1)"
  stubcurl
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [ "$(wc -l <"${BATS_TEST_TMPDIR}/curl.log")" -eq 1 ]
  grep -q -- '--connect-timeout 10 ' "${BATS_TEST_TMPDIR}/curl.log"
  grep -q -- '--max-time 300 ' "${BATS_TEST_TMPDIR}/curl.log"
}

@test "tools.sh: the download passes --retry 3 --retry-delay 5 --retry-connrefused and never --retry-all-errors" {
  fakepin "$(printf '#!/bin/sh\necho fake\n' | sha256sum | cut -d' ' -f1)"
  stubcurl
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  grep -q -- '--retry 3 --retry-delay 5 --retry-connrefused ' "${BATS_TEST_TMPDIR}/curl.log"
  run -1 grep -q -- '--retry-all-errors' "${BATS_TEST_TMPDIR}/curl.log"
}

@test "tools.sh: a checksum mismatch is refused and nothing is installed" {
  fakepin "$(printf '0%.0s' {1..64})"
  run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"checksum mismatch"* ]]
  [ ! -e "${TOOLS_DIR}/bin" ]
  [ ! -e "${TOOLS_DIR}/opt" ]
  [ -z "$(ls -A "${SCRATCH}")" ]
}

@test "tools.sh: a matching checksum installs and the second run skips" {
  fakepin "$(printf '#!/bin/sh\necho fake\n' | sha256sum | cut -d' ' -f1)"
  run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [ -L "${TOOLS_DIR}/bin/kind" ]
  TOOLS_PROTO='=https' run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [[ "${output}" == *"already installed"* ]]
}

@test "tools.sh: --dry-run installs nothing and never calls curl, uv, tar or wget" {
  fakepin "$(printf '0%.0s' {1..64})"
  mkdir "${BATS_TEST_TMPDIR}/stubs"
  for t in curl uv tar wget; do
    printf '#!/bin/sh\necho %s >>"%s"\nexit 1\n' "${t}" "${BATS_TEST_TMPDIR}/calls.log" >"${BATS_TEST_TMPDIR}/stubs/${t}"
    chmod +x "${BATS_TEST_TMPDIR}/stubs/${t}"
  done
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" run "${ROOT}/scripts/tools.sh" --dry-run install kind
  [ "${status}" -eq 0 ]
  [[ "${output}" == *"nothing was installed"* ]]
  [ ! -e "${TOOLS_DIR}" ]
  [ ! -e "${BATS_TEST_TMPDIR}/calls.log" ]
}

@test "tools.sh: a DRY_RUN environment variable does not enable dry run" {
  fakepin "$(printf '0%.0s' {1..64})"
  DRY_RUN=true run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -ne 0 ]
  [ ! -e "${TOOLS_DIR}" ]
}

@test "tools.sh: a pins file with a malformed line is rejected" {
  printf 'kind\t1\tany\turl\n' >"${PINS}"
  run "${ROOT}/scripts/tools.sh" install
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"malformed pin"* ]]
  printf 'kind\t\tany\turl\t%s\n' "$(printf '0%.0s' {1..64})" >"${PINS}"
  run "${ROOT}/scripts/tools.sh" install
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"malformed pin"* ]]
}

@test "tools.sh: a pin without a sha256 is rejected" {
  fakepin "-"
  run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"no sha256"* ]]
}

@test "tools.sh: an archive with an escaping member is refused" {
  python3 -I - "${ART}/kind.tar.gz" <<'PY'
import io, sys, tarfile
with tarfile.open(sys.argv[1], "w:gz") as tf:
    i = tarfile.TarInfo("../escape")
    i.size = 1
    tf.addfile(i, io.BytesIO(b"x"))
PY
  sha="$(sha256sum "${ART}/kind.tar.gz" | cut -d' ' -f1)"
  printf 'kind\t9.9.9\tany\tfile://%s\t%s\n' "${ART}/kind.tar.gz" "${sha}" >"${PINS}"
  run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"unsafe archive"* ]]
  [ ! -e "${TOOLS_DIR}/bin" ]
  [ ! -e "${ART}/escape" ]
  [ ! -e "${TOOLS_DIR}/opt/escape" ]
}

@test "tools.sh: a zip with a symlink member is refused" {
  python3 -I - "${ART}/kind.zip" <<'PY'
import stat, sys, zipfile
with zipfile.ZipFile(sys.argv[1], "w") as zf:
    i = zipfile.ZipInfo("kind")
    i.external_attr = (stat.S_IFLNK | 0o777) << 16
    zf.writestr(i, "/etc/passwd")
PY
  sha="$(sha256sum "${ART}/kind.zip" | cut -d' ' -f1)"
  printf 'kind\t9.9.9\tany\tfile://%s\t%s\n' "${ART}/kind.zip" "${sha}" >"${PINS}"
  run "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -ne 0 ]
  [[ "${output}" == *"unsafe archive"* ]]
  [ ! -e "${TOOLS_DIR}/bin" ]
}

@test "tools.sh: nothing is piped into a shell, and downloads allow only https redirects" {
  run grep -nE '(curl|wget)[^#]*\|[[:space:]]*(sudo[[:space:]]+)?(ba|z|da)?sh\b' "${ROOT}/scripts/tools.sh" "${ROOT}/Makefile"
  [ "${status}" -ne 0 ]
  run grep -nE '\|[[:space:]]*(sudo[[:space:]]+)?(ba|z|da)?sh([[:space:]]|$)|bash <\(|sh -c "\$\(curl' "${ROOT}/scripts/tools.sh" "${ROOT}/Makefile"
  [ "${status}" -ne 0 ]
  grep -q -- '--proto-redir =https' "${ROOT}/scripts/tools.sh"
  grep -q 'trap cleanup EXIT' "${ROOT}/scripts/tools.sh"
}

@test "tools.sh: every shipped pin has a 64-hex sha256 or a hashed requirements file" {
  while IFS=$'\t' read -r name ver _ url sha; do
    case "${name}" in '#'* | '') continue ;; esac
    if [[ "${url}" == uv:python ]]; then continue; fi
    if [[ "${url}" == uv:* ]]; then
      grep -q -- '--hash=sha256:' "${ROOT}/tools/requirements/${name}.txt"
      grep -qiE "^${url#uv:}==${ver//./\\.}( |\\\\|$)" "${ROOT}/tools/requirements/${name}.txt"
    else
      [[ "${sha}" =~ ^[0-9a-f]{64}$ ]]
      [[ "${url}" == https://* ]]
    fi
  done <"${ROOT}/tools/pins.tsv"
}

# mkzip NAME MODE-OR-DASH ZIP: a one-member zip for scripts/safe_extract.py.
mkzip() {
  python3 -I - "$1" "$2" "$3" <<'PY'
import sys, zipfile
name, mode, out = sys.argv[1:]
with zipfile.ZipFile(out, "w") as zf:
    i = zipfile.ZipInfo(name)
    if mode != "-":
        i.external_attr = int(mode, 8) << 16
    zf.writestr(i, "x")
PY
}

@test "safe_extract.py: a zip .. member is refused and writes nothing outside dest" {
  mkzip "../evil" 100644 "${ART}/a.zip"
  mkdir "${ART}/dest"
  run python3 -I "${ROOT}/scripts/safe_extract.py" "${ART}/a.zip" "${ART}/dest"
  [ "${status}" -ne 0 ]
  [ ! -e "${ART}/evil" ]
  [ -z "$(ls -A "${ART}/dest")" ]
}

@test "safe_extract.py: a zip absolute-path member is refused and writes nothing there" {
  mkzip "${ART}/abs/evil" 100644 "${ART}/a.zip"
  mkdir "${ART}/dest"
  run python3 -I "${ROOT}/scripts/safe_extract.py" "${ART}/a.zip" "${ART}/dest"
  [ "${status}" -ne 0 ]
  [ ! -e "${ART}/abs" ]
  [ -z "$(ls -A "${ART}/dest")" ]
}

@test "safe_extract.py: zip FIFO and character-device members are refused" {
  mkdir "${ART}/dest"
  for mode in 010644 020644; do
    mkzip "special" "${mode}" "${ART}/a.zip"
    run python3 -I "${ROOT}/scripts/safe_extract.py" "${ART}/a.zip" "${ART}/dest"
    [ "${status}" -ne 0 ]
    [ -z "$(ls -A "${ART}/dest")" ]
  done
}

@test "safe_extract.py: a good zip extracts and no setuid or setgid bit survives" {
  python3 -I - "${ART}/good.zip" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "w") as zf:
    d = zipfile.ZipInfo("sub/")
    d.external_attr = (0o40755 << 16) | 0x10
    zf.writestr(d, "")
    f = zipfile.ZipInfo("sub/tool")
    f.external_attr = 0o104755 << 16
    zf.writestr(f, "payload")
PY
  mkdir "${ART}/dest"
  run python3 -I "${ROOT}/scripts/safe_extract.py" "${ART}/good.zip" "${ART}/dest"
  [ "${status}" -eq 0 ]
  [ "$(cat "${ART}/dest/sub/tool")" = payload ]
  [ ! -u "${ART}/dest/sub/tool" ]
  [ ! -g "${ART}/dest/sub/tool" ]
}

@test "tools.sh: list prints 'name version' for each pin of this platform and for 'any', nothing else" {
  [[ "$(uname -s)-$(uname -m)" == Linux-x86_64 ]] || skip "the pins below are for linux-amd64"
  {
    printf '# a comment\n\n'
    printf 'kind\t9.9.9\tlinux-amd64\tfile:///x\tSENTINEL-sha\n'
    printf 'other\t1.2.3\tdarwin-arm64\tfile:///x\tSENTINEL-sha\n'
    printf 'pyt\t3.13\tany\tfile:///x\tSENTINEL-sha\n'
  } >"${PINS}"
  run --separate-stderr "${ROOT}/scripts/tools.sh" list
  [ "${status}" -eq 0 ]
  [ "${output}" = $'kind 9.9.9\npyt 3.13' ]
  [ -z "${stderr}" ]
}

# curl's own --retry skips a reset connection; the script retries exit 35, 52 and 56 twice more (3 tries), 5 s apart.
# reset_stubs: a curl stub that logs its arguments and exits with the Nth status of CURL_EXITS (the last repeats; a failing call leaves a partial file), and a no-wait sleep.
reset_stubs() {
  local real
  real="$(command -v curl)"
  fakepin x # writes the fixture; the pin is then redone with its real sha256
  fakepin "$(sha256sum "${ART}/kind" | cut -d' ' -f1)"
  mkdir -p "${BATS_TEST_TMPDIR}/stubs"
  cat >"${BATS_TEST_TMPDIR}/stubs/curl" <<STUB
#!/bin/bash
echo "curl \$*" >>"${BATS_TEST_TMPDIR}/calls"
n=\$(( \$(cat "${BATS_TEST_TMPDIR}/curlcount" 2>/dev/null || echo 0) + 1 )); echo "\$n" >"${BATS_TEST_TMPDIR}/curlcount"
read -ra codes <<< "\${CURL_EXITS:-0}"; code=\${codes[\$((n - 1))]:-\${codes[-1]}}
if [ "\$code" != 0 ]; then
  while [ \$# -gt 0 ]; do [ "\$1" = -o ] && printf partial >"\$2"; shift; done
  echo "curl: (\$code) stub failure" >&2; exit "\$code"
fi
exec "${real}" "\$@"
STUB
  printf '#!/bin/sh\nexit 0\n' >"${BATS_TEST_TMPDIR}/stubs/sleep"
  chmod +x "${BATS_TEST_TMPDIR}/stubs/curl" "${BATS_TEST_TMPDIR}/stubs/sleep"
  : >"${BATS_TEST_TMPDIR}/calls"
}

@test "tools.sh: a reset connection (curl exit 35) is retried once: it installs, with the warning line" {
  reset_stubs
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" CURL_EXITS="35 0" run --separate-stderr "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [[ "${stderr}" == *"⚠ download of kind reset (curl exit 35), attempt 2 of 3"* ]]
  [ "$(grep -c '^curl ' "${BATS_TEST_TMPDIR}/calls")" -eq 2 ]
  [ -L "${TOOLS_DIR}/bin/kind" ]
}

@test "tools.sh: an empty reply (curl exit 52) is retried too" {
  reset_stubs
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" CURL_EXITS="52 0" run --separate-stderr "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [[ "${stderr}" == *"curl exit 52"* ]]
  [ "$(grep -c '^curl ' "${BATS_TEST_TMPDIR}/calls")" -eq 2 ]
}

@test "tools.sh: curl exit 56 three times fails after 3 attempts with exit 56 and installs nothing" {
  reset_stubs
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" CURL_EXITS="56" run --separate-stderr "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 56 ]
  [[ "${stderr}" == *"attempt 2 of 3"* ]]
  [[ "${stderr}" == *"attempt 3 of 3"* ]]
  [[ "${stderr}" == *"download of kind 9.9.9 failed (curl exit 56) after 3 attempts"* ]]
  [ "$(grep -c '^curl ' "${BATS_TEST_TMPDIR}/calls")" -eq 3 ]
  [ ! -e "${TOOLS_DIR}/bin" ]
  [ ! -e "${TOOLS_DIR}/opt" ]
  # setup points TMPDIR at ${SCRATCH}, so an empty scratch proves no partial file is left
  [ -z "$(ls -A "${SCRATCH}")" ]
}

@test "tools.sh: curl exit 22 (an HTTP 404) fails at once with its own status: one call, no retry line" {
  reset_stubs
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" CURL_EXITS="22" run --separate-stderr "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 22 ]
  [[ "${stderr}" == *"download of kind 9.9.9 failed (curl exit 22)"* ]]
  [[ "${stderr}" != *"attempt 2 of 3"* ]]
  [ "$(grep -c '^curl ' "${BATS_TEST_TMPDIR}/calls")" -eq 1 ]
}

@test "tools.sh: every download attempt passes the same curl arguments" {
  reset_stubs
  PATH="${BATS_TEST_TMPDIR}/stubs:${PATH}" CURL_EXITS="35 56 0" run --separate-stderr "${ROOT}/scripts/tools.sh" install kind
  [ "${status}" -eq 0 ]
  [ "$(grep -c '^curl ' "${BATS_TEST_TMPDIR}/calls")" -eq 3 ]
  [ "$(sort -u "${BATS_TEST_TMPDIR}/calls" | wc -l)" -eq 1 ]
  grep -qF -- 'curl -fsSL --retry 3 --retry-delay 5 --retry-connrefused --connect-timeout 10 --max-time 300 --proto =file --proto-redir =https -o ' "${BATS_TEST_TMPDIR}/calls"
}
