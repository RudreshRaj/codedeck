import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Installed apps from their .desktop files, with their icons found in the icon theme
const home = os.homedir();
const appDirs = [path.join(home, '.local/share/applications'), '/var/lib/snapd/desktop/applications', '/var/lib/flatpak/exports/share/applications', '/usr/share/applications'];

function parseDesktop(file) {
  const out = {};
  let inEntry = false;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('[')) {
      inEntry = line.trim() === '[Desktop Entry]';
      continue;
    }
    const i = line.indexOf('=');
    if (inEntry && i > 0 && !(line.slice(0, i) in out)) out[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  return out;
}

// Names short enough for a deck key
const SHORT = [
  [/^Google Chrome$/, 'Chrome'],
  [/^Visual Studio Code$/, 'VS Code'],
  [/ media player$/i, ''],
  [/ for Linux$/i, ''],
  [/^MongoDB Compass$/, 'Compass'],
  [/^dbeaver-ce$/, 'DBeaver'],
  [/^kitty$/, 'Kitty'],
];
const shorten = (name) => SHORT.reduce((n, [re, to]) => n.replace(re, to), name);

function describe(id, file) {
  const d = parseDesktop(file);
  const exec = (d.Exec ?? '').split(' ')[0];
  return {
    id,
    name: shorten(d.Name ?? id),
    icon: d.Icon ?? null,
    wmClass: (d.StartupWMClass || path.basename(exec) || id).toLowerCase(),
    listed: d.Type === 'Application' && d.NoDisplay !== 'true' && d.Hidden !== 'true',
    browser: (d.Categories ?? '').split(';').includes('WebBrowser'),
  };
}

export function findApp(id) {
  for (const dir of appDirs) {
    const file = path.join(dir, `${id}.desktop`);
    if (fs.existsSync(file)) return describe(id, file);
  }
  return null;
}

// Every app a launcher menu would show, by name
export function listApps() {
  const seen = new Map();
  for (const dir of appDirs) {
    let names = [];
    try {
      names = fs.readdirSync(dir).filter((n) => n.endsWith('.desktop'));
    } catch {}
    for (const name of names) {
      const id = name.slice(0, -'.desktop'.length);
      if (seen.has(id)) continue;
      try {
        seen.set(id, describe(id, path.join(dir, name)));
      } catch {}
    }
  }
  return [...seen.values()].filter((a) => a.listed).sort((a, b) => a.name.localeCompare(b.name));
}

// Whether a window's class belongs to an app. Apps name their windows by the desktop file's StartupWMClass, by
// its id (org.gnome.Calculator) or by the program's name.
export const isAppWindow = (app, windowClass) => {
  const cls = windowClass.toLowerCase();
  return cls === app.wmClass || cls === app.id.toLowerCase();
};

let classIndex = null;
export function appForClass(windowClass) {
  if (!windowClass) return null;
  classIndex ??= listApps();
  return classIndex.find((app) => isAppWindow(app, windowClass)) ?? null;
}

// Icon theme chain from the desktop settings, ending in hicolor
function themes() {
  const chain = [];
  const visit = (name) => {
    if (!name || chain.includes(name)) return;
    for (const base of [path.join(home, '.local/share/icons'), path.join(home, '.icons'), '/usr/share/icons']) {
      const index = path.join(base, name, 'index.theme');
      if (!fs.existsSync(index)) continue;
      chain.push(name);
      const inherits = /^Inherits=(.*)$/m.exec(fs.readFileSync(index, 'utf8'))?.[1];
      for (const parent of inherits?.split(',') ?? []) visit(parent.trim());
      return;
    }
  };
  let current = null;
  try {
    current = /icon-theme=?\s*'?([^'\n]+)/.exec(fs.readFileSync(path.join(home, '.config/gtk-3.0/settings.ini'), 'utf8'))?.[1];
  } catch {}
  visit(current || process.env.CODEDECK_ICON_THEME || 'Papirus-Dark');
  visit('Papirus-Dark');
  visit('hicolor');
  return chain;
}

let iconIndex = null;
function buildIndex() {
  iconIndex = new Map();
  const score = (p) => (p.includes('/scalable/') ? 512 : Number(/(\d+)x\d+/.exec(p)?.[1] ?? 0));
  for (const theme of themes()) {
    for (const base of [path.join(home, '.local/share/icons'), path.join(home, '.icons'), '/usr/share/icons']) {
      const root = path.join(base, theme);
      if (!fs.existsSync(root)) continue;
      const walk = (dir, depth) => {
        let entries;
        try {
          entries = fs.readdirSync(dir, { withFileTypes: true });
        } catch {
          return;
        }
        for (const e of entries) {
          const p = path.join(dir, e.name);
          // Themes link folders to each other (Papirus-Dark/64x64 -> Papirus/64x64), so links are followed
          const isDir = e.isDirectory() || (e.isSymbolicLink() && fs.statSync(p, { throwIfNoEntry: false })?.isDirectory());
          if (isDir && depth < 3) walk(p, depth + 1);
          else if (/\.(svg|png)$/.test(e.name) && /\/apps(\/|$)/.test(dir)) {
            const name = e.name.replace(/\.(svg|png)$/, '');
            const prev = iconIndex.get(name);
            // The first theme in the chain wins, unless it only has a tiny version; inside a theme, the sharpest file
            const better = score(p) > score(prev?.path ?? '') && (prev?.theme === theme || score(prev?.path ?? '') < 48);
            if (!prev || better) iconIndex.set(name, { theme, path: p });
          }
        }
      };
      walk(root, 0);
    }
  }
  for (const p of fs.existsSync('/usr/share/pixmaps') ? fs.readdirSync('/usr/share/pixmaps') : []) {
    const name = p.replace(/\.(svg|png|xpm)$/, '');
    if (!iconIndex.has(name) && /\.(svg|png)$/.test(p)) iconIndex.set(name, { path: path.join('/usr/share/pixmaps', p) });
  }
}

const iconCache = new Map();
export function iconData(icon) {
  if (!icon) return null;
  if (iconCache.has(icon)) return iconCache.get(icon);
  if (!iconIndex) buildIndex();
  const file = path.isAbsolute(icon) ? icon : iconIndex.get(icon)?.path;
  let data = null;
  try {
    const bytes = fs.readFileSync(file);
    if (bytes.length < 400 * 1024) data = `data:${file.endsWith('.svg') ? 'image/svg+xml' : 'image/png'};base64,${bytes.toString('base64')}`;
  } catch {}
  iconCache.set(icon, data);
  return data;
}
