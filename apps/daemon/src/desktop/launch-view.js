import { findApp, iconData, isAppWindow } from './apps.js';
import { comboCaps } from './launch-combo.js';
import { CONTROLS } from './launch-controls.js';

// Turns the stored keys and the laptop's live state into what the deck draws. `live` is
// { windows, active (address), ports (Set), controls ({ id: on }) }. App icons are large, so a key names its icon
// and the icons travel once in `images`, apart from the state that changes every few seconds.
const DEFAULTS = {
  url: { icon: 'link', tone: 'accent-2' },
  dev: { icon: 'server', tone: 'accent' },
  control: { tone: 'subtext1' },
  macro: { icon: 'spark', tone: 'accent-soft' },
  command: { icon: 'term', tone: 'subtext1' },
  app: { tone: 'accent' },
};

// Chat apps put the unread count at the front of their window title: "(3) WhatsApp". Browsers do too, for
// whatever site is open, so they get no count.
function unread(app, windows) {
  if (app.browser) return null;
  const counts = windows.map((w) => Number(/^\((\d+)\)/.exec(w.title)?.[1] ?? 0));
  return Math.max(0, ...counts) || null;
}

function appView(key, live, images) {
  const app = findApp(key.app);
  if (!app) return { label: key.label ?? key.app, sub: 'not installed', missing: true };
  const windows = live.windows.filter((w) => isAppWindow(app, w.class));
  const focused = windows.some((w) => w.address === live.active);
  const image = !key.icon && iconData(app.icon);
  if (image) images[app.id] = image;
  return {
    app: app.id,
    label: key.label ?? app.name,
    image: image ? app.id : null,
    open: windows.length > 0,
    focused,
    sub: focused ? 'focused' : null,
    badge: unread(app, windows),
  };
}

function typeView(key, live, images) {
  switch (key.type) {
    case 'app':
      return appView(key, live, images);
    case 'url':
      return { label: key.label ?? new URL(key.url).hostname.replace(/^www\./, ''), url: key.url };
    case 'dev':
      return { label: `:${key.port}`, sub: key.label ?? 'localhost', mono: true, port: key.port, open: live.ports.has(key.port) };
    case 'combo':
      return { caps: comboCaps(key.combo), combo: key.combo, label: key.label ?? comboCaps(key.combo).join(' ') };
    case 'control': {
      const c = CONTROLS[key.control];
      const on = live.controls[key.control];
      return { label: key.label ?? c.label, icon: c.glyph, on: on ?? null, sub: on === true ? 'on' : null };
    }
    case 'macro':
      return { label: key.label, sub: `${key.steps.length} ${key.steps.length === 1 ? 'action' : 'actions'}`, steps: key.steps };
    case 'command':
      return { label: key.label ?? key.command.split(' ')[0].split('/').pop() };
    case 'folder': {
      const keys = keyViews(key.keys, live, images);
      return { label: key.label, sub: `${keys.length} ${keys.length === 1 ? 'key' : 'keys'}`, keys, preview: keys.slice(0, 4).map((k) => ({ image: k.image, tone: k.tone })) };
    }
    default:
      throw new Error(`Unknown kind of key ${key.type}`);
  }
}

// A key written by hand that does not make sense (an unknown combo key, a bad link) is left out, not fatal
function keyViews(keys, live, images) {
  return keys.flatMap((k) => {
    try {
      return [keyView(k, live, images)];
    } catch {
      return [];
    }
  });
}

function keyView(key, live, images) {
  const base = DEFAULTS[key.type] ?? {};
  const view = typeView(key, live, images);
  return {
    id: key.id,
    type: key.type,
    tone: key.tone ?? base.tone ?? 'accent',
    ...view,
    icon: key.icon ?? view.icon ?? base.icon ?? null,
    custom: { label: key.label ?? null, icon: key.icon ?? null, tone: key.tone ?? null },
  };
}

export function pagesView(doc, live) {
  const images = {};
  const pages = doc.pages.map((p) => ({ id: p.id, title: p.title, icon: p.icon, keys: keyViews(p.keys, live, images) }));
  return { pages, images };
}
