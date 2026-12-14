#!/usr/bin/env bats
# shellcheck shell=bats disable=SC2154 # BATS_* are bats's
# scripts/tools.sh against fake pins: file:// artifacts, a temp TOOLS_DIR, nothing from the network.

setup() {
  ROOT="$(cd "${BATS_TEST_DIRNAME}/.." && pwd)"
  ART="${BATS_TEST_TMPDIR}/art"
  mkdir -p "${ART}"
  export PINS="${BATS_TEST_TMPDIR}/pins.tsv" TOOLS_DIR="${BATS_TEST_TMPDIR}/tools" TOOLS_PROTO='=file'
  : >"${PINS}"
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
