import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import config, { sidebar } from '../astro.config.mjs';

test('site is https://lodestar-platform.github.io and base is /', () => {
  assert.equal(config.site, 'https://lodestar-platform.github.io');
  assert.equal(config.base, '/');
});

test("the sidebar's top-level labels are exactly the four sections", () => {
  assert.deepEqual(
    sidebar.map((item) => item.label),
    ['Start here', 'Architecture', 'Runbooks', 'Decisions'],
  );
});

test('pnpm-workspace.yaml sets minimumReleaseAge to 10080', async () => {
  const yaml = await readFile(new URL('../pnpm-workspace.yaml', import.meta.url), 'utf8');
  assert.match(yaml, /^minimumReleaseAge: 10080$/m);
});
