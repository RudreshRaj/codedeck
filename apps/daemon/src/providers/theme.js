import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The laptop's colours. The desktop theme script recolours everything from the wallpaper and records, for each
// colour of its base palette (Catppuccin Mocha), what it is now. The deck uses the same roles.
const dir = path.join(os.homedir(), '.config/hypr');
const file = path.join(dir, 'theme.json');

const ROLES = {
  crust: '11111b',
  mantle: '181825',
  base: '1e1e2e',
  surface0: '313244',
  surface1: '45475a',
  surface2: '585b70',
  overlay0: '6c7086',
  overlay1: '7f849c',
  subtext0: 'a6adc8',
  subtext1: 'bac2de',
  text: 'cdd6f4',
  accent: 'cba6f7',
  'accent-soft': 'b4befe',
  'accent-2': '89b4fa',
};

function read() {
  let map = {};
  try {
    map = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  const colors = Object.fromEntries(Object.entries(ROLES).map(([role, key]) => [role, `#${map[key] ?? key}`]));
  return { colors, source: fs.existsSync(file) ? 'laptop' : 'default' };
}

export default {
  match: (topic) => topic === 'theme',
  open(topic, out) {
    let last = '';
    const send = () => {
      const value = read();
      const key = JSON.stringify(value);
      if (key !== last) {
        last = key;
        out.set(value);
      }
    };
    send();
    let timer = null;
    let watcher = null;
    try {
      // The script rewrites the file in place; watching the folder also survives it being replaced
      watcher = fs.watch(dir, (_, name) => name === 'theme.json' && (timer ??= setTimeout(() => ((timer = null), send()), 300)));
    } catch {}
    return {
      close() {
        watcher?.close();
        clearTimeout(timer);
      },
    };
  },
};
