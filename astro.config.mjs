// The platform documentation site: Astro + Starlight, built to static HTML for GitHub Pages.
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';
import { badge, parts } from './src/data/parts.mjs';
import look from './src/look/index.mjs';

// The one menu of the site. A group with no page yet is left out until one exists.
export const sidebar = [
  {
    label: 'Start here',
    items: [
      { label: 'What is Lodestar', slug: 'start-here/what-is-lodestar' },
      { label: 'How it fits together', slug: 'start-here/how-it-fits-together' },
      { label: 'Roadmap', slug: 'start-here/roadmap' },
      { label: 'Principles', slug: 'start-here/principles' },
      { label: 'Contribute', slug: 'start-here/contribute' },
    ],
  },
  {
    label: 'Build on Lodestar',
    items: [
      { label: 'What you get', slug: 'build/what-you-get' },
      { label: 'Start a project', slug: 'build/start-a-project' },
      { label: 'Ship a change', slug: 'build/ship-a-change' },
      { label: 'Checks and gates', slug: 'build/checks-and-gates' },
      { label: 'Keyless signing', slug: 'build/keyless-signing' },
      { label: 'Delivery by GitOps', slug: 'build/how-a-change-ships', badge: badge('deploy') },
    ],
  },
  {
    label: 'Components',
    items: [
      { label: 'Fullstack template', slug: 'components/fullstack-template' },
      { label: 'Pipelines', slug: 'components/pipelines' },
      { label: 'Charts', slug: 'components/charts' },
      { label: 'Infrastructure', slug: 'components/infra' },
      { label: 'Deploy', slug: 'components/deploy', badge: badge('deploy') },
    ],
  },
  {
    label: 'Runbooks',
    items: [
      { label: 'Apply infrastructure', slug: 'run/apply-infrastructure' },
      { label: 'Change a GitHub setting', slug: 'run/change-a-github-setting' },
      { label: 'Handle drift', slug: 'run/handle-drift' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { label: 'Repositories', slug: 'run/repositories' },
      { label: 'Identities and keys', slug: 'run/identities-and-keys' },
      { label: 'GitHub organization', slug: 'run/the-organization' },
      { label: 'GitHub settings as code', slug: 'run/github-settings-as-code' },
      { label: 'Decisions', slug: 'run/decisions' },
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

export default defineConfig({
  site: 'https://lodestar-platform.github.io',
  base: '/',
  redirects,
  integrations: [
    starlight({
      editLink: { baseUrl: 'https://github.com/lodestar-platform/lodestar-platform.github.io/edit/main/' },
      title: 'Lodestar Platform',
      description: 'Documentation for the Lodestar platform: architecture, runbooks and decisions.',
      disable404Route: true,
      logo,
      sidebar,
      // The template's search index is not merged: Pagefind 1.6 stops the whole search when the other index answers 404
      // (tests/e2e/search.spec.mjs).
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/lodestar-platform' }],
      customCss: ['./src/styles/custom.css'],
      // Internal links and their #anchors; a broken one fails the build.
      plugins: [
        starlightLinksValidator(),
        // The shared look (src/look/), with the link preview card of each page.
        look({
          name: 'Lodestar',
          home: '/',
          parts,
          sites: [
            { label: 'Platform', href: '/', current: true },
            { label: 'Fullstack template', href: '/fullstack_template/', current: false },
          ],
          links: [
            { label: 'Platform', href: '/' },
            { label: 'Fullstack template', href: '/fullstack_template/' },
            { label: 'GitHub', href: 'https://github.com/lodestar-platform' },
            { label: 'Report a problem', href: 'https://github.com/lodestar-platform/lodestar-platform.github.io/issues' },
            { label: 'Licence: Apache-2.0', href: 'https://github.com/lodestar-platform/lodestar-platform.github.io/blob/main/LICENSE' },
          ],
        }),
      ],
    }),
  ],
});
