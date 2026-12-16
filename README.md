# Organization site

The organization's public site, published with GitHub Pages from a workflow. The content is still to come.

## Checks

`make help` lists every target. `make tools` installs the pinned, checksum-verified tools into `.tools/` (`make scripts-tools` adds the shell tools). `make check` runs gitleaks, actionlint and zizmor (`secrets-check`, `actions-check`) the Python tests (`python-test`), and the shell checks (`scripts-check`); `make test` runs the unit, Python and end-to-end suites. Each CI job runs these targets (after `make tools`):

- Repository: `secrets-check`, `scripts-check` (after `make scripts-tools`, which installs shellcheck, shfmt and bats)
- Workflows: `actions-check`
- Docs site: `docs-install unit-test docs-build docs-links-dist e2e-test`
- Doc links: `docs-links` (offline lychee)
- Identifier scan: `docs-install docs-build ids-check`
- Tests: `python-test`

The tests live in `tests/unit/` (node), `tests/e2e/` (Playwright) and `tests/python/` (pytest). The old target names (`secrets`, `actions`, `idscan`, `docs-test`, `docs-a11y`, `test-py`, `diagrams`) still work, with a warning, until 2027-01-15. Names follow [`NAMING.md`](NAMING.md).

The Pages workflow publishes the site on a push to main and checks its links online every week. It opens an issue when they break and closes it when they pass.

## Scripts

- `scripts/tools.sh`: installs the pinned, checksum-verified tools into `.tools/` (`make tools`, `make scripts-tools`), or lists the pins.
  - Usage: `scripts/tools.sh [--dry-run] install [name...]` or `scripts/tools.sh list`.
  - Exit codes: 0 done; 1 any failure (bad usage, unsupported platform, checksum mismatch, download error).
  - A download retries a transient server error (a timeout, or HTTP 408, 429, 500, 502, 503, 504) 3 times, 5 s apart; a 404 fails at once. If `make tools` still stops with `curl: (22) The requested URL returned error: 504`, rerun it, then run `curl -fsSIL <url>` with the url from `tools/pins.tsv`.
- `scripts/live-links.sh`: reads the live site's sitemap with curl and runs lychee on every URL in it; the Pages workflow runs it every week.
  - Usage: `scripts/live-links.sh BASE_URL [lychee args...]` (`BASE_URL` ends with a slash); `scripts/live-links.sh -h` prints the help.
  - Exit codes: 0 every link passed; 1 the sitemap lists no URLs; 2 usage error; 127 curl, grep, sed or lychee is missing; otherwise curl's code (sitemap unreadable) or lychee's (its 2 means broken links).

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
