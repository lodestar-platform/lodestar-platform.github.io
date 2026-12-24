// Checks on the built site (dist/). They run in e2e-test, after docs-build: missing files fail them.
import { expect, test } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';

import { pages } from './pages.mjs';

const DIST = new URL('../../dist/', import.meta.url);
const files = await readdir(DIST, { recursive: true });
const html = await Promise.all(files.filter((f) => f.endsWith('.html')).map(async (f) => [f, await readFile(new URL(f, DIST), 'utf8')]));

test('the site ships its own fonts only from _astro/', () => {
  expect(files.filter((f) => /\.(ttf|woff2?)$/i.test(f) && !f.startsWith('_astro/'))).toEqual([]);
  expect(files.filter((f) => /nunito|cascadia|excalidraw/i.test(f))).toEqual([]);
});

// What a reader, a screen reader or a link preview gets: the text, and the attributes that hold words.
const words = (page) => {
  const body = page.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ');
  const attributes = [...body.matchAll(/\s(?:alt|title|content|aria-label|data-label)="([^"]*)"/g)].map((m) => m[1]);
  return [body.replace(/<[^>]+>/g, ' '), ...attributes].join('\n');
};
const PLAN_NUMBER = /\bP[0-6]b?\b/;

test('the plan number check reads text and attributes', () => {
  for (const page of ['<p>Planned (P5)</p>', '<img alt="the P2b charts">', '<h2>P0: Move</h2>']) expect(words(page)).toMatch(PLAN_NUMBER);
  expect(words('<h2 id="p6-a-production-cluster">A production cluster</h2><script>P1</script>')).not.toMatch(PLAN_NUMBER);
});

test('no built page shows an internal plan number', () => {
  expect(html.length).toBeGreaterThan(pages.length);
  for (const [file, page] of html) expect(words(page).match(PLAN_NUMBER), file).toBeNull();
});

// Addresses with these anchors were published; other sites may link them.
test('the old anchors of the roadmap still lead there', () => {
  const [, roadmap] = html.find(([f]) => f === 'start-here/roadmap/index.html');
  for (const id of [
    'p0-move-and-identities', 'p1-github-as-code', 'docs-this-site', 'template-50', 'p2-shared-workflows-and-gates', 'p2b-shared-charts',
    'p3-the-cluster-platform-by-gitops', 'p4-app-delivery-by-gitops', 'p5-generator-and-onboarding', 'p6-a-production-cluster',
  ]) expect(roadmap, id).toContain(`id="${id}"`);
});

const meta = (page, name) => page.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];

test('every page has its own title, description and link preview card', async () => {
  const seen = { card: new Set(), description: new Set(), title: new Set() };
  for (const path of [...pages, '/404']) {
    const file = path === '/404' ? '404.html' : `${path.slice(1)}index.html`;
    const [, page] = html.find(([f]) => f === file);
    const card = meta(page, 'og:image');
    const description = meta(page, 'description');
    expect(card, file).toMatch(/^https:\/\/lodestar-platform\.github\.io\/og\/.+\.png$/);
    expect(meta(page, 'twitter:image'), file).toBe(card);
    expect(meta(page, 'og:image:alt'), file).toBe(meta(page, 'og:title'));
    expect(description, file).toBeTruthy();
    const title = page.match(/<title>([^<]+)<\/title>/)?.[1];
    expect(title, file).toBeTruthy();
    expect(seen.title.has(title), `${file}: the title ${title} is another page's`).toBe(false);
    seen.title.add(title);
    expect(seen.card.has(card), `${file}: card ${card} is another page's`).toBe(false);
    expect(seen.description.has(description), `${file}: the description is another page's`).toBe(false);
    seen.card.add(card);
    seen.description.add(description);
    const png = await readFile(new URL(`.${new URL(card).pathname}`, DIST));
    expect([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], card).toEqual(['PNG', 1200, 630]);
  }
});

// Anchors and labels point at ids, so an id may stand only once in a page.
const twice = (page) => {
  const ids = [...page.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').matchAll(/<[^>]*?\sid="([^"]+)"/g)].map((m) => m[1]);
  return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
};

test('no built page holds an id twice', () => {
  expect(twice('<p id="a"></p><span class="x" id="a"></span><p id="b"></p>')).toEqual(['a']);
  expect(html.map(([file, page]) => [file, twice(page)]).filter(([, ids]) => ids.length)).toEqual([]);
});
