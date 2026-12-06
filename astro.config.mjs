// The platform documentation site: Astro + Starlight, built to static HTML for GitHub Pages.
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import rehypeMermaid from 'rehype-mermaid';
import starlightLinksValidator from 'starlight-links-validator';

import { rehypeMermaidThemes } from './src/lib/mermaid-themes.mjs';

// Top-level sections of the site. A section with no page yet is left out until its phase adds one.
export const sidebar = [
  { label: 'Start here', items: [{ autogenerate: { directory: 'start-here' } }] },
  { label: 'Architecture', items: [{ autogenerate: { directory: 'architecture' } }] },
  { label: 'Runbooks', items: [{ autogenerate: { directory: 'runbooks' } }] },
  { label: 'Decisions', items: [{ autogenerate: { directory: 'decisions' } }] },
];

// The header mark, copied from the brand icons. Decorative: the site title beside it says the name.
export const logo = { src: './src/assets/brand/lodestar-platform.svg', alt: '' };

// Link previews use the brand's social card.
const socialImage = 'https://lodestar-platform.github.io/brand/lodestar-platform-social.png';
export const head = [
  { tag: 'meta', attrs: { property: 'og:image', content: socialImage } },
  { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Lodestar Platform' } },
  { tag: 'meta', attrs: { name: 'twitter:image', content: socialImage } },
];

export default defineConfig({
  site: 'https://lodestar-platform.github.io',
  base: '/',
  markdown: {
    // Astro 7 defaults to the satteri processor; the mermaid rehype plugins need unified.
    processor: unified({
      // Build-time diagrams: inline SVG, no diagram JavaScript in the pages. A diagram that fails to render fails the build.
      rehypePlugins: [rehypeMermaidThemes, [rehypeMermaid, { strategy: 'inline-svg' }]],
    }),
  },
  integrations: [
    starlight({
      title: 'Lodestar Platform',
      description: 'Documentation for the Lodestar platform: architecture, runbooks and decisions.',
      disable404Route: true,
      logo,
      head,
      customCss: ['./src/styles/custom.css'],
      sidebar,
      // Internal links and their #anchors; a broken one fails the build.
      plugins: [starlightLinksValidator()],
    }),
  ],
});
