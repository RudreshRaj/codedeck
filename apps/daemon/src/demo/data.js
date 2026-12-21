// Made-up data for the demo: a believable working day on a laptop with a few Claude Code sessions. Times are
// relative to now, so the demo always looks current.

const MIN = 60_000;
const HOUR = 60 * MIN;
export const ago = (ms) => Date.now() - ms;
export const later = (ms) => Date.now() + ms;

export const SESSIONS = [
  { id: 'demo-auth', title: 'Fix flaky token refresh test', project: 'orbit-api', where: 'tmux', branch: 'fix/token-refresh', model: 'claude-opus-5-5', status: 'busy', updatedAt: 0, context: 48 },
  { id: 'demo-push', title: 'Ship the billing webhooks', project: 'orbit-api', where: 'tmux', branch: 'feat/webhooks', model: 'claude-opus-5-5', status: 'approval', updatedAt: 1 * MIN, context: 63 },
  { id: 'demo-ui', title: 'Dark mode for the settings screen', project: 'lumen-web', where: 'vscode', branch: 'feat/dark-settings', model: 'claude-sonnet-5-5', status: 'idle', updatedAt: 6 * MIN, context: 31 },
  { id: 'demo-ios', title: 'Offline sync for the notes list', project: 'pocket-ios', where: 'terminal', branch: 'main', model: 'claude-opus-5-5', status: 'busy', updatedAt: 0, context: 72 },
  { id: 'demo-infra', title: 'Move staging to the new cluster', project: 'infra', where: 'tmux', branch: 'staging-v2', model: 'claude-sonnet-5-5', status: 'idle', updatedAt: 24 * MIN, context: 18 },
  { id: 'demo-docs', title: 'Write the API changelog for 2.4', project: 'orbit-api', where: 'background', branch: 'main', model: 'claude-haiku-5-5', status: 'ended', updatedAt: 2 * HOUR, context: 22 },
  { id: 'demo-deck', title: 'Deck page for focus sessions', project: 'codedeck', where: 'tmux', branch: 'main', model: 'claude-opus-5-5', status: 'ended', updatedAt: 26 * HOUR, context: 54 },
];

const t = (minutesAgo) => ago(minutesAgo * MIN);

// The conversation of the session the demo opens first. The tail is played back step by step while it is shown.
export const CONVERSATION = [
  { kind: 'user', time: t(9), text: 'The token refresh test fails about one run in five on CI. Find out why and fix it without slowing the suite down.' },
  { kind: 'assistant', time: t(9), text: "I'll start by finding the test and the refresh code it exercises." },
  { kind: 'tool', time: t(9), name: 'Grep', status: 'done', summary: '"refreshToken" in src/' },
  { kind: 'tool', time: t(8), name: 'Read', status: 'done', summary: 'src/auth/session.ts' },
  { kind: 'tool', time: t(8), name: 'Read', status: 'done', summary: 'test/auth/refresh.test.ts' },
  {
    kind: 'assistant',
    time: t(7),
    text: 'Found it. Two requests that hit a **401 at the same moment** both start a refresh:\n\n1. The first refresh succeeds and stores the new token.\n2. The second one sends the *old* refresh token, which the server has already rotated, so it fails and logs the user out.\n\nThe test only fails when the two requests land in the same tick, which is why it is flaky. The fix is to share one refresh between callers.',
  },
  {
    kind: 'tool',
    time: t(6),
    name: 'Edit',
    status: 'done',
    summary: 'src/auth/session.ts',
    detail: { old: 'const token = await refresh(current);', new: 'refreshing ??= refresh(current).finally(() => (refreshing = null));\nconst token = await refreshing;' },
  },
  { kind: 'tool', time: t(5), name: 'Bash', status: 'done', summary: 'Run the auth tests 50 times', detail: { command: 'for i in $(seq 50); do npm test -- auth/refresh || break; done' } },
];

export const CONVERSATION_LIVE = [
  { kind: 'assistant', text: '50 runs in a row pass now. Next I will add a test that fires two requests at once, so this cannot come back.' },
  { kind: 'tool', name: 'Write', summary: 'test/auth/parallel-refresh.test.ts', detail: { new: "it('shares one refresh between parallel 401s', async () => {\n  const [a, b] = await Promise.all([api.get('/me'), api.get('/projects')]);\n  expect(refreshSpy).toHaveBeenCalledTimes(1);\n});" } },
  { kind: 'tool', name: 'Bash', summary: 'Run the full test suite', detail: { command: 'npm test' } },
  { kind: 'assistant', text: 'All **312 tests pass** and the suite takes the same 41 s as before.\n\n- `session.ts`: one shared refresh promise\n- `parallel-refresh.test.ts`: covers two requests at once\n\nShall I commit this and open a pull request?' },
];

