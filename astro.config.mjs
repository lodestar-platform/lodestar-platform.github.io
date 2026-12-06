// The platform documentation site: Astro + Starlight, built to static HTML for GitHub Pages.
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import rehypeMermaid from 'rehype-mermaid';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';

import { rehypeMermaidThemes } from './src/lib/mermaid-themes.mjs';

// The three paths of the site, one sidebar each. A group with no page yet is left out until its phase adds one.
export const topics = [
  {
    label: 'Start here',
    link: '/start-here/what-is-lodestar/',
    items: [
      'start-here/what-is-lodestar',
      'start-here/how-it-fits-together',
      'start-here/principles',
      'start-here/roadmap',
    ],
  },
  {
    label: 'Build on Lodestar',
    link: '/build/how-a-change-ships/',
    items: [{ label: 'Overview', items: ['build/how-a-change-ships'] }],
  },
  {
    label: 'Run Lodestar',
    link: '/run/the-organization/',
    items: [
      { label: 'Overview', items: ['run/the-organization', 'run/repositories', 'run/identities-and-keys'] },
      { label: 'Guides', items: ['run/change-a-github-setting'] },
      { label: 'Reference', items: ['run/github-settings-as-code', 'run/decisions'] },
    ],
  },
];

// The old URLs, each sent to its page's new home.
export const redirects = {
  '/architecture/how-a-change-ships/': '/build/how-a-change-ships/',
  '/architecture/repositories/': '/run/repositories/',
  '/architecture/identities-and-keys/': '/run/identities-and-keys/',
  '/architecture/the-organization/': '/run/the-organization/',
  '/architecture/github-settings-as-code/': '/run/github-settings-as-code/',
  '/runbooks/change-a-github-setting/': '/run/change-a-github-setting/',
  '/decisions/': '/run/decisions/',
};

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
  redirects,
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
      // Internal links and their #anchors; a broken one fails the build.
      plugins: [starlightLinksValidator(), starlightSidebarTopics(topics, { exclude: ['/'] })],
    }),
  ],
});
