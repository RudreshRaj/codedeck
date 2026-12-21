import { store, storeTopic } from '../store.js';

// Values pushed to the laptop by scripts, webhooks relayed on the laptop, or Claude: a deploy, a CI run, a
// server's uptime, a number. Set with `codedeck feed set <key> ...` or POST /feed on the local port.
const MAX = 12;
const STATUSES = ['ok', 'warn', 'bad'];
export const feeds = store('feeds', { items: [] });

function text(value, max, name) {
  if (value === undefined || value === null || value === '') return null;
  if (!['string', 'number'].includes(typeof value)) throw new Error(`${name} must be text`);
  const s = String(value).trim();
  if (s.length > max) throw new Error(`${name} is longer than ${max} characters`);
  return s || null;
}

function key(value) {
  const k = String(value ?? '');
  if (!/^[\w.-]{1,40}$/.test(k)) throw new Error('A feed key is 1 to 40 letters, digits, dots, dashes or underscores');
  return k;
}

export function setFeed(input) {
  const k = key(input.key);
  const status = input.status ?? null;
  if (status !== null && !STATUSES.includes(status)) throw new Error(`status is one of ${STATUSES.join(', ')}`);
  const value = text(input.value, 60, 'value');
  if (!value) throw new Error('A feed needs a value');
  const item = {
    key: k,
    title: text(input.title, 50, 'title') ?? k,
    value,
    status,
    detail: text(input.detail, 80, 'detail'),
    change: text(input.change, 12, 'change'),
    at: Date.now(),
  };
  feeds.update((s) => {
    const i = s.items.findIndex((f) => f.key === k);
    if (i < 0 && s.items.length >= MAX) throw new Error(`There are already ${MAX} feeds; remove one first`);
    const items = [...s.items];
    if (i < 0) items.push(item);
    else items[i] = item;
    return { ...s, items };
  });
  return item;
}

export function removeFeed(k) {
  const before = feeds.get().items.length;
  feeds.update((s) => ({ ...s, items: s.items.filter((f) => f.key !== String(k)) }));
  return feeds.get().items.length < before;
}

export default {
  match: (topic) => topic === 'feeds',
  open(topic, out) {
    const stop = storeTopic(out, feeds, (s) => ({ ready: true, items: s.items }));
    return {
      action(msg) {
        if (msg.action === 'remove') return removeFeed(key(msg.key));
        throw new Error(`Unknown action ${msg.action}`);
      },
      close: stop,
    };
  },
};
