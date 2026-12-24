// The pages of the built site, from its sitemap.
import { readFileSync } from 'node:fs';

const sitemap = readFileSync(new URL('../../dist/sitemap-0.xml', import.meta.url), 'utf8');
export const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
// the sitemap leaves the 404 page out
export const all = [...pages, '/404.html'];