export const OTHER_CONVERSATIONS = {
  'demo-push': [
    { kind: 'user', time: t(14), text: 'Wire up the Stripe webhooks for failed payments and push the branch when the tests pass.' },
    { kind: 'tool', time: t(12), name: 'Edit', status: 'done', summary: 'src/billing/webhooks.ts' },
    { kind: 'tool', time: t(4), name: 'Bash', status: 'done', summary: 'Run the billing tests', detail: { command: 'npm test -- billing' } },
    { kind: 'assistant', time: t(1), text: 'Tests pass. Pushing `feat/webhooks` now.' },
  ],
  'demo-ui': [
    { kind: 'user', time: t(20), text: 'Add a dark mode to the settings screen that follows the system setting.' },
    { kind: 'tool', time: t(15), name: 'Edit', status: 'done', summary: 'src/settings/theme.css' },
    { kind: 'assistant', time: t(6), text: 'Done. The settings screen now follows the system theme and remembers a manual choice. Want me to do the rest of the app next?' },
  ],
  'demo-ios': [
    { kind: 'user', time: t(30), text: 'Notes should still open and save when the phone is offline, and sync when it is back.' },
    { kind: 'tool', time: t(2), name: 'Read', status: 'done', summary: 'Sources/Sync/NotesStore.swift' },
    { kind: 'tool', time: t(0.5), name: 'Edit', status: 'running', summary: 'Sources/Sync/NotesStore.swift' },
  ],
  'demo-infra': [
    { kind: 'user', time: t(40), text: 'Plan the move of staging to the new cluster. Do not change anything yet.' },
    { kind: 'assistant', time: t(24), text: 'Here is the plan in four steps, with a rollback for each. Nothing has been changed.' },
  ],
};

export const PUSH_REQUEST = {
  id: 'demo-request-push',
  sessionId: 'demo-push',
  cwd: '~/code/orbit-api',
  tool: 'Bash',
  summary: 'git push -u origin feat/webhooks',
  detail: { command: 'git push -u origin feat/webhooks' },
  file: null,
  canAlways: true,
  alwaysLabel: 'git push in orbit-api',
  questions: null,
  project: 'orbit-api',
  session: 'Ship the billing webhooks',
  facts: [
    ['Folder', '~/code/orbit-api'],
    ['Branch', 'feat/webhooks · 3 commits ahead'],
    ['Commits', 'Handle failed payment webhooks\nRetry webhook delivery with backoff\nTests for the webhook signatures'],
    ['Effect', 'Creates the branch on the remote. Nothing is merged.'],
  ],
};

export const QUESTION_REQUEST = {
  id: 'demo-request-question',
  sessionId: 'demo-ui',
  cwd: '~/code/lumen-web',
  tool: 'AskUserQuestion',
  summary: 'Which screens next?',
  detail: null,
  file: null,
  canAlways: false,
  alwaysLabel: null,
  project: 'lumen-web',
  session: 'Dark mode for the settings screen',
  facts: [['Folder', '~/code/lumen-web']],
  questions: [
    {
      question: 'Dark mode works on the settings screen. Which part of the app should I do next?',
      header: 'Next',
      multiSelect: false,
      options: [
        { label: 'The whole app', description: 'Every screen follows the system theme' },
        { label: 'Dashboard only', description: 'The screen people see most' },
        { label: 'Stop here', description: 'Ship settings first and see how people like it' },
      ],
    },
  ],
};

