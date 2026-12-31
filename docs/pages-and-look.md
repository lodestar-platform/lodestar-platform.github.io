# Pages and the look

## Write a page

- **Front matter:** `title` and `description`. The description is unique: it is also the link preview card's text.
- A page about one part of the platform adds `part: <id>`. Its title then shows that part's logo and label.
  - Add the page to the list in `tests/unit/content.test.mjs` (that test fails otherwise).
  - Raise the number of pages with a part in `tests/unit/parts.test.mjs` and `tests/e2e/parts.spec.mjs` (both fail
    otherwise).
- `status: planned|now` is only for something not built that the page's part does not already say.
  - On a page of a built part, `tests/e2e/parts.spec.mjs` expects no label at the title, so it fails. Write
    `<State is="planned" />` in the text there instead.
- **Menu:** a new page goes into `sidebar` in `astro.config.mjs` (`tests/unit/config.test.mjs` and
  `tests/e2e/site.spec.mjs` fail otherwise).
  - While the page's part is not built, its menu item takes `badge: badge('<id>')` (`tests/e2e/parts.spec.mjs` fails
    otherwise).
- **A moved page** needs a redirect in `astro.config.mjs`, and the new number of redirects in
  `tests/unit/config.test.mjs` (it fails otherwise).

## Words, labels and lists

- What works gets no label. Only what is not there yet says "Being built" or "Planned".
- "Works today" is a heading of the roadmap only.
- Never write an internal plan number.
- `<State is="now|planned" />` labels something in a sentence or a cell. Any other value stops the build.
- `<PartPill id="pipelines" />` is a part's own label. It disappears when the part is built.
- `<Tasks groups={[{ title, links: [[label, href, words]] }]} />` is for lists of tasks.

## Drawings

Drawings are made of words, from `src/look/`, each with a `label`:

- `<Flow label="..." rows={[{ boxes: [{ t, d?, state?, href?, main?, part? }], group? }, { arrow: 'words' }]} />`, or
  `columns={[{ title?, rows }]}`.
- `<Track label="..." steps={[{ t, d, by?, state? }]} />` for the numbered steps of one process.

## Guides

Write the headings as `## 1. Title`. With six or more, they get "done" buttons and a progress line by themselves.

## The shared look

- `src/look/` is shared with the template's site. It names no part and not the platform: it gets the parts through
  `look({ parts })`.
- Rules of this site alone go into `src/styles/custom.css`.
- After a change in `src/look/`, write the checksums again (`tests/unit/look.test.mjs` fails otherwise):

  ```bash
  (cd src/look && find . -type f | LC_ALL=C sort | sed 's|^\./||' | xargs sha256sum) > src/look.sha256
  ```

- The template keeps its copy in `docs-site/src/look/`, with its own `docs-site/src/look.sha256`. Copy both there; no
  test compares the two repositories.
- A colour of the look stands in `src/look/look.css`, and as a literal value also in `src/look/cards.mjs` and
  `src/look/star.mjs`. Change each; no test finds one you miss.
- `public/favicon.svg` is the platform's logo, unchanged. A new brand colour comes from the `.github` repository
  ([Refresh a logo](parts.md#refresh-a-logo)), never by an edit here.
