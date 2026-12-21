import { execFile } from 'node:child_process';
import { store, storeTopic } from '../store.js';
import { devices as adbDevices } from '../adb.js';

// The deck's settings, kept on the laptop so every paired device and every reinstall gets the same deck
export const PALETTES = ['laptop', 'mocha', 'lagoon', 'dawn'];
export const SKINS = ['glass'];

const DEFAULTS = {
  skin: 'glass',
  palette: 'laptop',
  pages: [], // [{ id, hidden }] in order; pages missing here keep their default place
  night: { on: true, from: '23:30', to: '07:00' },
  switchOnEvents: true,
  rules: { approval: true, serverDown: true, meeting: true, deploy: true },
  sounds: true,
  keepAwake: true,
  brightness: null,
};

export const settings = store('settings', DEFAULTS);

const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Each setting the deck may change, with what counts as a valid value
const FIELDS = {
  skin: (v) => SKINS.includes(v),
  palette: (v) => PALETTES.includes(v),
  switchOnEvents: (v) => typeof v === 'boolean',
  sounds: (v) => typeof v === 'boolean',
  keepAwake: (v) => typeof v === 'boolean',
  'night.on': (v) => typeof v === 'boolean',
  'night.from': isTime,
  'night.to': isTime,
  'rules.approval': (v) => typeof v === 'boolean',
  'rules.serverDown': (v) => typeof v === 'boolean',
  'rules.meeting': (v) => typeof v === 'boolean',
  'rules.deploy': (v) => typeof v === 'boolean',
};

function setField(key, value) {
  if (!FIELDS[key]?.(value)) throw new Error(`Not a valid value for ${key}`);
  settings.update((s) => {
    const [a, b] = key.split('.');
    if (b) s[a] = { ...s[a], [b]: value };
    else s[a] = value;
    return s;
  });
}

function setPages(pages) {
  if (!Array.isArray(pages) || pages.some((p) => typeof p?.id !== 'string' || !/^[a-z-]+$/.test(p.id))) {
    throw new Error('Not a valid page list');
  }
  settings.update((s) => ({ ...s, pages: pages.map(({ id, hidden }) => ({ id, hidden: Boolean(hidden) })) }));
}

// The tablet's screen brightness, through adb: a web page cannot set it itself
async function setBrightness(level) {
  const value = Math.round(Math.max(0, Math.min(100, Number(level))));
  if (!Number.isFinite(value)) throw new Error('Not a valid brightness');
  const device = (await adbDevices()).find((d) => d.state === 'device');
  if (!device) throw new Error('Brightness needs the tablet linked over adb');
  const raw = String(Math.max(1, Math.round((value / 100) * 255)));
  await new Promise((resolve, reject) =>
    execFile('adb', ['-s', device.serial, 'shell', 'settings', 'put', 'system', 'screen_brightness', raw], { timeout: 5000 }, (err) =>
      err ? reject(new Error('The tablet did not take the brightness')) : resolve(),
    ),
  );
  settings.update((s) => ({ ...s, brightness: value }));
}

export default {
  match: (topic) => topic === 'settings',
  open(topic, out) {
    const stop = storeTopic(out, settings);
    return {
      async action(msg) {
        if (msg.action === 'set') return setField(String(msg.key), msg.value);
        if (msg.action === 'pages') return setPages(msg.pages);
        if (msg.action === 'brightness') return setBrightness(msg.level);
        throw new Error(`Unknown action ${msg.action}`);
      },
      close: stop,
    };
  },
};
