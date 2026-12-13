// Checks on the build's output (src/generated/ and dist/). They run in docs-a11y, after docs-build: missing files fail them.
import { expect, test } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';

const ROOT = new URL('../../', import.meta.url);

test('diagram: frames carry no font, whole diagrams do', async () => {
  const dir = new URL('src/generated/diagrams/', ROOT);
  const svgs = (await readdir(dir)).filter((f) => f.endsWith('.svg'));
  expect(svgs.length).toBeGreaterThan(0);
  for (const file of svgs) {
    const text = await readFile(new URL(file, dir), 'utf8');
    if (/--\d+\.svg$/.test(file)) expect(text, `${file}: a frame carries a font`).not.toMatch(/@font-face|<style/);
    else expect(text, `${file}: a whole diagram lacks its font subset`).toMatch(/@font-face/);
  }
});

test('diagram: the site ships no font files', async () => {
  const files = await readdir(new URL('dist/', ROOT), { recursive: true });
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((f) => /\.(ttf|woff2?)$/i.test(f) && !f.startsWith('_astro/'))).toEqual([]);
  expect(files.filter((f) => /nunito|cascadia|excalidraw/i.test(f))).toEqual([]);
});
