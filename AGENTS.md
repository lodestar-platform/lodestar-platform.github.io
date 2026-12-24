# AGENTS.md

Instructions for every coding agent (and person) changing this repository. It is the organization's public documentation site: Astro and Starlight pages under `src/content/docs/`, the look in `src/look/`, published with GitHub Pages.

## Commands (the ones you can't guess)

Run every check below inside a memory cap (rule 1):

```bash
cap() { systemd-run --user --scope --quiet -p MemoryMax=6G -p MemorySwapMax=0 "$@"; }
cap make tools                # the pinned tools into .tools/bin
cap make docs-install         # the site's dependencies
cap make check                # secrets-check, actions-check, python-test, scripts-check
cap make scripts-check        # shellcheck, shfmt and bats over scripts/ and tests/*.bats
cap make unit-test            # node tests in tests/unit/
cap make docs-build           # build into dist/ (needs Chromium for the link preview cards)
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

## Pages and the look

- **Front matter:** `title` and `description` (unique: it is also the link preview card's text). A page about one part of the platform adds `part: <id>`, and its title then shows that part's logo and label. `status: planned|now` is only for something not built that the page's part does not already say.
- **Menu:** a new page goes into `sidebar` in `astro.config.mjs`; a test fails otherwise.
- **Words:** what works gets no label. Only what is not there yet says "Being built" or "Planned"; "Works today" is a heading of the roadmap (and "What works today" on What is Lodestar). Never an internal plan number.
- **Drawings** are made of words, from `src/look/`, each with a `label`:
  - `<Flow label="..." rows={[{ boxes: [{ t, d?, state?, href?, main? }], group? }, { arrow: 'words' }]} />`, or `columns={[{ title?, rows }]}`;
  - `<Track label="..." steps={[{ t, d, by?, state? }]} />` for the numbered steps of one process.
- **Labels and lists:** `<State is="now|planned" />` in a sentence or a cell (anything else stops the build); `<PartPill id="pipelines" />` for a part's own label, which disappears when the part is built; `<Tasks groups={[{ title, links: [[label, href, words]] }]} />` for lists of tasks.
- **Guides:** headings `## 1. Title`, six or more, get "done" buttons and a progress line by themselves.
- **`src/look/` is shared** with the template's site, which compares `src/look.sha256`. It names no part and not the platform: it gets the parts through `look({ parts })`. After a change there, write it again: `(cd src/look && find . -type f | LC_ALL=C sort | sed 's|^\./||' | xargs sha256sum) > src/look.sha256`. Rules of this site alone go into `src/styles/custom.css`.

## The parts and their logos

`src/data/parts.mjs` is the one list of parts. The map, the start page, Repositories, the page titles, the menu badge and each part's label read it. `src/data/progress.mjs` is the list of what the platform gives, for the roadmap; an item names its `part` or none.

- **Add a part:**
  1. Copy its logo into `public/brand/<id>.svg` (below) and add its sha256 to `tests/unit/parts.test.mjs`.
  2. Add it to `src/data/parts.mjs`; the order is the map's, clockwise from the top. Add its name to the same test.
  3. Add a `### <Name>` section with `<PartSection id="<id>" />` and a `<Repo part="<id>" />` row on Repositories.
  4. Put `part: <id>` on its pages. Check the map at 961px and 1280px: the tests find texts that lines or other parts touch.
  5. The start page and the roadmap are at or near the budget of requests (`tests/e2e/site.spec.mjs`): a new logo may pass it.
- **Mark a part as finished:** change its state in `src/data/parts.mjs` to `'built'`. Its labels on the map, the start page, Repositories, its pages and the menu disappear by themselves. Then, by hand: move its items to `built` in `src/data/progress.mjs`, and remove the `<State>` labels of the features that now work (Roadmap, Decisions, Principles and the pages that describe them).
- **Refresh a logo:** copy `brand/icons/<id>.svg` from the `.github` repository over `public/brand/<id>.svg`, unchanged, and put its new sha256 into `tests/unit/parts.test.mjs`. A logo is always a picture file (`<Logo>`), never drawn into the page: the page's styles erase strokes of an inline drawing.

## Where depth lives

- `README.md`: the checks each CI job runs.
- `NAMING.md`: how every kind of name is written, and the names still to move.
- `Makefile`: every target, with a help line.
