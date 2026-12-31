import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';

import { logo } from '../../astro.config.mjs';

const ROOT = new URL('../../', import.meta.url);

test('the Starlight config sets a logo, and its file exists', async () => {
  assert.ok(logo?.src, 'no logo in astro.config.mjs');
  await access(new URL(logo.src, ROOT));
});

// Other sites and READMEs load these by address (AGENTS.md, "Never"), whether a page here shows them or not.
test('every published brand file is still in public/brand/', async () => {
  for (const name of ['charts', 'deploy', 'fullstack-template', 'infra', 'lodestar-platform', 'pipelines']) {
    await access(new URL(`public/brand/${name}.svg`, ROOT));
  }
  await access(new URL('public/brand/lodestar-platform-social.png', ROOT));
});
