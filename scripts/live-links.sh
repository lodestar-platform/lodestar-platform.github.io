#!/usr/bin/env bash
# Check every page the sitemap lists (lychee does not crawl).
# Usage: scripts/live-links.sh BASE_URL [lychee args...]   BASE_URL ends with a slash.
set -euo pipefail
base="${1:?usage: live-links.sh BASE_URL [lychee args...]}"
shift
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="${root}/.tools/bin:${PATH}"
sitemap="$(curl -fsS --proto =https,http "${base}sitemap-0.xml")"
mapfile -t urls < <(grep -oE '<loc>[^<]+</loc>' <<<"${sitemap}" | sed -E 's#</?loc>##g' || true)
[[ ${#urls[@]} -gt 0 ]] || {
  echo "live-links: no <loc> URLs in ${base}sitemap-0.xml" >&2
  exit 1
}
exec lychee --no-progress --config "${root}/lychee.toml" "$@" "${urls[@]}"
