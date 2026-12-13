import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { logo } from '../../astro.config.mjs';

const ROOT = new URL('../../', import.meta.url);

test('the Starlight config sets a logo, and its file exists', async () => {
  assert.ok(logo?.src, 'no logo in astro.config.mjs');
  await access(new URL(logo.src, ROOT));
});

test('every /brand/*.svg a page references exists in public/brand/', async () => {
  const docs = new URL('src/content/docs/', ROOT);
  const files = (await readdir(docs, { recursive: true })).filter((f) => /\.mdx?$/.test(f));
  const refs = new Set();
  for (const file of files) {
    const text = await readFile(new URL(file, docs), 'utf8');
    for (const [, name] of text.matchAll(/\/brand\/([\w.-]+\.svg)/g)) refs.add(name);
  }
  assert.ok(refs.size > 0, 'no page references a brand icon');
  for (const name of refs) await access(new URL(`public/brand/${name}`, ROOT));
});
