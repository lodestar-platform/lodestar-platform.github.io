# Organization site

The organization's public site, published with GitHub Pages from a workflow. The content is still to come.

## Checks

`make help` lists every target. `make tools` installs the pinned, checksum-verified tools into `.tools/` (`make tools-shell` adds the shell tools). `make check` runs gitleaks, actionlint and zizmor (`secrets-check`, `actions-check`) the Python tests (`python-test`), and the shell checks (`shellcheck`, `shfmt`, `bats`); `make test` runs the unit, Python and end-to-end suites. Each CI job runs these targets (after `make tools`):

- Repository: `secrets-check`, `shellcheck`, `shfmt`, `bats` (after `make tools-shell`, which installs shellcheck, shfmt and bats)
- Workflows: `actions-check`
- Docs site: `docs-install unit-test docs-build docs-links-dist e2e-test`
- Doc links: `docs-links` (offline lychee)
- Identifier scan: `docs-install docs-build ids-check`
- Tests: `python-test`

The tests live in `tests/unit/` (node), `tests/e2e/` (Playwright) and `tests/python/` (pytest). The old target names (`secrets`, `actions`, `idscan`, `docs-test`, `docs-a11y`, `test-py`, `diagrams`) still work, with a warning, until 2027-01-15. Names follow [`NAMING.md`](NAMING.md).

The Pages workflow publishes the site on a push to main and checks its links online every week. It opens an issue when they break and closes it when they pass.

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
