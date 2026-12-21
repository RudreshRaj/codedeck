import os from 'node:os';
import { config } from '../config.js';
import { iconData, findApp } from '../desktop/apps.js';
import { GLYPHS, MAX_FOLDER_KEYS, MAX_KEYS, TONES, newId, starter } from '../desktop/launch-keys.js';
import { MODIFIER_KEYS, NAMED_KEYS } from '../desktop/launch-combo.js';
import { CONTROLS } from '../desktop/launch-controls.js';
import { pagesView } from '../desktop/launch-view.js';
import settings from '../providers/settings.js';
import planner from '../providers/planner.js';
import focus from '../providers/focus.js';
import feeds from '../providers/feeds.js';
import remote from '../providers/remote.js';
import * as D from './data.js';

// The demo's providers. Settings, planner, focus and feeds are the real ones, on the demo's own folder, so the
// deck can change them. Everything read from the laptop itself (sessions, music, system...) is made up here and
// moves a little, and nothing the deck asks for touches this laptop.

const MIN = 60_000;
const fixed = (topic, value) => ({
  match: (t) => t === topic,
  open(t, out) {
    out.set(typeof value === 'function' ? value() : value);
    return { action() {}, close() {} };
  },
});

// Values that change on a timer while a deck shows them
const ticking = (topic, ms, make) => ({
  match: (t) => t === topic,
  open(t, out) {
    let n = 0;
    out.set(make(n));
    const timer = setInterval(() => out.set(make(++n)), ms);
    return { action() {}, close: () => clearInterval(timer) };
  },
});

// ---------- sessions and approvals: one shared state, so a request answered on one page is gone on every page ----------

const listeners = new Set();
const state = { requests: [], played: 0, startedAt: Date.now() };
const changed = () => listeners.forEach((fn) => fn());

