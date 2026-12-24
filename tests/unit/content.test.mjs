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

// An overview page holds things in every state, so it carries no status of its own.
const OVERVIEWS = ['run/decisions.mdx', 'start-here/principles.mdx', 'start-here/roadmap.mdx'];

test('a page has the status built, planned or mixed, and an overview page has none', () => {
  assert.ok(pages.length > 0);
  for (const page of pages) {
    if (OVERVIEWS.includes(page.file)) assert.equal(status(page), undefined, page.file);
    else assert.ok(['built', 'planned', 'mixed'].includes(status(page)), `${page.file}: status is ${status(page)}`);
  }
});

// A mark: the words themselves, a <State>, or a state of a drawing, map or list.
const MARK = /\b(Planned|Being built)\b|\bis="(now|planned)"|'(now|planned)'/;

test('a page naming pipelines, charts, Argo CD or Kyverno is planned or mixed, or marks a part Being built or Planned', () => {
  for (const page of pages) {
    if (!/\b(pipelines|charts|Argo CD|Kyverno)\b/i.test(page.body)) continue;
    assert.ok(
      ['planned', 'mixed'].includes(status(page)) || MARK.test(page.body),
      `${page.file} names a planned part but is neither planned nor mixed and marks nothing`,
    );
  }
});

test('no page uses a mermaid block', () => {
  for (const page of pages) assert.doesNotMatch(page.body, /^```mermaid/m, page.file);
});

test('every Flow and Track has a label', () => {
  const drawings = pages.flatMap((page) => [...page.body.matchAll(/<(?:Flow|Track)\b[\s\S]*?\/>/g)].map((m) => [page.file, m[0]]));
  assert.ok(drawings.length > 0, 'no page uses <Flow or <Track');
  for (const [file, tag] of drawings) assert.match(tag, /^<\w+\s+label=("[^"]*\S[^"]*"|\{)/, `${file}: a drawing has no label`);
});

test('no page links into planning or mentions wiki/plans', () => {
  for (const page of pages) {
    assert.doesNotMatch(page.body, /wiki\/plans/, page.file);
    assert.doesNotMatch(page.body, /\]\([^)]*\bplanning\b[^)]*\)|href=["'][^"']*\bplanning\b/, page.file);
  }
});

test('the build and run paths have their pages', () => {
  const expected = {
    'build/what-you-get.mdx': 'mixed',
    'build/ship-a-change.mdx': 'built',
    'build/start-a-project.mdx': 'mixed',
    'build/checks-and-gates.mdx': 'mixed',
    'build/keyless-signing.mdx': 'built',
    'run/apply-infrastructure.mdx': 'built',
    'run/handle-drift.mdx': 'built',
  };
  for (const [file, want] of Object.entries(expected)) {
    const page = pages.find((p) => p.file === file);
    assert.ok(page, `${file} is missing`);
    assert.equal(status(page), want, `${file}: status`);
  }
  // What a new project cannot do yet is marked so.
  assert.match(pages.find((p) => p.file === 'build/start-a-project.mdx').body, /^## How it will work later\n\n<State is="planned" \/>$/m);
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