export const USAGE = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daily = [38, 52, 44, 61, 27, 70, 58];
  return {
    window: { start: ago(2.5 * HOUR), tokens: 48_200_000, output: 214_000, cacheRead: 46_900_000, replies: 312, resetsAt: later(2.5 * HOUR), ofBusiest: 0.42, perMinute: 320_000 },
    busiestWindow: 115_000_000,
    windowsThisWeek: 19,
    today: { tokens: 182_000_000, output: 1_240_000, cacheRead: 176_000_000, replies: 1180 },
    week: { tokens: 612_000_000, output: 4_310_000, cacheRead: 590_000_000, replies: 4120 },
    days: daily.map((m, i) => ({ date: today.getTime() - (6 - i) * 24 * HOUR, tokens: m * 1_000_000, output: m * 7000, cacheRead: m * 960_000, replies: m * 7 })),
    hours: Array.from({ length: 24 }, (_, hour) => ({ hour, tokens: hour < 8 ? 0 : Math.round((Math.sin((hour - 8) / 2.2) + 1.3) * 9_000_000 * (hour > 22 ? 0.2 : 1)) })),
    models: [
      { name: 'Opus 5.5', tokens: 402_000_000 },
      { name: 'Sonnet 5.5', tokens: 171_000_000 },
      { name: 'Haiku 5.5', tokens: 39_000_000 },
    ],
    projects: [
      { name: 'orbit-api', tokens: 268_000_000 },
      { name: 'lumen-web', tokens: 141_000_000 },
      { name: 'pocket-ios', tokens: 96_000_000 },
      { name: 'infra', tokens: 61_000_000 },
      { name: 'codedeck', tokens: 46_000_000 },
    ],
    updatedAt: Date.now(),
  };
};

export const LIMITS = () => {
  const points = Array.from({ length: 12 }, (_, i) => [ago((11 - i) * 15 * MIN), 34 + Math.round(i * 0.9)]);
  return {
    known: true,
    fiveHour: { used: 41, resetsAt: later(2.5 * HOUR) },
    sevenDay: { used: 44, resetsAt: later(3.2 * 24 * HOUR) },
    forecast: {
      week: { points, perHour: 0.62, basis: 'the last 3 hours', runOutAt: later(90 * HOUR) },
      fiveHour: { points: points.map(([at, v]) => [at, v - 3]), perHour: 9.5, basis: 'the last 3 hours', runOutAt: null },
    },
    spend: null,
    reportedAt: Date.now(),
  };
};

const svg = (body) => `data:image/svg+xml;base64,${Buffer.from(body).toString('base64')}`;

// Cover art drawn here, so the demo shows no real album
export const TRACK = {
  player: 'Spotify',
  instance: 'spotify',
  shuffle: false,
  loop: 'None',
  title: 'Midnight Commit',
  artist: 'Neon Harbor',
  album: 'Night Shift',
  art: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7eb3"/><stop offset=".55" stop-color="#7a5cff"/><stop offset="1" stop-color="#16123a"/></linearGradient><radialGradient id="s" cx=".5" cy=".62" r=".3"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff7eb3" stop-opacity="0"/></radialGradient></defs><rect width="300" height="300" fill="url(#g)"/><circle cx="150" cy="186" r="70" fill="url(#s)"/><g stroke="#ffffff" stroke-opacity=".35">${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${210 + i * 11}" x2="300" y2="${210 + i * 11}"/>`).join('')}</g></svg>`),
  length: 236_000,
};

export const AUDIO = {
  ready: true,
  outputs: [
    { id: 1, name: 'Studio Headphones', form: 'headphone', via: 'Bluetooth', default: true, level: 62, muted: false },
    { id: 2, name: 'Built-in Audio', form: 'speaker', via: 'Speakers', default: false, level: 80, muted: false },
  ],
  apps: [
    { key: 'spotify', name: 'Spotify', icon: null, playing: true, level: 100, muted: false, streams: 1 },
    { key: 'google chrome', name: 'Google Chrome', icon: null, playing: false, level: 85, muted: false, streams: 1 },
  ],
  mic: { id: 9, name: 'Studio Headphones', level: 70, muted: false },
};

export const WEATHER = () => {
  const now = Date.now();
  const hour = new Date(now).getHours();
  const day = hour >= 6 && hour < 18;
  return {
    place: 'Bengaluru',
    current: { temp: 24, feels: 25, humidity: 58, wind: 9, code: 2, day },
    today: { high: 28, low: 18, rain: 10, sunrise: new Date().setHours(6, 31, 0, 0), sunset: new Date().setHours(18, 9, 0, 0) },
    hours: Array.from({ length: 8 }, (_, i) => {
      const at = new Date(now + (i + 1) * HOUR);
      at.setMinutes(0, 0, 0);
      const h = at.getHours();
      return { time: at.getTime(), temp: Math.round(22 + 4 * Math.sin(((h - 9) / 24) * Math.PI * 2)), code: [2, 2, 3, 1, 0, 0, 1, 2][i], rain: [10, 10, 20, 5, 0, 0, 0, 5][i], day: h >= 6 && h < 18 };
    }),
    updatedAt: now,
  };
};

