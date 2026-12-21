import { randomBytes } from 'node:crypto';
import { store } from '../store.js';
import { run } from '../desktop/hypr.js';
import { findProjects, scriptCommand } from '../desktop/dev-projects.js';
import { fetchRepo, repoStatus } from '../desktop/dev-git.js';
import { pullRequests, refreshPullRequests } from '../desktop/dev-prs.js';
import { ancestors, listeningServers, processInfo } from '../desktop/dev-ports.js';
import { allPanes, interrupt, killWindow, paneLines, restartWindow, serverWindows, startWindow } from '../desktop/dev-tmux.js';
import { signalProcess } from '../desktop/sys-procs.js';

// Saved servers that stopped with an error, for the deck's "server down" rule. Only tmux is asked, so this
// is cheap enough to watch all the time.
function openCrashed(out) {
  const check = async () => {
    const windows = await serverWindows();
    const crashed = saved
      .get()
      .servers.map((s) => ({ s, w: windows.get(s.id) }))
      .filter(({ w }) => w?.dead && w.status !== 0)
      .map(({ s, w }) => ({ key: s.id, name: s.name, code: w.status, since: w.deadAt }));
    out.set({ crashed });
  };
  check();
  const timer = setInterval(check, 5000);
  return { close: () => clearInterval(timer) };
}

// The Dev page: dev servers (saved ones run in tmux, others found by their listening port), git status of the
// projects, and the user's open pull requests. `dev:log:<key>` tails one server's output while the deck shows it.
// Saved servers live in dev.json: { servers: [{ id, name, cwd, command, port }] }.
const SERVERS_EVERY = 3000;
const GIT_EVERY = 2 * 60_000;
const PRS_EVERY = 3 * 60_000;
const LOG_EVERY = 1500;
const LOG_LINES = 40;

