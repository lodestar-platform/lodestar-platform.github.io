# The parts and their logos

`src/data/parts.mjs` is the one list of parts. The map, the start page, the component pages, Repositories, the page
titles, the menu badge and each part's label read it. `src/data/progress.mjs` is the list of what the platform gives,
for the roadmap. An item there names its `part`, or none.

## Add a part

1. Copy its logo into `public/brand/<id>.svg` ([below](#refresh-a-logo)). Add its sha256 to
   `tests/unit/parts.test.mjs` (it fails otherwise).
2. Add it to `src/data/parts.mjs`. The order is the map's, clockwise from the top. Add its name to the same test (it
   fails otherwise).
3. Write its own page, `src/content/docs/components/<id>.mdx`, with `title: <Name>` and `<Component id="<id>" />`
   (`tests/unit/parts.test.mjs` fails otherwise).
4. Add its menu item under Components in `astro.config.mjs`, labelled with its name, with `badge: badge('<id>')`
   (`tests/unit/parts.test.mjs` fails without the item; no test finds a missing badge on the component page).
5. Add a `<Repo part="<id>" />` row on Repositories (`tests/e2e/parts.spec.mjs` fails otherwise).
6. Write the new number of parts, and the part, by hand (no test finds these):
   - `src/content/docs/index.mdx`: "five components".
   - `src/content/docs/start-here/what-is-lodestar.mdx`: "five components" in the description, and a table row.
   - `src/content/docs/start-here/how-it-fits-together.mdx`: the drawing and "Who does what".
7. Put `part: <id>` on its other pages, and follow [Write a page](pages-and-look.md#write-a-page). Check the map at
   961px and 1280px: the tests find texts that lines or other parts touch.
8. The roadmap is at the budget of requests, and the start page is near it (`tests/e2e/site.spec.mjs`): a new logo may
   pass it.

## Mark a part as finished

1. Change its state in `src/data/parts.mjs` to `'built'`. Its labels on the map, the start page, Repositories, its pages
   and the menu disappear by themselves.
2. Set the state of its items to `'built'` in `src/data/progress.mjs`, by hand.
3. Remove, by hand, the `<State>` labels of the features that now work (Roadmap, Decisions, Principles and the pages
   that describe them).

## Refresh a logo

1. Copy `brand/icons/<id>.svg` from the `.github` repository over `public/brand/<id>.svg`, unchanged.
2. Put its new sha256 into `tests/unit/parts.test.mjs` (it fails otherwise).

A logo is always a picture file (`<Logo>`), never drawn into the page: the page's styles erase strokes of an inline
drawing.
