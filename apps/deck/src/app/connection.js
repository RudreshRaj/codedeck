import { C, S, ERR, encode, decode, applyPatch } from '@codedeck/protocol';

// One socket to the laptop, shared by every screen. Screens use useConnection() and useTopic().

const KEY = 'codedeck.key';
const listeners = new Set();
const topics = new Map(); // topic -> { data, subs: Set<fn> }
let ws = null;
let retry = 0;
let pairCode = null;
let nextRef = 1;
const waiting = new Map(); // ref -> resolve
let state = { status: 'connecting', error: null, host: null };

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

function send(type, body) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(encode(type, body));
}

function deviceName() {
  const ua = navigator.userAgent;
  // Chrome now reports every Android model as "K"
  const model = ua.match(/Android [\d.]+; ([^;)]+)/)?.[1]?.trim();
  if (model && model !== 'K') return model;
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
  return 'Browser';
}

function connect() {
  const key = localStorage.getItem(KEY);
  if (!key && !pairCode) return set({ status: 'unpaired' });

  set({ status: 'connecting' });
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws`);

  ws.onopen = () => {
    if (pairCode) send(C.PAIR, { code: pairCode, name: deviceName() });
    else send(C.HELLO, { key });
    pairCode = null;
  };

  ws.onmessage = (e) => {
    const msg = decode(e.data);
    if (!msg) return;
    if (msg.type === S.PAIRED) localStorage.setItem(KEY, msg.key);
    if (msg.type === S.READY) {
      retry = 0;
      set({ status: 'ready', error: null });
      for (const topic of topics.keys()) send(C.SUBSCRIBE, { topic });
    }
    if (msg.type === S.DATA) {
      const t = topics.get(msg.topic);
      if (t) {
        t.data = msg.patch ? applyPatch(t.data, msg.patch) : msg.data;
        t.subs.forEach((fn) => fn());
      }
    }
    if (msg.type === S.RESULT) {
      waiting.get(msg.ref)?.(msg);
      waiting.delete(msg.ref);
    }
    if (msg.type === S.ERROR) {
      if (msg.code === ERR.BAD_KEY) localStorage.removeItem(KEY);
      if (msg.code === ERR.BAD_KEY || msg.code === ERR.BAD_CODE) set({ status: 'unpaired', error: msg.message });
    }
  };

  ws.onclose = () => {
    ws = null;
    if (state.status === 'unpaired') return;
    set({ status: 'offline' });
    retry = Math.min(retry + 1, 6);
    setTimeout(connect, 500 * 2 ** retry);
  };
}

export const connection = {
  start() {
    const match = location.hash.match(/pair=([\w-]+)/);
    if (match) {
      pairCode = match[1];
      history.replaceState(null, '', location.pathname + location.search);
    }
    connect();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !ws && state.status === 'offline') connect();
    });
  },
  getState: () => state,
  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  subscribe(topic, fn) {
    if (!topics.has(topic)) {
      topics.set(topic, { data: undefined, subs: new Set() });
      send(C.SUBSCRIBE, { topic });
    }
    const t = topics.get(topic);
    t.subs.add(fn);
    return () => {
      t.subs.delete(fn);
      if (!t.subs.size) {
        topics.delete(topic);
        send(C.UNSUBSCRIBE, { topic });
      }
    };
  },
  read: (topic) => topics.get(topic)?.data,
  // Forgets this deck on the laptop and here; the pairing screen comes back
  async unpair() {
    const res = await this.action('info', 'unpair');
    if (!res.ok) return res;
    localStorage.removeItem(KEY);
    pairCode = null;
    ws?.close();
    return res;
  },
  // Resolves with { ok, error } once the laptop has done it (or failed)
  action(topic, action, args = {}) {
    if (ws?.readyState !== WebSocket.OPEN) return Promise.resolve({ ok: false, error: 'Not connected to the laptop' });
    const ref = nextRef++;
    send(C.ACTION, { ref, topic, action, ...args });
    return new Promise((resolve) => {
      waiting.set(ref, resolve);
      setTimeout(() => waiting.delete(ref) && resolve({ ok: false, error: 'The laptop did not answer' }), 10_000);
    });
  },
};

export const act = (topic, action, args) => connection.action(topic, action, args);
