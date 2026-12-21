import { findApp, isAppWindow } from './apps.js';
import { focusAddress, run } from './hypr.js';
import { comboCommand } from './launch-combo.js';
import { runControl } from './launch-controls.js';

// What pressing a Launch key does on the laptop. `windows` is the latest list of open windows, so an app that is
// already open is brought forward instead of opening a second one.
const quote = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Lets a window open or a key land before the next macro step
const STEP_GAP_MS = 300;

function appWindow(app, windows) {
  return windows.filter((w) => isAppWindow(app, w.class)).sort((a, b) => a.focusHistoryID - b.focusHistoryID)[0] ?? null;
}

async function openApp(id, windows, fresh) {
  const app = findApp(id);
  if (!app) throw new Error('That app is no longer installed');
  const open = !fresh && appWindow(app, windows);
  if (open) await focusAddress(open.address);
  else await run(`gtk-launch ${quote(app.id)}`);
}

const openUrl = (url) => run(`xdg-open ${quote(url)}`);

async function step(s, windows) {
  if (s.app) return openApp(s.app, windows);
  if (s.url) return openUrl(s.url);
  if (s.combo) return run(comboCommand(s.combo));
  if (s.control) return runControl(s.control, s.on);
  if (s.wait) return sleep(s.wait * 1000);
}

export async function pressKey(key, windows, { fresh = false } = {}) {
  switch (key.type) {
    case 'app':
      return openApp(key.app, windows, fresh);
    case 'url':
      return openUrl(key.url);
    case 'dev':
      return openUrl(`http://localhost:${key.port}`);
    case 'combo':
      return run(comboCommand(key.combo));
    case 'control':
      return runControl(key.control);
    case 'command':
      return run(key.command);
    case 'macro':
      for (const [i, s] of key.steps.entries()) {
        if (i) await sleep(STEP_GAP_MS);
        await step(s, windows);
      }
      return;
    default:
      throw new Error('This key does nothing when pressed');
  }
}