const firstName = () => {
  const name = os.userInfo().username.split(/[-_.]/)[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
};

function sessionList() {
  return D.SESSIONS.map((s) => {
    const waiting = state.requests.find((r) => r.sessionId === s.id);
    const status = waiting ? 'approval' : s.id === 'demo-push' ? 'busy' : s.id === 'demo-auth' && state.played >= D.CONVERSATION_LIVE.length ? 'idle' : s.status;
    return {
      id: s.id,
      title: s.title,
      project: s.project,
      cwd: `~/code/${s.project}`,
      updatedAt: status === 'busy' ? Date.now() : D.ago(s.updatedAt),
      live: s.status !== 'ended',
      status,
      where: s.where,
      tmux: s.where === 'tmux' ? `${s.project}:@1.%1` : null,
      branch: s.branch,
      model: s.model,
    };
  });
}

function conversation(id) {
  if (id !== 'demo-auth') return (D.OTHER_CONVERSATIONS[id] ?? []).map((item, i) => ({ id: `${id}-${i}`, ...item }));
  const base = D.CONVERSATION.map((item, i) => ({ id: `auth-${i}`, ...item }));
  const live = D.CONVERSATION_LIVE.slice(0, state.played).map((item, i) => ({
    id: `auth-live-${i}`,
    time: Date.now(),
    ...item,
    ...(item.kind === 'tool' ? { status: 'done' } : {}),
  }));
  const next = D.CONVERSATION_LIVE[state.played];
  if (next?.kind === 'tool') live.push({ id: `auth-live-${state.played}`, time: Date.now(), ...next, status: 'running' });
  return [...base, ...live];
}

// The busy session moves on one step every few seconds while the demo runs
setInterval(() => {
  if (state.played < D.CONVERSATION_LIVE.length) {
    state.played++;
    changed();
  }
}, 6000).unref();

// Asks for an approval (or a question) as a real session would; the video script calls this at its chosen moment
export function demoEvent(name) {
  const request = { push: D.PUSH_REQUEST, question: D.QUESTION_REQUEST }[name];
  if (request && !state.requests.some((r) => r.id === request.id)) {
    state.requests.push({ ...request, createdAt: Date.now() });
    changed();
    return true;
  }
  if (name === 'crash') return crash();
  if (name === 'replay') {
    state.played = 0;
    changed();
    return true;
  }
  return false;
}

const live = (open) => ({
  open(topic, out) {
    const send = () => out.set(open(topic));
    send();
    listeners.add(send);
    return { close: () => listeners.delete(send) };
  },
});

const sessions = {
  match: (t) => t === 'sessions',
  ...live(() => ({ sessions: sessionList() })),
};

const approvals = {
  match: (t) => t === 'approvals',
  open(topic, out) {
    const send = () => out.set({ requests: state.requests });
    send();
    listeners.add(send);
    return {
      action(msg) {
        if (msg.action !== 'answer') return;
        state.requests = state.requests.filter((r) => r.id !== msg.id);
        changed();
      },
      close: () => listeners.delete(send),
    };
  },
};

const session = {
  match: (t) => t.startsWith('session:'),
  open(topic, out) {
    const id = topic.slice('session:'.length);
    const meta = D.SESSIONS.find((s) => s.id === id);
    const send = () =>
      out.set({
        id,
        items: conversation(id),
        canType: meta?.where !== 'vscode' && meta?.status !== 'ended',
        typeReason: meta?.where === 'vscode' ? 'Only sessions in tmux or kitty can receive input' : null,
        approvals: state.requests.filter((r) => r.sessionId === id),
        context: meta?.context ?? null,
        modelName: meta ? meta.model.replace(/claude-(\w)(\w+)-(\d+)-(\d+)/, (m, a, b, x, y) => `${a.toUpperCase()}${b} ${x}.${y}`) : null,
      });
    send();
    listeners.add(send);
    return {
      action(msg) {
        if (msg.action === 'answer') {
          state.requests = state.requests.filter((r) => r.id !== msg.approvalId);
          changed();
        }
      },
      close: () => listeners.delete(send),
    };
  },
};

// ---------- the rest of the laptop ----------

const info = fixed('info', () => ({ name: config.name, host: 'laptop', user: firstName(), bootedAt: D.ago(5 * 3600_000), version: config.version, platform: 'linux' }));

const theme = fixed('theme', {
  colors: {
    crust: '#11111b', mantle: '#181825', base: '#1e1e2e', surface0: '#313244', surface1: '#45475a', surface2: '#585b70',
    overlay0: '#6c7086', overlay1: '#7f849c', subtext0: '#a6adc8', subtext1: '#bac2de', text: '#cdd6f4',
    accent: '#f5c2e7', 'accent-soft': '#f2cdcd', 'accent-2': '#cba6f7',
  },
  source: 'demo',
});

const wave = (n, base, spread, phase = 0) => Math.max(1, Math.round(base + spread * Math.sin(n / 3 + phase) + (Math.random() - 0.5) * spread));
const history = (n, base, spread, phase) => Array.from({ length: 30 }, (_, i) => wave(n + i - 30, base, spread, phase));

const system = {
  match: (t) => t === 'system' || t === 'system:ping',
  open(topic, out) {
    let n = 0;
    const make = () =>
      topic === 'system:ping'
        ? { host: '1.1.1.1', ms: wave(n, 24, 5), history: history(n, 24, 5, 2) }
        : {
            battery: { level: 82, charging: true },
            cpu: wave(n, 23, 9),
            memory: { used: 9.4 + Math.sin(n / 5) * 0.3, total: 16, cache: 3.1, swapUsed: 0.4, swapTotal: 8 },
            temp: wave(n, 58, 4),
            volume: { level: 62, muted: false },
            cores: Array.from({ length: 16 }, (_, i) => wave(n, 20, 15, i)),
            ghz: 3.4,
            threads: 16,
            load: [1.8, 1.6, 1.4],
            uptime: 5 * 3600 + n * 2,
            net: { down: 1.2 + Math.random() * 2, up: 0.2 + Math.random() * 0.4 },
            gpu: { name: 'Intel UHD Graphics', busy: wave(n, 18, 8), clock: 900, maxClock: 1500 },
            disks: [
              { mount: '/', kind: 'NVMe', used: 412, total: 1000 },
              { mount: '/data', kind: 'SSD', used: 188, total: 500 },
            ],
            io: { read: Math.random() * 3, write: Math.random() * 1.5 },
            history: { cpu: history(n, 23, 9), down: history(n, 2, 1.5, 1).map((v) => v / 2), up: history(n, 1, 0.5, 3).map((v) => v / 4), gpu: history(n, 18, 8, 2) },
          };
    out.set(make());
    const timer = setInterval(() => (n++, out.set(make())), 2000);
    return { action() {}, close: () => clearInterval(timer) };
  },
};

const processes = fixed('processes', {
  ready: true,
  items: D.PROCESSES.map((p, i) => ({ pid: 4100 + i * 37, start: i, id: 4100 + i * 37, user: p.mine ? 'me' : 'postgres', ending: false, ...p })),
});

// The track plays on: its position follows the clock, and pause/play are honoured
const media = {
  match: (t) => t === 'media',
  open(topic, out) {
    let playing = true;
    let position = 71_000;
    let at = Date.now();
    const send = () => out.set({ playing, track: { ...D.TRACK, position, at } });
    send();
    return {
      action(msg) {
        if (playing) position += Date.now() - at;
        at = Date.now();
        if (msg.action === 'toggle' || msg.action === 'play-pause') playing = !playing;
        if (msg.action === 'seek' && Number.isFinite(msg.position)) position = msg.position;
        if (msg.action === 'next' || msg.action === 'previous') position = 0;
        send();
      },
      close() {},
    };
  },
};

const launcherDoc = (() => {
  const apps = D.LAUNCH_APPS.filter(findApp).map((app) => ({ id: newId(), type: 'app', app }));
  const controls = ['screenshot', 'lock', 'mute', 'mic', 'dnd', 'night', 'play-pause', 'volume-up', 'volume-down', 'notifications'].map((control) => ({ id: newId(), type: 'control', control }));
  const links = [
    { id: newId(), type: 'url', url: 'https://github.com', label: 'GitHub' },
    { id: newId(), type: 'url', url: 'https://claude.ai', label: 'Claude' },
    { id: newId(), type: 'port', port: 5173, label: 'lumen-web' },
  ];
  const macros = starter().pages.at(-1);
  return {
    version: 2,
    pages: [
      { id: newId(), title: 'Apps', icon: 'keys', keys: [...apps, ...links] },
      { id: newId(), title: 'Controls', icon: 'laptop', keys: controls },
      macros,
    ],
  };
})();

const launcher = {
  match: (t) => t === 'launcher' || t === 'launcher:apps',
  open(topic, out) {
    if (topic === 'launcher:apps') {
      out.set({ apps: D.LAUNCH_APPS.map(findApp).filter(Boolean).map((a) => ({ id: a.id, name: a.name, image: iconData(a.icon) })) });
      return { close() {} };
    }
    const liveState = { windows: [], active: null, ports: new Set([5173, 4000]), controls: { mute: false, mic: false, dnd: false, night: false }, output: 'Studio Headphones' };
    const { pages, images } = pagesView(launcherDoc, liveState);
    out.set({
      file: '~/.config/codedeck/launcher.json',
      pages,
      images,
      controls: liveState.controls,
      output: liveState.output,
      editor: {
        glyphs: GLYPHS,
        tones: TONES,
        maxKeys: MAX_KEYS,
        maxFolderKeys: MAX_FOLDER_KEYS,
        modifiers: MODIFIER_KEYS,
        namedKeys: NAMED_KEYS,
        controls: Object.entries(CONTROLS).map(([id, c]) => ({ id, label: c.label, glyph: c.glyph, settable: Boolean(c.set) })),
      },
    });
    return { action() {}, close() {} };
  },
};

const windows = fixed('windows', () => {
  const images = {};
  const list = D.WINDOWS.map((w, i) => {
    if (w.image && !images[w.image]) images[w.image] = iconData(findApp(w.image)?.icon);
    return { address: `0xdemo${i}`, ...w };
  });
  return { ready: true, windows: list, images };
});

const crashListeners = new Set();
let crashedAt = null;
function crash() {
  crashedAt = Date.now();
  crashListeners.forEach((fn) => fn());
  return true;
}

const servers = () =>
  D.SERVERS.map((s, i) =>
    s.key === 'demo-worker' && crashedAt
      ? { ...s, state: 'crashed', code: 1, since: crashedAt, pid: 5000 + i, start: i }
      : { ...s, since: D.ago(s.since), pid: 5000 + i, start: i },
  );

const dev = {
  match: (t) => t === 'dev' || t === 'dev:crashed' || t.startsWith('dev:log:'),
  open(topic, out) {
    if (topic.startsWith('dev:log:')) {
      const key = topic.slice('dev:log:'.length);
      let lines = [...(D.LOG[key] ?? [])];
      out.set({ key, lines, available: true });
      const timer = setInterval(() => {
        const pool = D.LOG[key] ?? [];
        if (!pool.length) return;
        lines = [...lines, pool[Math.floor(Math.random() * pool.length)]].slice(-40);
        out.set({ key, lines, available: true });
      }, 2500);
      return { action() {}, close: () => clearInterval(timer) };
    }
    const send = () => {
      if (topic === 'dev:crashed') {
        return out.set({ crashed: crashedAt ? [{ key: 'demo-worker', name: 'billing-worker', code: 1, since: crashedAt }] : [] });
      }
      out.set({
        ready: true,
        servers: servers(),
        projects: D.PROJECTS,
        git: { at: Date.now(), repos: D.GIT.map((g) => ({ ...g, touched: D.ago(g.touched) })), busy: false },
        prs: { at: Date.now(), items: D.PRS, error: null, busy: false },
      });
    };
    send();
    crashListeners.add(send);
    return {
      action(msg) {
        if (msg.action === 'restart' || msg.action === 'start') {
          crashedAt = null;
          crashListeners.forEach((fn) => fn());
        }
      },
      close: () => crashListeners.delete(send),
    };
  },
};

const notifications = fixed('notifications', () => ({
  ready: true,
  items: D.NOTIFICATIONS.map((n, i) => ({ id: `demo-note-${i}`, icon: null, read: i > 2, ...n, at: D.ago(n.at * MIN) })),
  icons: {},
}));

const dictation = {
  match: (t) => t === 'dictation',
  open(topic, out) {
    out.set({ installed: true });
    return {
      async action(msg) {
        if (msg.action !== 'transcribe') return;
        await new Promise((r) => setTimeout(r, 700));
        return { text: 'Yes, commit it and open the pull request.' };
      },
      close() {},
    };
  },
};

export const demoProviders = [
  info,
  settings,
  theme,
  sessions,
  session,
  approvals,
  fixed('usage', D.USAGE),
  ticking('limits', 30_000, D.LIMITS),
  media,
  fixed('audio', D.AUDIO),
  fixed('weather', D.WEATHER),
  system,
  processes,
  launcher,
  windows,
  dev,
  planner,
  focus,
  notifications,
  feeds,
  remote,
  dictation,
];
