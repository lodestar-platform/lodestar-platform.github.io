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
