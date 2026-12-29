// The parts of the platform, one list: the map, the start page, Repositories, the page titles, the menu badge and each
// part's label all read it. state is 'built' (finished: no label anywhere), 'now' (being built) or 'planned'.
// name is written the same everywhere; does is the few words under the name on the map; words is one sentence.
// home is where the logo leads: the part's own site, or its section on Repositories.
const github = (name) => `https://github.com/lodestar-platform/${name}`;
const part = (id, name, state, does, words, { home = `/run/repositories/#${id}`, repo } = {}) => ({ id, name, state, does, words, home, repo, logo: `/brand/${id}.svg` });

// The order is the map's, clockwise from the top.
export const parts = [
  part('fullstack-template', 'Fullstack template', 'built', 'it starts here', 'A service to start from: backend, frontend, chart and checks.', { home: '/fullstack_template/', repo: github('fullstack_template') }),
  part('pipelines', 'Pipelines', 'built', 'checks every change', 'The checks and releases every project shares.', { repo: github('pipelines') }),
  part('charts', 'Charts', 'built', 'packages it', 'Packages a service for the cluster.', { repo: github('charts') }),
  part('deploy', 'Deploy', 'planned', 'says where it runs', 'Says what runs where, and brings it there.'),
  part('infra', 'Infra', 'built', 'gives it cloud logins', 'Cloud logins and GitHub settings, kept as code.', { repo: github('infra') }),
];

// the word on a label and in the menu; a built part has none
export const badge = (id) => {
  const text = { now: 'Being built', planned: 'Planned' }[parts.find((p) => p.id === id).state];
  return text && { text, variant: 'default' };
};
