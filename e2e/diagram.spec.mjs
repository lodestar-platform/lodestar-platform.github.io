// The inline Excalidraw diagrams (src/components/Diagram.astro) on the built site.
import { expect, test } from '@playwright/test';

const PAGE = '/start-here/how-it-fits-together/';

test('diagram: inline with an accessible name', async ({ page }) => {
  await page.goto(PAGE);
  const svg = page.locator('figure.diagram svg').first();
  await expect(svg).toHaveAccessibleName(/\S/);
  const alt = await svg.getAttribute('aria-label');
  await expect(svg).toHaveAccessibleName(alt);
});

test('diagram: dark theme applies the filter', async ({ page }) => {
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

test('diagram: labels are 13px or more on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PAGE);
  const sizes = await labelSizes(page);
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
});

test('diagram: scrolls rather than shrinks on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGE);
  expect(Math.min(...(await labelSizes(page)))).toBeGreaterThanOrEqual(12);
  const figure = page.locator('figure.diagram').first();
  expect(await figure.evaluate((f) => f.scrollWidth > f.clientWidth)).toBe(true);
});

for (const path of [PAGE, '/architecture/how-a-change-ships/']) test(`diagram: no duplicate ids in a page, ${path}`, async ({ page }) => {
  await page.goto(path);
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});
