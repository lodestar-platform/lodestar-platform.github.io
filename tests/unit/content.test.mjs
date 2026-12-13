import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const ROOT = new URL('../../src/content/docs/', import.meta.url);

const files = (await readdir(ROOT, { recursive: true })).filter((f) => /\.mdx?$/.test(f));
const pages = await Promise.all(
  files.map(async (file) => {
    const text = await readFile(new URL(file, ROOT), 'utf8');
    const [, frontmatter = '', body = text] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
    return { file, frontmatter, body };
  }),
);

const status = (page) => page.frontmatter.match(/^status:\s*(\S+)\s*$/m)?.[1];

test('every page has a status', () => {
  assert.ok(pages.length > 0);
  for (const page of pages) {
    assert.ok(['built', 'planned', 'mixed'].includes(status(page)), `${page.file}: status is ${status(page)}`);
  }
});

test('a page naming pipelines, charts, Argo CD or Kyverno is planned or mixed, or carries a Planned badge', () => {
  for (const page of pages) {
    if (!/\b(pipelines|charts|Argo CD|Kyverno)\b/i.test(page.body)) continue;
    assert.ok(
      ['planned', 'mixed'].includes(status(page)) || /Planned \(P\d+b?\)/.test(page.body),
      `${page.file} names a planned part but is neither planned nor mixed and has no Planned badge`,
    );
  }
});

test('no page uses a mermaid block', () => {
  for (const page of pages) assert.doesNotMatch(page.body, /^```mermaid/m, page.file);
});

test('every Diagram and DiagramSteps is followed by a Diagram: paragraph', () => {
  for (const page of pages) {
    for (const m of page.body.matchAll(/<Diagram(?:Steps)?\b[^>]*\/>/g)) {
      assert.match(page.body.slice(m.index + m[0].length).trimStart(), /^Diagram:/, `${page.file}: a diagram has no Diagram: paragraph`);
    }
  }
});

test('no page links into planning or mentions wiki/plans', () => {
  for (const page of pages) {
    assert.doesNotMatch(page.body, /wiki\/plans/, page.file);
    assert.doesNotMatch(page.body, /\]\([^)]*\bplanning\b[^)]*\)|href=["'][^"']*\bplanning\b/, page.file);
  }
});

test('the build and run paths have their pages', () => {
  const expected = {
    'build/what-you-get.md': 'mixed',
    'build/ship-a-change.md': 'mixed',
    'build/start-a-project.md': 'planned',
    'build/checks-and-gates.md': 'mixed',
    'build/keyless-signing.mdx': 'built',
    'run/apply-infrastructure.md': 'built',
    'run/handle-drift.md': 'built',
  };
  for (const [file, want] of Object.entries(expected)) {
    const page = pages.find((p) => p.file === file);
    assert.ok(page, `${file} is missing`);
    assert.equal(status(page), want, `${file}: status`);
  }
  assert.match(pages.find((p) => p.file === 'build/start-a-project.md').body, /Planned \(P5\)/);
});

// Components a page uses (`<Name` with a capital letter, outside code) that it does not import.
const unimported = (body) => {
  const imported = new Set();
  for (const [, names] of body.matchAll(/^import\s+(.+?)\s+from\s+['"][^'"]+['"]/gm)) {
    for (const name of names.replace(/[{}]/g, '').split(',')) imported.add(name.trim().split(/\s+as\s+/).pop());
  }
  const prose = body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
  return [...new Set([...prose.matchAll(/<([A-Z][A-Za-z0-9]*)\b/g)].map((m) => m[1]))].filter((name) => !imported.has(name));
};

test('the import check finds a component a page does not import', () => {
  assert.deepEqual(unimported("import A from './a.astro';\n\n<A />\n<B />\n"), ['B']);
  assert.deepEqual(unimported("import { C, D as E } from 'x';\n\n<C /><E />\n"), []);
  assert.deepEqual(unimported('`<Code />` and\n\n```\n<Fenced />\n```\n'), []);
});

test('every .mdx page imports each component it uses', () => {
  for (const page of pages.filter((p) => p.file.endsWith('.mdx'))) {
    assert.deepEqual(unimported(page.body), [], `${page.file} uses a component it does not import`);
  }
});
