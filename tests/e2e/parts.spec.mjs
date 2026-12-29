// The parts of the platform on the built site: each shows its logo and name, only what is not built carries a label,
// and on the map no line touches a text.
import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

import { parts } from '../../src/data/parts.mjs';
import { progress } from '../../src/data/progress.mjs';

const DIST = new URL('../../dist/', import.meta.url);
const html = readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html'))
  .map((f) => [f, readFileSync(new URL(f, DIST), 'utf8').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')]);
const WORD = { now: 'Being built', planned: 'Planned' };
const MAP = { now: '(being built)', planned: '(planned)' };

test('"Works today" stands only on the roadmap, and no star or circle is a mark', () => {
  for (const [file, page] of html) {
    if (file !== 'start-here/roadmap/index.html') expect(page, file).not.toContain('Works today');
    expect(page, file).not.toContain('viewBox="-24 -24 48 48"');
    expect(page, file).not.toMatch(/class="ls-(key|status|state)\b/);
  }
});

test('each home a logo leads to exists', () => {
  for (const p of parts) {
    expect(html.some(([f]) => f === `${p.home.slice(1)}index.html`), p.id).toBe(true);
  }
});

const loaded = (img) => img.evaluate((i) => i.complete && i.naturalWidth > 0);

test('the map: every part by logo and name, a link with a name, and the words say what is not built', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('.ls-hub');
  await expect(map.getByRole('link')).toHaveCount(parts.length + 1);
  await expect(map.getByRole('link', { name: /^Your project/ })).toHaveAttribute('href', '/build/what-you-get/');
  for (const p of parts) {
    const link = map.getByRole('link', { name: new RegExp(`^${p.name}`) });
    await expect(link).toHaveAttribute('href', p.home);
    await expect(link).toContainText(p.does);
    if (p.state === 'built') await expect(link).not.toContainText('(');
    else await expect(link).toContainText(MAP[p.state]);
    const logo = link.locator('img');
    await expect(logo).toHaveAttribute('src', p.logo);
    await expect(logo).toHaveAttribute('alt', '');
    expect(await loaded(logo), p.id).toBe(true);
    expect((await logo.boundingBox()).width).toBe(120);
  }
});

// Each line, cut where the middle circle covers it, against each text; and each node against each other.
const collisions = () => {
  const box = (e) => e.getBoundingClientRect();
  const touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const hub = box(document.querySelector('.ls-hub .ls-middle'));
  const centre = { x: hub.left + hub.width / 2, y: hub.top + hub.height / 2, r: hub.width / 2 };
  const texts = [...document.querySelectorAll('.ls-hub li:not(.ls-middle) span')].map((e) => {
    const range = document.createRange();
    range.selectNodeContents(e);
    return [e.textContent, [...range.getClientRects()]];
  });
  const found = [];
  const lines = [...document.querySelectorAll('.ls-lines line')];
  const own = box(document.querySelector('.ls-lines'));
  for (const line of lines) {
    const end = (n, size) => (line.getAttribute(n).endsWith('%') ? (parseFloat(line.getAttribute(n)) / 100) * size : parseFloat(line.getAttribute(n)));
    const [x1, y1, x2, y2] = [own.left + end('x1', own.width), own.top + end('y1', own.height), own.left + end('x2', own.width), own.top + end('y2', own.height)];
    for (let i = 0; i <= 400; i++) {
      const x = x1 + ((x2 - x1) * i) / 400, y = y1 + ((y2 - y1) * i) / 400;
      if (Math.hypot(x - centre.x, y - centre.y) <= centre.r) continue;
      for (const [text, rects] of texts) if (rects.some((r) => x > r.left - 4 && x < r.right + 4 && y > r.top - 2 && y < r.bottom + 2)) found.push(`a line touches "${text}"`);
    }
  }
  const nodes = [...document.querySelectorAll('.ls-hub a')];
  nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => touch(box(a), box(b)) && found.push(`${a.textContent.trim()} touches ${b.textContent.trim()}`)));
  for (const a of nodes) if (box(a).left < 0 || box(a).right > innerWidth) found.push(`${a.textContent.trim()} leaves the screen`);
  return { lines: lines.length, shown: own.width > 0, dashed: lines.filter((l) => getComputedStyle(l).strokeDasharray !== 'none').length, found: [...new Set(found)] };
};

for (const width of [1440, 1280, 1100, 961, 820, 768]) {
  test(`the map draws solid lines that touch no text, and no two parts touch, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(collisions)).toEqual({ lines: parts.length, shown: true, dashed: 0, found: [] });
  });
}

for (const width of [320, 390]) {
  test(`the map is a list with the logos in a column of their own, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.locator('.ls-lines')).toBeHidden();
    const rows = await page.locator('.ls-hub a').evaluateAll((links) => links.map((a) => {
      const mark = a.firstElementChild.getBoundingClientRect();
      return { mark: mark.width, left: mark.left, clear: [...a.querySelectorAll('span')].every((s) => s.getBoundingClientRect().left >= mark.right + 8), top: a.getBoundingClientRect().top, bottom: a.getBoundingClientRect().bottom };
    }));
    expect(rows.length).toBe(parts.length + 1);
    for (const row of rows) expect([row.mark, row.left, row.clear]).toEqual([40, rows[0].left, true]);
    rows.slice(1).forEach((row, i) => expect(row.top).toBeGreaterThanOrEqual(rows[i].bottom));
  });
}

