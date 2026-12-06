# Organization site

The organization's public site, published with GitHub Pages from a workflow. The content is still to come.

## Checks

`make help` lists every target. `make tools` installs the pinned, checksum-verified tools into `.tools/`. `make check` runs gitleaks, actionlint and zizmor (`secrets`, `actions`) plus the workflow tests. Each CI job runs these targets (after `make tools`):

- Repository: `secrets`
- Workflows: `actions`
- Docs site: `docs-install docs-test docs-build docs-links-dist docs-a11y`
- Doc links: `docs-links` (offline lychee)
- Identifier scan: `docs-install docs-build idscan`
- Tests: `test-py`

The Pages workflow publishes the site on a push to main and checks its links online every week. It opens an issue when they break and closes it when they pass.

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
