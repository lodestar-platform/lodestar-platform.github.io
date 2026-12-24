import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { parts } from '../../src/data/parts.mjs';

const ROOT = new URL('../../src/content/docs/', import.meta.url);

const files = (await readdir(ROOT, { recursive: true })).filter((f) => /\.mdx?$/.test(f));
const pages = await Promise.all(
  files.map(async (file) => {
    const text = await readFile(new URL(file, ROOT), 'utf8');
    const [, frontmatter = '', body = text] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
    return { file, frontmatter, body };
  }),
);

const front = (page, key) => page.frontmatter.match(new RegExp(`^${key}:\\s*(\\S+)\\s*$`, 'm'))?.[1];

// Works is the normal case and says nothing: only what is not there yet is marked.
test('a page has no status but planned or now', () => {
  assert.ok(pages.length > 0);
  for (const page of pages) assert.ok([undefined, 'planned', 'now'].includes(front(page, 'status')), `${page.file}: status`);
});

// A mark: the words themselves, a pill (<State>, or a part's own), or a state of a drawing.
const MARK = /\b(Planned|Being built)\b|\bis="(now|planned)"|'(now|planned)'|<(PartPill|PartSection|Repo)\b/;
const unbuilt = (page) => ['planned', 'now'].includes(front(page, 'status') ?? parts.find((p) => p.id === front(page, 'part'))?.state);

// What a name stands for: the test lets go of it once that part is finished.
const LATER = { pipelines: 'pipelines', charts: 'charts', 'Argo CD': 'deploy', Kyverno: 'deploy' };

test('a page naming pipelines, charts, Argo CD or Kyverno before they are built is about something not built, or marks it', () => {
  const words = Object.keys(LATER).filter((w) => parts.find((p) => p.id === LATER[w]).state !== 'built');
  for (const page of pages) {
    if (!words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(page.body))) continue;
    assert.ok(unbuilt(page) || MARK.test(page.body), `${page.file} names a planned part and marks nothing`);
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

test('the build and run paths have their pages, each with its part', () => {
  const expected = {
    'build/what-you-get.mdx': 'fullstack-template',
    'build/ship-a-change.mdx': 'fullstack-template',
    'build/start-a-project.mdx': 'fullstack-template',
    'build/checks-and-gates.mdx': 'fullstack-template',
    'build/keyless-signing.mdx': 'fullstack-template',
    'build/how-a-change-ships.mdx': 'deploy',
    'run/apply-infrastructure.mdx': 'infra',
    'run/change-a-github-setting.mdx': 'infra',
    'run/handle-drift.mdx': 'infra',
    'run/identities-and-keys.mdx': 'infra',
    'run/github-settings-as-code.mdx': 'infra',
  };
  for (const [file, want] of Object.entries(expected)) {
    const page = pages.find((p) => p.file === file);
    assert.ok(page, `${file} is missing`);
    assert.equal(front(page, 'part'), want, `${file}: part`);
  }
  assert.deepEqual(pages.filter((p) => front(p, 'part') && !expected[p.file]).map((p) => p.file), []);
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