test('the start page lists the parts, and only what is not built has a label', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Components', exact: true })).toBeVisible();
  const rows = page.locator('.ls-parts li');
  await expect(rows).toHaveCount(parts.length);
  for (const [i, p] of parts.entries()) {
    const row = rows.nth(i);
    await expect(row.getByRole('link')).toHaveAttribute('href', p.home);
    await expect(row).toContainText(p.words);
    await expect(row.locator('.ls-pill')).toHaveText(p.state === 'built' ? [] : [WORD[p.state]]);
  }
});

test('the start page has its groups in the order of the menu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ls-tasks h2, .ls-parts h2')).toHaveText(['Start here', 'Build on Lodestar', 'Components', 'Runbooks', 'Reference']);
});

test('Repositories: a row for each component, and labels only on what is not built', async ({ page }) => {
  await page.goto('/run/repositories/');
  for (const p of parts) {
    const row = page.locator('tr').filter({ has: page.locator(`a[href="${p.home}"] img[src="${p.logo}"]`) });
    await expect(row.locator('.ls-pill')).toHaveText(p.state === 'built' ? [] : [WORD[p.state]]);
  }
  await expect(page.locator('th', { hasText: 'Status' })).toHaveCount(0);
});

test('a component page: its logo, its sentence, its guides and its repository', async ({ page }) => {
  for (const p of parts) {
    await page.goto(p.home);
    const top = page.locator(`.ls-part-of[data-part="${p.id}"]`);
    await expect(top).toContainText(p.words);
    await expect(top.locator('img')).toHaveAttribute('src', p.logo);
    expect((await top.locator('img').boundingBox()).width, p.id).toBe(56);
    await expect(top.locator('.ls-pill')).toHaveText(p.state === 'built' ? [] : [WORD[p.state]]);
    await expect(top.locator('a[href^="https://github.com/"]')).toHaveCount(p.repo ? 1 : 0);
    await expect(top.locator(`a[href="${p.site}"]`)).toHaveCount(p.site ? 1 : 0);
    // every page that shows this logo above its title is listed here
    for (const [file, text] of html) {
      if (!text.includes(`class="ls-title ls-of" data-part="${p.id}"`)) continue;
      await expect(top.locator(`a[href="/${file.replace(/index\.html$/, '')}"]`), file).toHaveCount(1);
    }
  }
});

test('a page of a part shows its logo, its name and, while it is not built, a label', async ({ page }) => {
  let seen = 0;
  for (const [file, text] of html) {
    const id = text.match(/class="ls-title ls-of" data-part="([^"]+)"/)?.[1];
    if (!id) continue;
    seen++;
    const p = parts.find((x) => x.id === id);
    await page.goto(`/${file.replace(/index\.html$/, '')}`);
    const link = page.locator('.ls-title').getByRole('link', { name: p.name, exact: true });
    await expect(link).toHaveAttribute('href', p.home);
    expect((await link.locator('img').boundingBox()).width, file).toBe(56);
    await expect(page.locator('.ls-title .ls-pill')).toHaveText(p.state === 'built' ? [] : [WORD[p.state]]);
    const menu = page.locator('#starlight__sidebar a[aria-current="page"] .sl-badge');
    await expect(menu).toHaveText(p.state === 'built' ? [] : [WORD[p.state]]);
  }
  expect(seen).toBe(11);
});

test('the roadmap shows the logo and name of its part at each item that has one', async ({ page }) => {
  await page.goto('/start-here/roadmap/');
  for (const item of progress) {
    const row = page.locator('.ls-road li').filter({ hasText: item.what });
    const p = parts.find((x) => x.id === item.part);
    await expect(row.locator('img')).toHaveCount(p ? 1 : 0);
    if (!p) continue;
    await expect(row.getByRole('link', { name: p.name, exact: true })).toHaveAttribute('href', p.home);
    expect((await row.locator('img').boundingBox()).width).toBe(24);
  }
});

test('a logo that does not load hides itself', async ({ page }) => {
  await page.route('**/brand/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await expect(page.locator('img.ls-logo').first()).toBeHidden();
});

test('no browser title says a name twice', () => {
  for (const [file, page] of html) {
    const [name, ...rest] = page.match(/<title>([^<]*)/)[1].split(' | ');
    expect(rest, file).not.toContain(name);
  }
});

test('Roadmap: no group is an empty column', async ({ page }) => {
  await page.goto('/start-here/roadmap/');
  const groups = page.locator('.ls-road .ls-steps > div');
  await expect(groups).toHaveCount(3);
  for (const group of await groups.all()) await expect(group.locator('li, p').first()).toBeVisible();
});
