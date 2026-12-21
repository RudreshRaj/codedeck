import crypto from 'node:crypto';
import { store, storeTopic } from '../store.js';
import { iconData } from '../desktop/apps.js';
import { watchNotifications } from '../desktop/notify-watch.js';
import { focusSender } from '../desktop/notify-open.js';

// Laptop notifications mirrored to the deck (Notifications page): the last ones are kept on the laptop, so the
// deck shows what arrived while it was off
const KEEP = 50;
export const notifications = store('notifications', { items: [] });

// Bodies may carry the simple markup notification servers accept
function plain(text) {
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function add(n) {
  if (!n.summary && !n.body) return;
  notifications.update((s) => {
    const previous = n.replacesId && s.items.find((i) => i.serverId === n.replacesId);
    const item = {
      id: previous?.id ?? crypto.randomUUID(),
      serverId: n.serverId,
      app: n.app,
      desktopEntry: n.desktopEntry,
      icon: n.icon,
      summary: plain(n.summary),
      body: plain(n.body),
      urgent: n.urgency === 2,
      pids: n.pids,
      at: Date.now(),
      read: false,
    };
    const rest = s.items.filter((i) => i.id !== item.id);
    return { ...s, items: [item, ...rest].slice(0, KEEP) };
  });
}

// Notifications are kept even while no deck is open; index.js starts this with the service
export const captureNotifications = () => watchNotifications(add);

// What the deck gets: icons once per app, not once per notification
function view(s) {
  const icons = {};
  const items = s.items.map(({ pids, serverId, desktopEntry, ...item }) => {
    if (item.icon && !(item.icon in icons)) icons[item.icon] = iconData(item.icon);
    return item;
  });
  return { ready: true, items, icons };
}

function edit(fn) {
  notifications.update((s) => ({ ...s, items: fn(s.items) }));
}

export default {
  match: (topic) => topic === 'notifications',
  open(topic, out) {
    const stop = storeTopic(out, notifications, view);
    const find = (id) => notifications.get().items.find((i) => i.id === String(id));

    const actions = {
      dismiss: (msg) => edit((items) => items.filter((i) => i.id !== String(msg.id))),
      clear: () => edit(() => []),
      read: () => notifications.get().items.some((i) => !i.read) && edit((items) => items.map((i) => ({ ...i, read: true }))),
      open: async (msg) => {
        const n = find(msg.id);
        if (!n) throw new Error('That notification is gone');
        await focusSender(n);
        edit((items) => items.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      },
    };

    return {
      async action(msg) {
        const run = actions[msg.action];
        if (!run) throw new Error(`Unknown action ${msg.action}`);
        await run(msg);
      },
      close: stop,
    };
  },
};
