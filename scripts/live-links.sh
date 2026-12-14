#!/usr/bin/env bash
# Check every page the sitemap lists (lychee does not crawl).
#
# Usage: scripts/live-links.sh BASE_URL [lychee args...]   BASE_URL ends with a slash.
#        scripts/live-links.sh -h                          this text (only as the first word: later words are lychee's)
#
# Exit codes: 0 every link passed
#             1 the sitemap lists no <loc> URLs
#             2 usage error (no BASE_URL)
#             127 curl, grep, sed or lychee is missing
#             otherwise: curl's own code when the sitemap cannot be read, or lychee's code
#             (lychee's own 2 means broken links; it is the same number as this script's usage error).
# standard S91: pages.yml turns any non-zero code into an issue; without a report file it reaches
# the "did not run" branch, so a usage error (2) is told apart from lychee's 2 by that missing report.
set -Eeuo pipefail

die() {
  if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then echo "::error::live-links: $1" >&2; else echo "live-links: $1" >&2; fi
  exit "${2:-1}"
}
need_cmd() {
  local c
  for c in "$@"; do
    command -v "${c}" >/dev/null || die "${c} not found; run make tools" 127
  done
}

if [[ "${1:-}" == "-h" ]]; then
  sed -n '2,/^# standard/{/^# standard/!p}' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
  exit 0
fi
[[ $# -ge 1 ]] || die "usage: live-links.sh BASE_URL [lychee args...] (-h for help)" 2
base="$1"
shift
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="${root}/.tools/bin:${PATH}"
need_cmd curl grep sed lychee
sitemap="$(curl -fsS --proto =https,http --connect-timeout 10 --max-time 30 "${base}sitemap-0.xml")"
mapfile -t urls < <(grep -oE '<loc>[^<]+</loc>' <<<"${sitemap}" | sed -E 's#</?loc>##g' || true)
[[ ${#urls[@]} -gt 0 ]] || die "no <loc> URLs in ${base}sitemap-0.xml"
exec lychee --no-progress --config "${root}/lychee.toml" "$@" "${urls[@]}"
