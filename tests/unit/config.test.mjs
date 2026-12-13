import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import config, { redirects, topics } from '../../astro.config.mjs';
import { defaultPort } from '../../playwright.config.mjs';

test('site is https://lodestar-platform.github.io and base is /', () => {
  assert.equal(config.site, 'https://lodestar-platform.github.io');
  assert.equal(config.base, '/');
});

test('the topics are exactly the three paths', () => {
  assert.deepEqual(
    topics.map((item) => item.label),
    ['Start here', 'Build on Lodestar', 'Run Lodestar'],
  );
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
