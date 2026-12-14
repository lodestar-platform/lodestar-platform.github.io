# AGENTS.md

Instructions for every coding agent (and person) changing this repository. It is the organization's public documentation site: Astro and Starlight pages under `src/content/docs/`, Excalidraw diagrams under `diagrams/`, published with GitHub Pages.

## Commands (the ones you can't guess)

Run every check below inside a memory cap (rule 1):

```bash
cap() { systemd-run --user --scope --quiet -p MemoryMax=6G -p MemorySwapMax=0 "$@"; }
cap make tools                # the pinned tools into .tools/bin
cap make docs-install         # the site's dependencies
cap make check                # secrets-check, actions-check, python-test, scripts-check
cap make scripts-check         # shellcheck, shfmt and bats over scripts/ and tests/*.bats
cap make unit-test            # node tests in tests/unit/
cap make docs-build           # build into dist/ (needs Chromium for the diagrams)
cap make e2e-test             # Playwright and axe on dist/ (tests/e2e/; needs docs-build)
cap make python-test          # pytest in tests/python/
cap make docs-links           # offline link check (docs-links-dist checks dist/)
cap make ids-check            # identifier scan (needs docs-build)
```

`make help` lists every target. `make test` runs the three suites.

## Mandatory rules (each with a why)

1. **Every local check run is memory-capped.** An uncapped run that grows without bound takes the laptop down; a run the cap kills is a finding, not a reason to rerun it uncapped.
2. **No identifiers in tracked files:** no account or project IDs, no domains beyond the site's own, no emails. `make ids-check` scans the sources and the built site for them.
3. **Tests sit in `tests/`:** `unit/` (`*.test.mjs`), `e2e/` (`*.spec.mjs`), `python/` (`test_*.py`), fixtures in `tests/fixtures/<area>/<case>/` with cases `pass-<case>` and `fail-<case>`. A test runs no live call except where its title says so.
4. **Site paths and URLs do not change.** Other sites link to them; a moved page needs a redirect in `astro.config.mjs`.
5. **Pull request titles follow Conventional Commits.** `main` takes squash merges only, after `CI OK`. The required checks are `CI OK` and the PR-title check. `CI OK` waits on every other job, so a job rename updates its `needs:` and the tests.
6. **A change that renames a target or a path carries its docs in the same PR:** the README and the pages that name it.
7. **Names follow `NAMING.md`** (the Lodestar naming convention): make targets are `<area>-<verb>`, shell locals are lower_snake, test titles start with their subject. This repository has no names gate yet, so a reviewer checks new names against `NAMING.md`; the old names it lists move later.

## Where depth lives

- `README.md`: the checks each CI job runs.
- `NAMING.md`: how every kind of name is written, and the names still to move.
- `Makefile`: every target, with a help line.
