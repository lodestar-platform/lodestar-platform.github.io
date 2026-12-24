// The list of parts (src/data/parts.mjs): each has a logo from the brand, a home, and a section on Repositories.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { redirects, sidebar } from '../../astro.config.mjs';
import { parts } from '../../src/data/parts.mjs';
import { progress } from '../../src/data/progress.mjs';

const ROOT = new URL('../../', import.meta.url);
const text = (file) => readFile(new URL(file, ROOT), 'utf8');

// The names, written the same everywhere.
const NAMES = { 'fullstack-template': 'Fullstack template', pipelines: 'Pipelines', charts: 'Charts', deploy: 'Deploy', infra: 'Infra' };

// sha256 of the brand repository's brand/icons/: a copy is never edited here (public/brand/README.md).
const BRAND = {
  'charts.svg': '6f4c892eb2f4309b13b402e33e4ceaa26214d7d9fb8c1009902d776f03832297',
  'deploy.svg': '9474c2e40eb41df5bbfb34e309a7e0d18a50cef8428c0ab8c25d33418072c897',
  'fullstack-template.svg': 'baa5bb56cbf8208f1511abd104360fc2b10ab25931fb4bb8d9e63f96a691db25',
  'infra.svg': '2c90bb363af471ff0c5ce9ad6f325d951c2717a1eac70f55ef348eeadb528063',
  'lodestar-platform.svg': 'b33cc1b256c57a7d32fff5c3c1f369f7214bdd1c79b8444dc3128a1066262251',
  'pipelines.svg': 'b152038be401199b248422e5304d7897b82bedb89daa203f4a8970867b21d7ce',
};

test('the parts have their names, a sentence, a home, a state and a logo', () => {
  assert.deepEqual(Object.fromEntries(parts.map((p) => [p.id, p.name])), NAMES);
  for (const p of parts) {
    assert.match(p.words, /\.$/, p.id);
    assert.ok(p.does, p.id);
    assert.ok(['built', 'now', 'planned'].includes(p.state), `${p.id}: ${p.state}`);
    assert.equal(p.logo, `/brand/${p.id}.svg`);
    assert.ok(p.home === '/fullstack_template/' || p.home === `/run/repositories/#${p.id}`, `${p.id}: ${p.home}`);
  }
});

test('each home on Repositories has its section', async () => {
  const page = await text('src/content/docs/run/repositories.mdx');
  for (const p of parts) assert.match(page, new RegExp(`^<PartHead id="${p.id}">\\n\\n### ${p.name}\\n\\n</PartHead>\\n\\n<PartSection id="${p.id}"`, 'm'), p.id);
});

test('the logos are byte-equal to the brand', async () => {
  const files = (await readdir(new URL('public/brand/', ROOT))).filter((f) => f.endsWith('.svg')).sort();
  assert.deepEqual(files, Object.keys(BRAND).sort());
  for (const f of files) assert.equal(createHash('sha256').update(await readFile(new URL(`public/brand/${f}`, ROOT))).digest('hex'), BRAND[f], f);
});

test('the shared look names no part and not the platform', async () => {
  for (const f of await readdir(new URL('src/look/', ROOT))) {
    if (!/\.(astro|mjs|css)$/.test(f)) continue;
    assert.doesNotMatch(await text(`src/look/${f}`), /lodestar|pipelines|fullstack|\binfra\b|\bcharts\b|\/brand\//i, f);
  }
});

test('a roadmap item names a known part or none', () => {
  for (const item of progress) if (item.part !== undefined) assert.ok(NAMES[item.part], item.what);
});

test('the menu badge comes from the list', () => {
  const badge = (slug) => sidebar.flatMap((g) => g.items).find((i) => i.slug === slug).badge?.text;
  const state = parts.find((p) => p.id === 'deploy').state;
  assert.equal(badge('build/how-a-change-ships'), { now: 'Being built', planned: 'Planned' }[state]);
  assert.ok(redirects);
});

// A page's pill follows its part, so a finished part takes one word: the page must not say the state again.
test('a page names a known part, and does not repeat that part\'s state', async () => {
  const dir = new URL('src/content/docs/', ROOT);
  let seen = 0;
  for (const file of (await readdir(dir, { recursive: true })).filter((f) => /\.mdx?$/.test(f))) {
    const front = (await readFile(new URL(file, dir), 'utf8')).split('\n---\n')[0];
    const part = front.match(/^part:\s*(\S+)$/m)?.[1];
    if (!part) continue;
    seen++;
    const found = parts.find((p) => p.id === part);
    assert.ok(found, `${file}: no part ${part}`);
    assert.doesNotMatch(front, new RegExp(`^status:\\s*${found.state}$`, 'm'), file);
  }
  assert.equal(seen, 11);
});
