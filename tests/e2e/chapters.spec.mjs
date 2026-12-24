// The "done" marks of a long guide. This site has no such guide yet, so the test builds a copy of the site that
// holds one: the real config, the real shared folder, and one added page.
import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CHAPTERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];

test('a tick saved under the old storage key is still shown', async ({ page }) => {
  test.setTimeout(300_000);
  const copy = mkdtempSync(join(tmpdir(), 'guide-'));
  try {
    for (const name of ['astro.config.mjs', 'package.json', 'public', 'src']) cpSync(join(ROOT, name), join(copy, name), { recursive: true });
    // the installed packages, without the build caches Astro and Vite keep beside them
    mkdirSync(join(copy, 'node_modules'));
    for (const name of readdirSync(join(ROOT, 'node_modules'))) {
      if (name !== '.astro' && name !== '.vite') symlinkSync(join(ROOT, 'node_modules', name), join(copy, 'node_modules', name));
    }
    const chapters = CHAPTERS.map((name, i) => `## ${i + 1}. ${name}\n\nWords.\n`).join('\n');
    writeFileSync(join(copy, 'src/content/docs/a-guide.md'), `---\ntitle: A guide\ndescription: A guide of six chapters.\n---\n\n${chapters}`);
    // NODE_PATH as pnpm sets it: the build's chunks find the native packages through it
    const env = { ...process.env, NODE_PATH: join(ROOT, 'node_modules/.pnpm/node_modules') };
    execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { cwd: copy, env, encoding: 'utf8', stdio: 'pipe' });

    await page.route('http://guide.test/**', (route) => {
      let file = join(copy, 'dist', new URL(route.request().url()).pathname);
      if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = join(file, 'index.html');
      return statSync(file, { throwIfNoEntry: false }) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
    });
    await page.addInitScript(() => localStorage.setItem('lodestar-done:/a-guide/', '["1-one"]'));
    await page.goto('http://guide.test/a-guide/');
    await expect(page.getByText('1 of 6 chapters done')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chapter 1 is done' })).toHaveAttribute('aria-pressed', 'true');

    // the first new mark saves both under the new key
    await page.getByRole('button', { name: 'Mark chapter 2 as done' }).click();
    await page.reload();
    await expect(page.getByText('2 of 6 chapters done')).toBeVisible();
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
