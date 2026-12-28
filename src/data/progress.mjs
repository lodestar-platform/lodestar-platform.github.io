// What the platform gives, and how far it is: the roadmap reads this list. part is the id of a part in parts.mjs,
// whose logo stands at the item; an item about no single part has none.
export const progress = [
  { what: 'Cloud logins without stored keys', href: '/run/identities-and-keys/', state: 'built', part: 'infra' },
  { what: 'GitHub settings kept as code', href: '/run/github-settings-as-code/', state: 'built', part: 'infra' },
  { what: 'A fullstack template with signed releases', href: '/fullstack_template/', state: 'built', part: 'fullstack-template' },
  { what: 'Checks that every project shares', href: '/build/checks-and-gates/', state: 'built', part: 'pipelines' },
  { what: 'Shared Helm charts', href: '/start-here/roadmap/#shared-helm-charts', state: 'now', part: 'charts' },
  { what: 'A shared cluster platform', href: '/start-here/roadmap/#a-shared-cluster-platform', state: 'next' },
  { what: 'Automatic delivery of apps', href: '/build/how-a-change-ships/', state: 'next', part: 'deploy' },
  { what: 'A generator for new projects', href: '/start-here/roadmap/#a-generator-for-new-projects', state: 'next' },
  { what: 'A production cluster', href: '/start-here/roadmap/#a-production-cluster', state: 'next' },
];
