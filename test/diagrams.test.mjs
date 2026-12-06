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

test('diagrams: every Diagram has alt and a Diagram: paragraph', async () => {
  const docs = new URL('src/content/docs/', ROOT);
  const files = (await readdir(docs, { recursive: true })).filter((f) => f.endsWith('.mdx'));
  let count = 0;
  for (const file of files) {
    const text = await readFile(new URL(file, docs), 'utf8');
    for (const m of text.matchAll(/<Diagram\b[^>]*\/>/g)) {
      count++;
      assert.ok(/\balt="[^"]*\S[^"]*"/.test(m[0]), `${file}: a Diagram has no alt`);
      assert.match(text.slice(m.index + m[0].length).trimStart(), /^Diagram:/, `${file}: no Diagram: paragraph`);
    }
  }
  assert.ok(count > 0, 'no page uses <Diagram');
});