export const NOTIFICATIONS = [
  { app: 'Claude Code', summary: 'Ship the billing webhooks', body: 'Claude needs your permission to use Bash', urgent: true, at: 1 },
  { app: 'Slack', summary: 'Priya in #release', body: 'Staging looks good, shipping 2.4 after lunch', urgent: false, at: 4 },
  { app: 'GitHub', summary: 'orbit-api #412', body: 'Checks passed on Retry token refresh with jitter', urgent: false, at: 11 },
  { app: 'Calendar', summary: 'Design sync in 30 minutes', body: 'Room 4B · Google Meet', urgent: false, at: 26 },
  { app: 'Claude Code', summary: 'Dark mode for the settings screen', body: 'Finished responding', urgent: false, at: 34 },
  { app: 'Mail', summary: 'Your invoice for December', body: 'Thanks for your payment', urgent: false, at: 70 },
];

export const FEEDS = [
  { key: 'deploy', title: 'Deploy · web', value: 'Live', status: 'ok', detail: 'v2.4.0 to production', change: null },
  { key: 'ci', title: 'CI · orbit-api', value: 'Running', status: 'warn', detail: 'lint and tests on feat/webhooks', change: null },
  { key: 'uptime', title: 'Uptime', value: '99.98%', status: 'ok', detail: 'last 30 days', change: '+0.02' },
  { key: 'signups', title: 'Sign-ups today', value: '1,284', status: null, detail: 'from the product database', change: '+12%' },
];

// since and touched are how long ago
export const SERVERS = [
  { key: 'demo-web', kind: 'found', name: 'lumen-web', command: 'vite --port 5173', cwd: '~/code/lumen-web', port: 5173, state: 'running', since: 52 * MIN },
  { key: 'demo-api', kind: 'found', name: 'orbit-api', command: 'node --watch src/server.js', cwd: '~/code/orbit-api', port: 4000, state: 'running', since: 2 * HOUR },
  { key: 'demo-worker', kind: 'found', name: 'billing-worker', command: 'node src/worker.js', cwd: '~/code/orbit-api', port: null, state: 'running', since: 2 * HOUR },
];

export const LOG = {
  'demo-api': [
    'GET /api/projects 200 · 22 ms',
    'POST /api/auth/refresh 200 · 61 ms',
    'GET /api/me 200 · 9 ms',
    'POST /api/billing/webhook 200 · 14 ms',
    'GET /api/projects/41/tasks 200 · 31 ms',
  ],
  'demo-web': ['vite v7.1.4 dev server running at http://localhost:5173', 'hmr update /src/settings/Theme.tsx', 'hmr update /src/settings/theme.css'],
  'demo-worker': ['worker ready, 2 queues', 'invoice.payment_failed handled in 120 ms', 'retry scheduled for evt_2041 in 30 s'],
};

export const GIT = [
  { path: '~/code/orbit-api', name: 'orbit-api', branch: 'feat/webhooks', ahead: 3, behind: 0, upstream: false, added: 1, modified: 4, deleted: 0, touched: 3 * MIN },
  { path: '~/code/lumen-web', name: 'lumen-web', branch: 'feat/dark-settings', ahead: 1, behind: 2, upstream: true, added: 0, modified: 2, deleted: 0, touched: 8 * MIN },
  { path: '~/code/pocket-ios', name: 'pocket-ios', branch: 'main', ahead: 0, behind: 0, upstream: true, added: 0, modified: 1, deleted: 0, touched: HOUR },
  { path: '~/code/codedeck', name: 'codedeck', branch: 'main', ahead: 0, behind: 0, upstream: true, added: 0, modified: 0, deleted: 0, touched: 26 * HOUR },
];

