import { execFile } from 'node:child_process';

// The user's open pull requests and their checks, from GitHub through gh with whichever account is active.
// Read-only, and cached: GitHub is asked at most once a minute however often the deck asks.
const MIN_AGE = 60_000;
const QUERY = `query {
  search(query: "is:pr is:open author:@me archived:false sort:updated-desc", type: ISSUE, first: 20) {
    nodes { ... on PullRequest {
      number title url isDraft reviewDecision
      repository { name nameWithOwner }
      commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 30) { nodes {
        __typename
        ... on CheckRun { name status conclusion }
        ... on StatusContext { context state }
      } } } } } }
    } }
  }
}`;

const PASSED = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);
function checkState(c) {
  if (c.__typename === 'CheckRun') return c.status !== 'COMPLETED' ? 'run' : PASSED.has(c.conclusion) ? 'ok' : 'bad';
  return c.state === 'SUCCESS' ? 'ok' : ['PENDING', 'EXPECTED'].includes(c.state) ? 'run' : 'bad';
}

function toItem(pr) {
  const contexts = pr.commits.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? [];
  return {
    id: `${pr.repository.nameWithOwner}#${pr.number}`,
    number: pr.number,
    title: pr.title,
    url: pr.url,
    repo: pr.repository.name,
    draft: pr.isDraft,
    review: pr.reviewDecision,
    checks: contexts.map((c) => ({ name: c.name ?? c.context, state: checkState(c) })),
  };
}

let cache = { at: 0, items: [], error: null };
let pending = null;

export function pullRequests() {
  return cache;
}

export function refreshPullRequests() {
  if (pending || Date.now() - cache.at < MIN_AGE) return pending ?? Promise.resolve(cache);
  pending = new Promise((resolve) =>
    execFile('gh', ['api', 'graphql', '-f', `query=${QUERY}`], { timeout: 20_000, maxBuffer: 4 * 1024 * 1024 }, (err, out) => {
      if (err) cache = { ...cache, at: Date.now(), error: 'GitHub did not answer (is gh signed in?)' };
      else cache = { at: Date.now(), items: JSON.parse(out).data.search.nodes.filter((n) => n.number).map(toItem), error: null };
      pending = null;
      resolve(cache);
    }),
  );
  return pending;
}
