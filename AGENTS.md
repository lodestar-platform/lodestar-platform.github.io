# AGENTS.md

## What this is

The organization's public documentation site: Astro and Starlight pages under `src/content/docs/`, the look in
`src/look/`, published with GitHub Pages. The repository is public. These instructions are for every coding agent and
person who changes it.

## Where to read

| Task | Read |
|---|---|
| write or move a page, or add it to the menu | [docs/pages-and-look.md](docs/pages-and-look.md) |
| mark something as not built, draw, or write a guide | [docs/pages-and-look.md](docs/pages-and-look.md#words-labels-and-lists) |
| change the shared look or a colour | [docs/pages-and-look.md](docs/pages-and-look.md#the-shared-look) |
| add a part of the platform, or mark one as finished | [docs/parts.md](docs/parts.md) |
| refresh a logo | [docs/parts.md](docs/parts.md#refresh-a-logo) |
| see which checks each CI job runs, or use a script | [README.md](README.md#checks) |
| name something | [NAMING.md](NAMING.md) |
| find a make target | [Makefile](Makefile), or `make help` |

## Commands

Run every check below inside a memory cap:

```bash
cap() { systemd-run --user --scope --quiet -p MemoryMax=6G -p MemorySwapMax=0 "$@"; }
cap make tools                # the pinned tools into .tools/bin
cap make docs-install         # the site's dependencies
cap make check                # secrets-check, actions-check, python-test, scripts-check, docs-style-check
cap make scripts-check        # shellcheck, shfmt and bats over scripts/ and tests/*.bats
cap make unit-test            # node tests in tests/unit/
cap make docs-build           # build into dist/ (needs Chromium for the link preview cards)
cap make e2e-test             # Playwright and axe on dist/ (tests/e2e/; needs docs-build)
cap make python-test          # pytest in tests/python/ (needs uv)
cap make docs-links           # offline link check of the sources (docs-links-dist checks dist/)
cap make docs-style-check     # how the Markdown pages are written (markdownlint; needs Docker)
cap make ids-check            # identifier scan (needs docs-build)
```

`make help` lists every target. `make test` runs three suites: `unit-test`, `python-test` and `e2e-test`. It does not
run the shell tests.

## Always

1. **Cap the memory of every local check run.** An uncapped run that grows without bound takes the laptop down. A run
   the cap kills is a finding, not a reason to run it again uncapped.
2. **Keep tests in `tests/`:** `unit/` (`*.test.mjs`), `e2e/` (`*.spec.mjs`), `python/` (`test_*.py`), shell tests in
   `tests/*.bats`, fixtures in `tests/fixtures/<area>/<case>/` with cases `pass-<case>` and `fail-<case>`. A test runs
   no live call except where its title says so.
3. **Title a pull request as a Conventional Commit.** `main` takes squash merges only. The required checks are `CI OK`
   and `PR title (Conventional Commits)`, on a branch that is up to date; code scanning must pass too.
4. **`CI OK` waits on every other job.** A renamed job updates its `needs:` and `tests/python/test_workflows.py`.
5. **Change the docs with the behaviour.** A renamed target or path updates the README and the pages that name it, in
   the same pull request.
6. **Follow `NAMING.md`:** make targets are `<area>-<verb>`, shell locals are lower_snake, test titles start with their
   subject. This repository has no names gate, so a reviewer checks new names; the old names it lists move later.

## Ask first

- A new required check. The GitHub settings are code, in the `infra` repository.
- A changed address.
- A new dependency of the site.
- A change of `src/look/`: the template's site shares it.

## Never

- Put an identifier into a tracked file: no account or project ID, no domain beyond the site's own, no email.
  `make ids-check` reads `src/`, `public/`, `README.md` and the built site, and does not look for domains. Check the
  rest by hand.
- Show an internal plan number on a page.
- Move a published address without a redirect in `astro.config.mjs`. Other sites link to site paths and URLs.
- Edit a copy of a brand icon.
