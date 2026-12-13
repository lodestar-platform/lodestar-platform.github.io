// The inline Excalidraw diagrams (src/components/Diagram.astro) on the built site.
import { expect, test } from '@playwright/test';

const PAGE = '/start-here/how-it-fits-together/';

test('a diagram renders inline with an accessible name', async ({ page }) => {
  await page.goto(PAGE);
  const svg = page.locator('figure.diagram svg').first();
  await expect(svg).toHaveAccessibleName(/\S/);
  const alt = await svg.getAttribute('aria-label');
  await expect(svg).toHaveAccessibleName(alt);
});

test('the dark theme applies the filter to a diagram', async ({ page }) => {
  await page.goto(PAGE);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  const filter = await page.locator('figure.diagram svg').first().evaluate((el) => getComputedStyle(el).filter);
  expect(filter).toContain('invert');
});

// The rendered size of each label: its font-size attribute, scaled as the SVG is drawn.
const labelSizes = (page) =>
  page.locator('figure.diagram svg').first().evaluate((svg) => {
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    return [...svg.querySelectorAll('text')].map((t) => Number(t.getAttribute('font-size').replace('px', '')) * scale);
  });

test('diagram labels are 13px or more on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PAGE);
  const sizes = await labelSizes(page);
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
});

test('a diagram scrolls rather than shrinks on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGE);
  expect(Math.min(...(await labelSizes(page)))).toBeGreaterThanOrEqual(12);
  const figure = page.locator('figure.diagram').first();
  expect(await figure.evaluate((f) => f.scrollWidth > f.clientWidth)).toBe(true);
});

for (const path of [PAGE, '/build/how-a-change-ships/']) test(`diagram: no duplicate ids in a page, ${path}`, async ({ page }) => {
  await page.goto(path);
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

// Every diagram on every page that has one: labels stay readable at 1280x800, and the fonts load once from the site.
const PAGES = [
  '/start-here/what-is-lodestar/',
  PAGE,
  '/run/repositories/',
  '/run/identities-and-keys/',
  '/run/github-settings-as-code/',
  '/build/how-a-change-ships/',
  '/build/keyless-signing/',
];

for (const path of PAGES) test(`diagram: every label is 13px or more on desktop, ${path}`, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(path);
  const sizes = await page.locator('figure.diagram svg, figure.diagram-steps svg').evaluateAll((svgs) =>
    svgs.flatMap((svg) => {
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      if (!scale) return []; // a step that is not showing
      return [...svg.querySelectorAll('text')].map((t) => Number(t.getAttribute('font-size').replace('px', '')) * scale);
    }),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
});

const nunito = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Nunito' && f.status === 'loaded').length;
  });

test('diagram labels render in Nunito', async ({ page }) => {
  await page.goto(PAGE);
  const label = page.locator('figure.diagram svg text').first();
  expect(await label.evaluate((t) => getComputedStyle(t).fontFamily)).toMatch(/^"?Nunito/);
  expect(await nunito(page)).toBeGreaterThanOrEqual(1);
  expect(await page.evaluate(() => document.fonts.check('16px Nunito'))).toBe(true);
});

test('diagram labels render in Nunito on the steps page, at step 8', async ({ page }) => {
  await page.goto('/build/how-a-change-ships/');
  const figure = page.locator('figure.diagram-steps');
  for (let i = 0; i < 7; i++) await figure.getByRole('button', { name: 'Next' }).click();
  const label = figure.locator('li.step:visible svg text').first();
  expect(await label.evaluate((t) => getComputedStyle(t).fontFamily)).toMatch(/^"?Nunito/);
  expect(await nunito(page)).toBeGreaterThanOrEqual(1);
  expect(await page.evaluate(() => document.fonts.check('16px Nunito'))).toBe(true);
});

test('a steps page has one diagram font rule per family', async ({ page }) => {
  await page.goto('/build/how-a-change-ships/');
  const families = await page.evaluate(() =>
    [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((r) => r instanceof CSSFontFaceRule).map((r) => r.style.getPropertyValue('font-family')),
  );
  expect(families.filter((f, i) => families.indexOf(f) !== i)).toEqual([]);
  expect(families.length).toBeGreaterThan(0);
});
