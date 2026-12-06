# Organization site

The organization's public site, published with GitHub Pages from a workflow. The content is still to come.

## Checks

`make tools` installs the pinned, checksum-verified tools into `.tools/`. `make check` then runs the same gates as CI: gitleaks, actionlint and zizmor.

## Contributing

- Pull request titles follow Conventional Commits, for example `docs: fix a typo`.
- `main` takes squash merges only, after `CI OK` and the PR-title check pass.