export const PRS = [
  { id: 'acme/orbit-api#412', number: 412, title: 'Retry token refresh with jitter', url: 'https://github.com', repo: 'orbit-api', draft: false, review: 'APPROVED', checks: [{ name: 'test', state: 'ok' }, { name: 'lint', state: 'ok' }] },
  { id: 'acme/orbit-api#415', number: 415, title: 'Stripe webhooks for failed payments', url: 'https://github.com', repo: 'orbit-api', draft: false, review: 'CHANGES_REQUESTED', checks: [{ name: 'test', state: 'ok' }, { name: 'lint', state: 'bad' }] },
  { id: 'acme/lumen-web#88', number: 88, title: 'Dark mode for settings', url: 'https://github.com', repo: 'lumen-web', draft: true, review: null, checks: [{ name: 'build', state: 'run' }] },
];

export const PROJECTS = [
  { path: '~/code/orbit-api', name: 'orbit-api', scripts: ['dev', 'test', 'lint', 'migrate'] },
  { path: '~/code/lumen-web', name: 'lumen-web', scripts: ['dev', 'build', 'test', 'storybook'] },
  { path: '~/code/codedeck', name: 'codedeck', scripts: ['start', 'build', 'pair'] },
];

export const PROCESSES = [
  { name: 'chrome', cpu: 14.2, mem: 2_400_000_000, detail: 'Google Chrome · 31 tabs', mine: true },
  { name: 'code', cpu: 6.1, mem: 1_350_000_000, detail: 'VS Code · lumen-web', mine: true },
  { name: 'claude', cpu: 3.4, mem: 410_000_000, detail: 'Claude Code · orbit-api', mine: true },
  { name: 'node', cpu: 2.8, mem: 260_000_000, detail: 'vite · lumen-web', mine: true },
  { name: 'node', cpu: 1.2, mem: 180_000_000, detail: 'server.js · orbit-api', mine: true },
  { name: 'spotify', cpu: 1.1, mem: 320_000_000, detail: 'Spotify', mine: true },
  { name: 'kitty', cpu: 0.6, mem: 140_000_000, detail: 'kitty · 4 windows', mine: true },
  { name: 'postgres', cpu: 0.4, mem: 120_000_000, detail: 'PostgreSQL 17', mine: false },
];

export const WINDOWS = [
  { title: 'session.ts · orbit-api · VS Code', app: 'VS Code', image: 'com.microsoft.VSCode', workspace: '2', focused: true },
  { title: 'Pull request #412 · Google Chrome', app: 'Chrome', image: 'google-chrome', workspace: '1', focused: false },
  { title: 'claude · orbit-api', app: 'Kitty', image: 'kitty', workspace: '3', focused: false },
  { title: 'Spotify', app: 'Spotify', image: null, workspace: '5', focused: false },
];

export const LAUNCH_APPS = ['google-chrome', 'com.microsoft.VSCode', 'kitty', 'org.gnome.Nautilus', 'firefox_firefox', 'discord', 'com.obsproject.Studio', 'dbeaver-ce', 'org.gnome.Calculator', 'org.gnome.Settings', 'vlc', 'mongodb-compass'];

// Hours from now, rounded to the quarter hour, so there is always a next event today
export const PLANNER_EVENTS = [
  { title: 'Stand-up', in: -7, minutes: 15, where: 'https://meet.google.com/demo-standup' },
  { title: 'Design sync', in: 0.6, minutes: 30, where: 'https://meet.google.com/demo-design' },
  { title: 'Release 2.4 to production', in: 2.5, minutes: 30, where: null },
  { title: 'Review webhook PR with Priya', in: 24 + 1, minutes: 45, where: 'https://meet.google.com/demo-review' },
  { title: 'Gym', in: 24 + 3, minutes: 60, where: 'Cult, Indiranagar' },
  { title: 'Sprint planning', in: 72, minutes: 60, where: 'https://meet.google.com/demo-sprint' },
];

export const PLANNER_TODOS = [
  { text: 'Review the webhook PR', due: 0 },
  { text: 'Answer Priya about the 2.4 release notes', due: 0 },
  { text: 'Renew the staging certificate', due: 2 },
  { text: 'Write the offline sync design doc', due: 4 },
  { text: 'Book flights for the offsite', due: null },
  { text: 'Update the README screenshots', due: null, done: true },
];

export const FOCUS = {
  goal: 'Token refresh fix',
  minutes: 50,
  startedMinutesAgo: 18,
  tasks: [
    { text: 'Reproduce the flaky test', done: true },
    { text: 'Share one refresh between callers', done: true },
    { text: 'Add a parallel 401 test', done: false },
    { text: 'Open the PR', done: false },
  ],
  note: 'Ship it before the design sync',
};
