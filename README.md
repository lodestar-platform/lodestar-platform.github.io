<img src="https://raw.githubusercontent.com/lodestar-platform/.github/main/brand/icons/lodestar-platform-256.png" alt="" width="112" align="right">

# Organization site

The organization's public site, published with GitHub Pages from a workflow. The pages describe the platform, how a project is built on it and how it is run, and mark only what is not there yet. Each part of the platform has its logo; [`docs/parts.md`](docs/parts.md) says how to add a part, mark it finished and refresh its logo. [`docs/pages-and-look.md`](docs/pages-and-look.md) says how to write a page and change the look.

## Checks

`make help` lists every target. `make tools` installs the pinned, checksum-verified tools into `.tools/` (`make scripts-tools` adds the shell tools). `make check` runs gitleaks, actionlint and zizmor (`secrets-check`, `actions-check`), the Python tests (`python-test`), the shell checks (`scripts-check`) and how the Markdown pages are written (`docs-style-check`, needs Docker); `make test` runs the unit, Python and end-to-end suites. Each CI job runs these targets (after `make tools`):

- Scripts: `scripts-check` (after `make scripts-tools`, which installs shellcheck, shfmt and bats)
- Docs site: `docs-install unit-test docs-build docs-links-dist e2e-test`
- Doc links: `docs-links docs-style-check` (offline lychee, then markdownlint in a container)
- Identifier scan: `docs-install docs-build ids-check`
- Tests: `python-test`

Secrets, workflows and new dependencies are checked on GitHub by the job `Baseline`, which every repository of the organization
shares. It comes from [`pipelines`](https://github.com/lodestar-platform/pipelines) at a released version. `secrets-check`
and `actions-check` find the same faults before a push.

The build draws a link preview card for each page into `dist/og/` (`src/look/cards.mjs`). `docs-links-dist` skips the two links into the template's site, which this build does not hold; the weekly online check covers them.

The tests live in `tests/unit/` (node), `tests/e2e/` (Playwright) and `tests/python/` (pytest). The old target names (`secrets`, `actions`, `idscan`, `docs-test`, `docs-a11y`, `test-py`) still work, with a warning, until 2027-01-15. Names follow [`NAMING.md`](NAMING.md).

The Pages workflow publishes the site on a push to main and checks its links online every week. It opens an issue when they break and closes it when they pass.

## Scripts

- `scripts/tools.sh`: installs the pinned, checksum-verified tools into `.tools/` (`make tools`, `make scripts-tools`), or lists the pins.
  - Usage: `scripts/tools.sh [--dry-run] install [name...]` or `scripts/tools.sh list`.
  - Exit codes: 0 done; 1 bad usage, an unsupported platform or a checksum mismatch; a download error exits with curl's own status (22 for an HTTP error, 35, 52 or 56 after a third reset).
  - A download retries a transient server error (a timeout, or HTTP 408, 429, 500, 502, 503, 504) 3 times, 5 s apart; a 404 fails at once. If `make tools` still stops with `curl: (22) The requested URL returned error: 504`, rerun it, then run `curl -fsSIL <url>` with the url from `tools/pins.tsv`.
  - A connection reset (curl exit 35, 52 or 56) is not in curl's list: the download runs up to 3 times, 5 s apart, printing `⚠ download of <tool> reset (curl exit N), attempt K of 3` for each repeat. Any other exit fails at once, and a third reset stops with `tools: download of <tool> <version> failed (curl exit N) after 3 attempts`; both keep curl's exit status. A partial file never reaches the sha256 check. Rerun `make tools` or the job; if it fails again, check the network (a proxy or firewall that resets TLS). Worst case, each tool takes about an hour (3 attempts x curl's 4 tries x the 300 s `--max-time`), though a real reset fails in seconds.
- `scripts/live-links.sh`: reads the live site's sitemap with curl and runs lychee on every URL in it; the Pages workflow runs it every week.
  - Usage: `scripts/live-links.sh BASE_URL [lychee args...]` (`BASE_URL` ends with a slash); `scripts/live-links.sh -h` prints the help.
  - Exit codes: 0 every link passed; 1 the sitemap lists no URLs; 2 usage error; 127 curl, grep, sed or lychee is missing; otherwise curl's code (sitemap unreadable) or lychee's (its 2 means broken links).

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
