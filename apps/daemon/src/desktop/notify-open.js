import { clients, hyprctl } from './hypr.js';

// The open window of the app that sent a notification: the process that sent it (or one above it), otherwise a
// window whose class names the app
async function windowFor(n) {
  const windows = await clients();
  const byPid = windows.find((w) => n.pids?.includes(w.pid));
  if (byPid) return byPid;
  const names = [n.desktopEntry, n.app].filter(Boolean).map((s) => s.toLowerCase());
  return windows.find((w) => {
    const cls = (w.class || w.initialClass || '').toLowerCase();
    return cls && names.some((name) => cls === name || cls.includes(name) || name.includes(cls));
  });
}

export async function focusSender(n) {
  const w = await windowFor(n);
  if (!w) throw new Error(`No ${n.app ?? 'app'} window is open on the laptop`);
  await hyprctl('dispatch', `hl.dsp.focus({ window = ${JSON.stringify(`address:${w.address}`)} })`);
}