const saved = store('dev', { servers: [] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Saved servers with their tmux state, plus the servers found running outside CodeDeck
async function listServers() {
  const windows = await serverWindows();
  const found = listeningServers();
  const paneOf = new Map(); // pid of a found server -> the saved server it runs under
  for (const s of found) {
    const chain = ancestors(s.pid);
    for (const [id, w] of windows) if (!w.dead && (w.pid === s.pid || chain.includes(w.pid))) paneOf.set(s.pid, id);
  }

  const items = saved.get().servers.map((s) => {
    const w = windows.get(s.id);
    const listening = found.find((f) => paneOf.get(f.pid) === s.id);
    const base = { key: s.id, kind: 'saved', name: s.name, command: s.command, cwd: s.cwd, port: s.port ?? listening?.port ?? null };
    if (!w) return { ...base, state: 'stopped', since: null };
    if (w.dead) return { ...base, state: w.status === 0 ? 'exited' : 'crashed', code: w.status, since: w.deadAt };
    return { ...base, state: 'running', since: processInfo(w.pid)?.startedAt ?? null, listening: Boolean(listening) };
  });
  for (const f of found.filter((f) => !paneOf.has(f.pid))) {
    items.push({ key: `pid-${f.pid}`, kind: 'found', name: f.name, command: f.command, cwd: f.cwd, port: f.port, state: 'running', since: f.startedAt, pid: f.pid, start: f.start });
  }
  // Running servers first; sort is stable, so saved ones stay ahead of found ones
  return items.sort((a, b) => (b.state === 'running') - (a.state === 'running'));
}

async function gitStatus() {
  const repos = findProjects({ fresh: true }).filter((p) => p.repo);
  const results = await Promise.all(repos.map((p) => repoStatus(p.path).catch(() => null)));
  return results.filter(Boolean).sort((a, b) => b.touched - a.touched);
}

const projectList = () => findProjects().filter((p) => p.scripts.length).map(({ path, name, scripts }) => ({ path, name, scripts }));

function validPort(port) {
  if (port == null || port === '') return null;
  const n = Number(port);
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error('A port is a whole number from 1 to 65535');
  return n;
}

function savedServer(id) {
  const s = saved.get().servers.find((x) => x.id === id);
  if (!s) throw new Error('That server is no longer saved');
  return s;
}

async function stopSaved(id) {
  const w = (await serverWindows()).get(id);
  if (!w) return;
  if (!w.dead) {
    await interrupt(w.pane).catch(() => {});
    for (let i = 0; i < 10 && !(await serverWindows()).get(id)?.dead; i++) await sleep(400);
  }
  await killWindow(w.window);
}

function openDev(out) {
  const state = { ready: false, servers: [], projects: [], git: { at: null, repos: [], busy: false }, prs: { ...pullRequests(), busy: false } };
  const publish = () => out.set({ ...state, ready: true });
  let closed = false;

  const refreshServers = async () => {
    state.servers = await listServers();
    if (!closed) publish();
  };
  const refreshGit = async () => {
    state.git = { ...state.git, busy: true };
    publish();
    state.git = { at: Date.now(), repos: await gitStatus(), busy: false };
    state.projects = projectList();
    if (!closed) publish();
  };
  const refreshPrs = async () => {
    state.prs = { ...state.prs, busy: true };
    publish();
    state.prs = { ...(await refreshPullRequests()), busy: false };
    if (!closed) publish();
  };

  refreshServers();
  refreshGit();
  refreshPrs();
  const timers = [setInterval(refreshServers, SERVERS_EVERY), setInterval(refreshGit, GIT_EVERY), setInterval(refreshPrs, PRS_EVERY)];
  const offStore = saved.on(refreshServers);

  const actions = {
    async add(msg) {
      const project = projectList().find((p) => p.path === msg.path);
      if (!project || !project.scripts.includes(msg.script)) throw new Error('Pick a project and one of its scripts');
      const port = validPort(msg.port);
      const id = `${project.name.replace(/[^\w-]+/g, '-')}-${randomBytes(2).toString('hex')}`;
      const name = saved.get().servers.some((s) => s.name === project.name) ? `${project.name} ${msg.script}` : project.name;
      saved.update((v) => ({ ...v, servers: [...v.servers, { id, name, cwd: project.path, command: scriptCommand(project.path, msg.script), port }] }));
      const s = savedServer(id);
      await startWindow(s.id, s.cwd, s.command);
    },
    async start(msg) {
      const s = savedServer(msg.id);
      const w = (await serverWindows()).get(s.id);
      if (w && !w.dead) return;
      if (w) await killWindow(w.window);
      await startWindow(s.id, s.cwd, s.command);
    },
    async restart(msg) {
      const s = savedServer(msg.id);
      const w = (await serverWindows()).get(s.id);
      if (w) await restartWindow(w.window);
      else await startWindow(s.id, s.cwd, s.command);
    },
    stop: (msg) => stopSaved(savedServer(msg.id).id),
    async remove(msg) {
      await stopSaved(savedServer(msg.id).id);
      saved.update((v) => ({ ...v, servers: v.servers.filter((s) => s.id !== msg.id) }));
    },
    // A server CodeDeck did not start: asked to stop with SIGTERM, the same checks as ending a process
    end(msg) {
      const s = state.servers.find((x) => x.key === msg.key && x.kind === 'found');
      if (!s) throw new Error('That server is no longer running');
      signalProcess(s.pid, s.start, 'SIGTERM');
    },
    open(msg) {
      const s = state.servers.find((x) => x.key === msg.key);
      if (!s?.port) throw new Error('That server has no port to open');
      return run(`xdg-open http://localhost:${s.port}`);
    },
    git: () => refreshGit(),
    async fetch(msg) {
      const repo = state.git.repos.find((r) => r.path === msg.path);
      if (!repo) throw new Error('Unknown repository');
      await fetchRepo(repo.path);
      Object.assign(repo, await repoStatus(repo.path));
      publish();
    },
    prs: () => refreshPrs(),
    openPr(msg) {
      const pr = state.prs.items.find((p) => p.id === msg.id);
      if (!pr) throw new Error('Unknown pull request');
      return run(`xdg-open ${JSON.stringify(pr.url)}`);
    },
  };

  return {
    async action(msg) {
      const fn = Object.hasOwn(actions, msg.action) && actions[msg.action];
      if (!fn) throw new Error(`Unknown action ${msg.action}`);
      await fn(msg);
      await refreshServers();
    },
    close() {
      closed = true;
      timers.forEach(clearInterval);
      offStore();
    },
  };
}

// The pane a server's output is in: its own window, or a tmux pane a found server happens to run in
async function paneFor(key) {
  if (!key.startsWith('pid-')) return (await serverWindows()).get(key)?.pane ?? null;
  const pid = Number(key.slice(4));
  const chain = [pid, ...ancestors(pid)];
  return (await allPanes()).find((p) => chain.includes(p.pid))?.pane ?? null;
}

function openLog(key, out) {
  let timer;
  let closed = false;
  const tick = async () => {
    const pane = await paneFor(key);
    const lines = pane ? await paneLines(pane, LOG_LINES).catch(() => []) : [];
    if (closed) return;
    out.set({ key, lines, available: Boolean(pane) });
    timer = setTimeout(tick, LOG_EVERY);
  };
  tick();
  return {
    close() {
      closed = true;
      clearTimeout(timer);
    },
  };
}

export default {
  match: (topic) => topic === 'dev' || topic === 'dev:crashed' || topic.startsWith('dev:log:'),
  open: (topic, out) => (topic === 'dev' ? openDev(out) : topic === 'dev:crashed' ? openCrashed(out) : openLog(topic.slice(8), out)),
};
