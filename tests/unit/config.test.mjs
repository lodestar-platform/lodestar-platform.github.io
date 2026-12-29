import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import config, { redirects, sidebar } from '../../astro.config.mjs';
import { defaultPort } from '../../playwright.config.mjs';

test('site is https://lodestar-platform.github.io and base is /', () => {
  assert.equal(config.site, 'https://lodestar-platform.github.io');
  assert.equal(config.base, '/');
});

test('the menu has exactly its five groups', () => {
  assert.deepEqual(
    sidebar.map((group) => group.label),
    ['Start here', 'Build on Lodestar', 'Components', 'Runbooks', 'Reference'],
  );
});

test('every page but the start page and the 404 page is in the menu exactly once', async () => {
  const files = await readdir(new URL('../../src/content/docs/', import.meta.url), { recursive: true });
  const slugs = files.filter((f) => /\.mdx?$/.test(f)).map((f) => f.replace(/\.mdx?$/, '')).filter((s) => s !== 'index' && s !== '404');
  assert.deepEqual(sidebar.flatMap((group) => group.items.map((item) => item.slug)).sort(), slugs.sort());
});

test('every redirect target exists', async () => {
  assert.equal(Object.keys(redirects).length, 7);
  for (const target of Object.values(redirects)) {
    const base = new URL(`../../src/content/docs${target.replace(/\/$/, '')}`, import.meta.url);
    const found = await Promise.any(['.md', '.mdx', '/index.md', '/index.mdx'].map((e) => access(new URL(base.href + e))));
    assert.equal(found, undefined, target);
  }
});

test('no page is left under architecture, runbooks or decisions', async () => {
  const files = await readdir(new URL('../../src/content/docs/', import.meta.url), { recursive: true });
  assert.deepEqual(files.filter((f) => /^(architecture|runbooks|decisions)(\/|$)/.test(f) && /\.mdx?$/.test(f)), []);
});

test('pnpm-workspace.yaml sets minimumReleaseAge to 10080', async () => {
  const yaml = await readFile(new URL('../../pnpm-workspace.yaml', import.meta.url), 'utf8');
  assert.match(yaml, /^minimumReleaseAge: 10080$/m);
});

test('the default preview port is neither 4399 nor 4321', () => {
  assert.ok(!['4399', '4321'].includes(String(defaultPort)));
});
