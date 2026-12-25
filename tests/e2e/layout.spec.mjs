// Every page on a small and a middle screen and with large letters: no sideways scroll, a box that scrolls is a tab
// stop, and nothing moves while the page loads.
import { expect, test } from '@playwright/test';

import { all as pages } from './pages.mjs';

const LARGE = 'html { font-size: 200% !important; }';
const sizes = [
  { name: '320px', width: 320 },
  { name: '360px', width: 360 },
  { name: '390px', width: 390 },
  { name: '768px', width: 768 },
  { name: '820px', width: 820 },
  { name: '1280px', width: 1280 },
  { name: '1280px, letters twice as large', width: 1280, style: LARGE },
  { name: '390px, letters twice as large', width: 390, style: LARGE },
];

for (const { name, width, style } of sizes) {
  test(`no page scrolls sideways and every box that scrolls takes the keyboard, ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      if (style) await page.addStyleTag({ content: style });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
      // the script that sets the tab stop runs after a resize is seen, so poll
      await expect
        .poll(() => page.evaluate(() => [...document.querySelectorAll('.ls-table, .expressive-code pre')].filter((box) => box.scrollWidth > box.clientWidth + 1 !== (box.getAttribute('tabindex') === '0')).map((box) => box.getAttribute('aria-label')).concat(
          // any other box that scrolls: the keyboard must reach it too
          [...document.querySelectorAll('body *')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && e.tabIndex < 0 && /auto|scroll/.test(getComputedStyle(e).overflowX) && !e.querySelector('[role="tab"]')).map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`),
        )), { message: path })
        .toEqual([]);
    }
  });
}

test('a table that scrolls has a name and moves by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  let moved = 0;
  for (const path of pages) {
    await page.goto(path);
    const boxes = page.locator('.ls-table[tabindex="0"], .expressive-code pre[tabindex="0"]');
    if ((await boxes.count()) === 0) continue;
    const box = boxes.first();
    await expect(box).toHaveAttribute('aria-label', /\S/);
    await box.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => box.evaluate((b) => b.scrollLeft), { message: path }).toBeGreaterThan(0);
    moved++;
  }
  expect(moved, 'no page has a box that scrolls: the test proves nothing').toBeGreaterThan(0);
});

// a phone is measured slowed, in site.spec.mjs
for (const width of [1280]) {
  test(`the layout does not shift while a page loads, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const path of pages) {
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(await page.evaluate(() => document.fonts.ready.then(() => window.shift)), path).toBeLessThan(0.05);
    }
  });
}

// A long message in a first column once left the other columns a few letters wide.
test('no column of a table is squeezed, and a tablet shows every column', async ({ page }) => {
  test.setTimeout(180_000);
  let stacked = 0;
  for (const width of [1280, 820]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto(path, { waitUntil: 'load' });
      const found = await page.evaluate(() => [...document.querySelectorAll('.ls-table')].filter((t) => t.checkVisibility()).flatMap((t) => {
        const rows = [...t.querySelectorAll('tbody tr')], block = rows.length > 0 && getComputedStyle(rows[0]).display === 'block';
        if (block) return [t.scrollWidth > t.clientWidth + 1 ? 'cut' : 'stacked'];
        const squeezed = rows.flatMap((r) => [...r.cells]).filter((c) => c.textContent.trim().length > 40 && c.getBoundingClientRect().width < 90);
        return squeezed.slice(0, 2).map((c) => `${Math.round(c.getBoundingClientRect().width)} px for "${c.textContent.trim().slice(0, 40)}"`);
      }));
      stacked += found.filter((f) => f === 'stacked').length;
      expect(found.filter((f) => f !== 'stacked'), `${path} ${width}`).toEqual([]);
    }
  }
  expect(stacked, 'no table is stacked on a tablet: the test proves nothing').toBeGreaterThan(0);
});
