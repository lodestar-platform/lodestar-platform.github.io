import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const ROOT = new URL('../', import.meta.url);

test('diagrams: every source is valid', async () => {
  const dir = new URL('diagrams/', ROOT);
  const names = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.excalidraw'));
  assert.ok(names.length > 0, 'no diagrams/*.excalidraw source');
  for (const name of names) {
    const scene = JSON.parse(await readFile(new URL(name, dir), 'utf8'));
    assert.equal(scene.type, 'excalidraw', name);
    assert.equal(scene.version, 2, name);
    assert.deepEqual(scene.files, {}, `${name}: files must be empty`);
    for (const [i, el] of scene.elements.entries()) {
      assert.equal(el.roughness, 0, `${name}: elements[${i}] roughness`);
      if (el.type === 'text') assert.ok([6, 3].includes(el.fontFamily), `${name}: elements[${i}] fontFamily`);
    }
  }
});

test('diagrams: every Diagram and DiagramSteps has alt and a Diagram: paragraph', async () => {
  const docs = new URL('src/content/docs/', ROOT);
  const files = (await readdir(docs, { recursive: true })).filter((f) => f.endsWith('.mdx'));
  let count = 0;
  for (const file of files) {
    const text = await readFile(new URL(file, docs), 'utf8');
    for (const m of text.matchAll(/<Diagram(?:Steps)?\b[^>]*\/>/g)) {
      count++;
      assert.ok(/\balt="[^"]*\S[^"]*"/.test(m[0]), `${file}: a diagram has no alt`);
      assert.match(text.slice(m.index + m[0].length).trimStart(), /^Diagram:/, `${file}: no Diagram: paragraph`);
    }
  }
  assert.ok(count > 0, 'no page uses <Diagram');
});

test('diagrams: DiagramSteps is used and its frames are numbered', async () => {
  const docs = new URL('src/content/docs/', ROOT);
  const files = (await readdir(docs, { recursive: true })).filter((f) => f.endsWith('.mdx'));
  const steps = [];
  for (const file of files) steps.push(...(await readFile(new URL(file, docs), 'utf8')).matchAll(/<DiagramSteps\b[^>]*name="([^"]+)"/g));
  assert.ok(steps.length > 0, 'no page uses <DiagramSteps');
  for (const [, name] of steps) {
    const scene = JSON.parse(await readFile(new URL(`diagrams/${name}.excalidraw`, ROOT), 'utf8'));
    const frames = scene.elements.filter((el) => el.type === 'frame');
    assert.ok(frames.length > 1, `${name}: needs frames`);
    frames.forEach((f, i) => assert.ok(f.name.startsWith(`${i + 1} `), `${name}: frame "${f.name}" is not step ${i + 1}`));
  }
});

test('diagram: every internal link points at a page, not a redirect', async () => {
  const { redirects } = await import('../astro.config.mjs');
  const docs = new URL('src/content/docs/', ROOT);
  const files = new Set((await readdir(docs, { recursive: true })).map((f) => f.replace(/\.mdx?$/, '')));
  for (const name of (await readdir(new URL('diagrams/', ROOT))).filter((f) => f.endsWith('.excalidraw'))) {
    const scene = JSON.parse(await readFile(new URL(`diagrams/${name}`, ROOT), 'utf8'));
    for (const { link } of scene.elements) {
      if (!link?.startsWith('/')) continue;
      assert.ok(!(link in redirects), `${name}: ${link} is a redirect`);
      assert.ok(files.has(link === '/' ? 'index' : link.replace(/^\/|\/$/g, '')), `${name}: ${link} is no page`);
    }
  }
});

test('diagram: every source is used by a page', async () => {
  const docs = new URL('src/content/docs/', ROOT);
  const files = (await readdir(docs, { recursive: true })).filter((f) => f.endsWith('.mdx'));
  const text = (await Promise.all(files.map((f) => readFile(new URL(f, docs), 'utf8')))).join('\n');
  for (const f of (await readdir(new URL('diagrams/', ROOT))).filter((n) => n.endsWith('.excalidraw'))) {
    assert.ok(text.includes(`name="${f.slice(0, -'.excalidraw'.length)}"`), `${f} is used by no page`);
  }
});
