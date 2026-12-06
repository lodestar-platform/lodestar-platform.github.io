# Organization site

The organization's public site, published with GitHub Pages from a workflow. The content is still to come.

## Checks

`make tools` installs the pinned, checksum-verified tools into `.tools/`. `make check` then runs the same gates as CI: gitleaks, actionlint, zizmor and the workflow tests (pytest). `make docs-links` checks the docs' links offline (lychee). The Pages workflow publishes the site on a push to main and checks its links online every week.

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
