import os from 'node:os';
import path from 'node:path';
import { config } from '../config.js';
import { store } from '../store.js';
import { iconData, listApps } from '../desktop/apps.js';
import { watchWindows } from '../desktop/hypr.js';
import { MODIFIER_KEYS, NAMED_KEYS } from '../desktop/launch-combo.js';
import { CONTROLS, outputName, readControls, runControl } from '../desktop/launch-controls.js';
import { listeningPorts } from '../desktop/launch-ports.js';
import { pressKey } from '../desktop/launch-run.js';
import { pagesView } from '../desktop/launch-view.js';
import { GLYPHS, MAX_FOLDER_KEYS, MAX_KEYS, TONES, checkRoom, cleanKey, editPage, findKey, findList, migrate, starter } from '../desktop/launch-keys.js';

// The Launch page: keys that open apps, links and dev servers, press key combos, run macros and switch laptop
// controls; plus the laptop controls card. Keys live in ~/.config/codedeck/launcher.json (see desktop/launch-keys.js),
// editable from the deck, the file or Claude. The deck only ever names a key; what it does is decided here.
const launcher = store('launcher', {});
const file = path.join(config.dir, 'launcher.json').replace(os.homedir(), '~');
const POLL_MS = 3000;

// The keys, moving an older file (or none) to the current format the first time
function doc() {
  const value = launcher.get();
  if (value.version === 2) return value;
  return launcher.update((old) => (old.sections ? migrate(old) : starter()));
}

// The choices the deck's key editor may offer, so it never offers one the laptop would refuse
const editor = {
  glyphs: GLYPHS,
  tones: TONES,
  maxKeys: MAX_KEYS,
  maxFolderKeys: MAX_FOLDER_KEYS,
  modifiers: MODIFIER_KEYS,
  namedKeys: NAMED_KEYS,
  controls: Object.entries(CONTROLS).map(([id, c]) => ({ id, label: c.label, glyph: c.glyph, settable: Boolean(c.set) })),
};

const EDITABLE = ['label', 'icon', 'tone', 'url', 'port', 'combo', 'steps'];

function editKeys(d, msg) {
  switch (msg.action) {
    case 'add': {
      const { list, inFolder } = findList(d, msg.page, msg.folder);
      checkRoom(list, inFolder);
      list.push(cleanKey(msg.key, { inFolder }));
      return d;
    }
    case 'update': {
      const at = findKey(d, msg.id);
      const changes = Object.fromEntries(EDITABLE.filter((f) => Object.hasOwn(msg.changes ?? {}, f)).map((f) => [f, msg.changes[f]]));
      const next = cleanKey({ ...at.key, ...changes }, { inFolder: Boolean(at.folder), id: at.key.id, command: at.key.command });
      at.list[at.index] = at.key.type === 'folder' ? { ...next, keys: at.key.keys } : next;
      return d;
    }
    case 'remove': {
      const at = findKey(d, msg.id);
      at.list.splice(at.index, 1);
      return d;
    }
    case 'move': {
      const at = findKey(d, msg.id);
      if (msg.by === -1 || msg.by === 1) {
        const to = at.index + msg.by;
        if (to >= 0 && to < at.list.length) [at.list[at.index], at.list[to]] = [at.list[to], at.list[at.index]];
        return d;
      }
      const { list, inFolder } = findList(d, msg.page, msg.folder);
      if (list === at.list) return d;
      if (inFolder && at.key.type === 'folder') throw new Error('A folder cannot go inside another folder');
      checkRoom(list, inFolder);
      at.list.splice(at.index, 1);
      list.push(at.key);
      return d;
    }
    default:
      return editPage(d, msg);
  }
}

// The installed apps, for the deck's app picker; only open while the picker is
function openApps(out) {
  out.set({ apps: listApps().map((a) => ({ id: a.id, name: a.name, image: iconData(a.icon) })) });
  return { close() {} };
}

export default {
  match: (topic) => topic === 'launcher' || topic === 'launcher:apps',
  open(topic, out) {
    if (topic === 'launcher:apps') return openApps(out);

    const live = { windows: [], active: null, ports: new Set(), controls: {}, output: null };
    let sent = { images: '', state: '' };
    // The icons go out only when they change; everything else as a patch over the last value
    const send = () => {
      const { pages, images } = pagesView(doc(), live);
      const state = { file, pages, controls: live.controls, output: live.output, editor };
      const json = { images: JSON.stringify(images), state: JSON.stringify(state) };
      if (json.images !== sent.images) out.set({ ...state, images });
      else if (json.state !== sent.state) out.patch(state);
      sent = json;
    };
    const poll = async () => {
      const [controls, output] = await Promise.all([readControls(), outputName()]);
      Object.assign(live, { controls, output, ports: listeningPorts() });
      send();
    };

    send();
    poll();
    const timer = setInterval(poll, POLL_MS);
    const stopWindows = watchWindows(({ clients, active }) => {
      Object.assign(live, { windows: clients, active });
      send();
    });
    const stopStore = launcher.on(send);

    return {
      async action(msg) {
        if (msg.action === 'press') {
          await pressKey(findKey(doc(), String(msg.id)).key, live.windows, { fresh: msg.fresh === true });
          setTimeout(poll, 400);
          return;
        }
        if (msg.action === 'control') {
          if (!Object.hasOwn(CONTROLS, msg.control)) throw new Error('Unknown laptop control');
          await runControl(msg.control);
          setTimeout(poll, 300);
          return;
        }
        doc();
        launcher.update((d) => editKeys(d, msg));
      },
      close() {
        clearInterval(timer);
        stopWindows();
        stopStore();
      },
    };
  },
};
