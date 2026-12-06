// Exports each diagrams/<name>.excalidraw to SVG in src/generated/diagrams/, once whole and once per frame.
// @excalidraw/utils runs in Playwright's Chromium from a local server; its fonts are inlined in the bundle.
// A frame's SVG has its @font-face rules stripped: the whole-diagram SVG keeps its own, and DiagramSteps inlines those once.
// Exits 1 on a failed export, a link that is not a site path or https, an SVG over 300 KB, or any request outside the local server.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = new URL('../', import.meta.url);
// DIAGRAMS_DIR and OUT_DIR (paths) override the defaults; the tests use them.
const dirUrl = (path, fallback) => (path ? pathToFileURL(`${resolve(path)}/`) : new URL(fallback, ROOT));
const SRC = dirUrl(process.env.DIAGRAMS_DIR, 'diagrams/');
const OUT = dirUrl(process.env.OUT_DIR, 'src/generated/diagrams/');
const MAX_BYTES = 300 * 1024;
const bundle = await readFile(new URL('node_modules/@excalidraw/utils/dist/prod/index.js', ROOT));

// Every link is checked before a browser starts.
const sources = (await readdir(SRC)).filter((f) => f.endsWith('.excalidraw')).sort();
let badLink = false;
for (const source of sources) {
  const { elements = [] } = JSON.parse(await readFile(new URL(source, SRC), 'utf8'));
  for (const { id, link } of elements) {
    if (link && !/^(\/(?!\/)|https:\/\/)/.test(link)) {
      console.error(`export-diagrams: ${source}: ${id} has link ${link}: use a site path or https://`);
      badLink = true;
    }
  }
}
if (badLink) process.exit(1);

const server = createServer((req, res) => {
  if (req.url === '/excalidraw-utils.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(bundle);
  res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>export</title>');
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();
const page = await browser.newPage();
const outside = [];
await page.route('**/*', (route) => {
  const url = new URL(route.request().url());
  if (['localhost', '127.0.0.1'].includes(url.hostname)) return route.continue();
  outside.push(url.href);
  return route.abort();
});
await page.goto(`http://127.0.0.1:${server.address().port}/`);

// Runs in the page: the SVG markup of the scene, or of one frame. Each link gets the name of its shape's text, and
// every id gets the file's prefix, so that several SVGs can share a page.
const exportSvg = async ({ scene, frameId, prefix }) => {
  const { exportScene } = await import('/excalidraw-utils.js');
  const MARK = '#excalidraw-element=';
  const byId = new Map(scene.elements.map((el) => [el.id, el]));
  const labelOf = (el) =>
    el.type === 'text'
      ? el.text
      : (el.boundElements ?? []).filter((b) => b.type === 'text').map((b) => byId.get(b.id)?.text)[0];
  const elements = scene.elements.map((el) => (el.link ? { ...el, link: `${el.link}${MARK}${el.id}` } : el));
  const svg = await exportScene({
    type: 'svg',
    data: { elements, appState: scene.appState ?? {}, files: {} },
    config: { canvasBackgroundColor: false, exportingFrame: frameId ? byId.get(frameId) : null },
  });
  for (const a of svg.querySelectorAll('a')) {
    const href = a.getAttribute('href');
    const at = href.lastIndexOf(MARK);
    const el = byId.get(href.slice(at + MARK.length));
    const label = el && labelOf(el)?.replace(/\s+/g, ' ').trim();
    if (!label) throw new Error(`a link has no text to name it: ${href}`);
    a.setAttribute('href', href.slice(0, at));
    a.setAttribute('aria-label', label);
  }
  for (const style of frameId ? svg.querySelectorAll('style') : []) {
    style.textContent = style.textContent.replace(/@font-face\s*\{[^}]*\}/g, '');
    if (!style.textContent.trim()) style.remove();
  }
  const ids = new Set([...svg.querySelectorAll('[id]')].map((el) => el.id));
  const rename = (id) => (ids.has(id) ? `${prefix}${id}` : id);
  for (const el of [svg, ...svg.querySelectorAll('*')]) {
    for (const { name, value } of [...el.attributes]) {
      if (name === 'id') el.setAttribute(name, rename(value));
      else if (/^(xlink:)?href$/.test(name) && value.startsWith('#')) el.setAttribute(name, `#${rename(value.slice(1))}`);
      else if (value.includes('url(#')) el.setAttribute(name, value.replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${rename(id)})`));
    }
  }
  return svg.outerHTML;
};

let failed = false;
const fail = (message) => {
  console.error(`export-diagrams: ${message}`);
  failed = true;
};
const write = async (file, svg) => {
  const bytes = Buffer.byteLength(svg);
  if (bytes > MAX_BYTES) fail(`${file} is ${bytes} bytes, over ${MAX_BYTES}`);
  await writeFile(new URL(file, OUT), svg);
  console.log(`${file} ${bytes} bytes`);
};

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const source of sources) {
  const name = source.slice(0, -'.excalidraw'.length);
  try {
    const scene = JSON.parse(await readFile(new URL(source, SRC), 'utf8'));
    await write(`${name}.svg`, await page.evaluate(exportSvg, { scene, prefix: `${name}-` }));
    const frames = [];
    for (const frame of scene.elements.filter((el) => el.type === 'frame' && !el.isDeleted)) {
      const m = /^(\d+)\s+(.+)$/.exec(frame.name ?? '');
      if (!m) throw new Error(`frame "${frame.name}" does not start with its number`);
      const stem = `${name}--${m[1].padStart(2, '0')}`;
      const file = `${stem}.svg`;
      await write(file, await page.evaluate(exportSvg, { scene, frameId: frame.id, prefix: `${stem}-` }));
      frames.push({ file, caption: m[2] });
    }
    frames.sort((a, b) => a.file.localeCompare(b.file));
    await writeFile(new URL(`${name}.frames.json`, OUT), `${JSON.stringify(frames, null, 2)}\n`);
  } catch (error) {
    fail(`${source}: ${error.message}`);
  }
}
await browser.close();
server.close();
for (const url of outside) fail(`blocked a request outside the local server: ${url}`);
process.exit(failed ? 1 : 0);
