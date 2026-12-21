import { execFile } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

// Runs things inside the Hyprland session, so apps open on the screen in use with its environment. The service
// can outlive a login, so the newest running Hyprland is looked up each time.
const hyprDir = () => path.join(process.env.XDG_RUNTIME_DIR || `/run/user/${process.getuid()}`, 'hypr');
function instance() {
  const dir = hyprDir();
  try {
    return fs
      .readdirSync(dir)
      .map((name) => ({ name, t: fs.statSync(path.join(dir, name)).mtimeMs }))
      .sort((a, b) => b.t - a.t)[0]?.name;
  } catch {
    return process.env.HYPRLAND_INSTANCE_SIGNATURE;
  }
}

export function hyprctl(...args) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, HYPRLAND_INSTANCE_SIGNATURE: instance() };
    execFile('hyprctl', args, { env, timeout: 5000 }, (err, stdout) => (err ? reject(new Error('The laptop session did not answer')) : resolve(stdout)));
  });
}

// This Hyprland is configured in Lua, so a dispatch is a Lua expression; JSON strings are valid Lua strings
const lua = (text) => JSON.stringify(String(text));
export const run = (command) => hyprctl('dispatch', `hl.dsp.exec_cmd(${lua(command)})`);
export const focusClass = (cls) => hyprctl('dispatch', `hl.dsp.focus({ window = ${lua(`class:^(${cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})$`)} })`);

export const focusAddress = (address) => hyprctl('dispatch', `hl.dsp.focus({ window = ${lua(`address:${address}`)} })`);

export async function clients() {
  try {
    return JSON.parse(await hyprctl('-j', 'clients'));
  } catch {
    return [];
  }
}

export async function activeWindow() {
  try {
    return JSON.parse(await hyprctl('-j', 'activewindow')).address ?? null;
  } catch {
    return null;
  }
}

// The open windows and the focused one, as they change. Hyprland's event socket says when to look again; a slow
// poll covers a restarted Hyprland. One watcher is shared by every listener.
const WINDOW_EVENTS = /^(openwindow|closewindow|activewindowv2|windowtitlev2|movewindowv2|changefloatingmode)>>/m;
const watchers = new Set();
let watching = null;
let latest = null;

export function watchWindows(fn) {
  watchers.add(fn);
  if (latest) fn(latest);
  if (!watching) watching = startWatching();
  return () => {
    watchers.delete(fn);
    if (!watchers.size) {
      watching.stop();
      watching = null;
      latest = null;
    }
  };
}

function startWatching() {
  let socket = null;
  let socketFor = null;
  let timer = null;
  const refresh = async () => {
    const [list, active] = await Promise.all([clients(), activeWindow()]);
    if (!watching) return;
    const next = { clients: list.filter((c) => c.mapped), active };
    if (JSON.stringify(next) === JSON.stringify(latest)) return;
    latest = next;
    for (const fn of watchers) fn(latest);
  };
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  };
  const connect = () => {
    const sig = instance();
    if (!sig || (socket && socketFor === sig)) return;
    socket?.destroy();
    socketFor = sig;
    socket = net.connect(path.join(hyprDir(), sig, '.socket2.sock'));
    socket.on('data', (chunk) => WINDOW_EVENTS.test(chunk.toString()) && soon());
    socket.on('error', () => {});
    socket.on('close', () => (socket = null));
  };
  connect();
  refresh();
  const poll = setInterval(() => {
    connect();
    refresh();
  }, 10_000);
  return {
    stop() {
      clearInterval(poll);
      clearTimeout(timer);
      socket?.destroy();
    },
  };
}
