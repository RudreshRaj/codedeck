import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { liveSessions } from './registry.js';

// Typing into a running session's terminal, the way I would at the keyboard. Works for sessions in tmux, and in
// kitty windows (kitty's remote control, on a socket in the private runtime folder).

const KEYS = new Set(['Escape', 'Enter', 'Up', 'Down', 'Left', 'Right', 'Tab', 'BTab', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

function processEnv(pid) {
  try {
    return Object.fromEntries(
      fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').filter(Boolean).map((v) => [v.slice(0, v.indexOf('=')), v.slice(v.indexOf('=') + 1)]),
    );
  } catch {
    return {};
  }
}

const runtimeDir = process.env.XDG_RUNTIME_DIR || `/run/user/${process.getuid()}`;

export function inputTarget(sessionId) {
  const reg = liveSessions().find((r) => r.sessionId === sessionId);
  if (!reg) return { ok: false, reason: 'The session is not running' };
  const env = processEnv(reg.pid);
  const pane = reg.tmux?.split('.').pop();
  if (env.TMUX && /^%\d+$/.test(pane ?? '')) return { ok: true, kind: 'tmux', pane, socket: env.TMUX.split(',')[0] };
  if (env.KITTY_PID && /^\d+$/.test(env.KITTY_WINDOW_ID ?? '')) {
    const socket = `${runtimeDir}/kitty-${env.KITTY_PID}`;
    if (fs.existsSync(socket)) return { ok: true, kind: 'kitty', window: env.KITTY_WINDOW_ID, socket };
    return { ok: false, reason: 'Reopen this kitty window to type into it (kitty remote control was turned on after it started)' };
  }
  return { ok: false, reason: 'Only sessions in tmux or kitty can receive input' };
}

const run = (cmd, args, input) => {
  const r = spawnSync(cmd, args, { input, timeout: 5000 });
  if (r.status !== 0) throw new Error('Could not reach the session');
};
const tmux = (t, ...args) => run('tmux', ['-S', t.socket, ...args]);
const kitty = (t, ...args) => run('kitty', ['@', '--to', `unix:${t.socket}`, ...args.slice(0, 1), '--match', `id:${t.window}`, ...args.slice(1)]);
const kittyKeys = { Escape: 'escape', Enter: 'enter', Up: 'up', Down: 'down', Left: 'left', Right: 'right', Tab: 'tab', BTab: 'shift+tab' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pressKey(t, key) {
  if (t.kind === 'tmux') tmux(t, 'send-keys', '-t', t.pane, key);
  else kitty(t, 'send-key', kittyKeys[key] ?? key);
}

// Pasting keeps the text exactly as written (several lines, quotes, $), then Enter sends it
export async function sendText(sessionId, text) {
  const target = inputTarget(sessionId);
  if (!target.ok) throw new Error(target.reason);
  const clean = String(text).replace(/\r/g, '').trim();
  if (!clean) return;
  if (target.kind === 'tmux') {
    run('tmux', ['-S', target.socket, 'load-buffer', '-b', 'codedeck', '-'], clean);
    tmux(target, 'paste-buffer', '-p', '-d', '-b', 'codedeck', '-t', target.pane);
  } else {
    run('kitty', ['@', '--to', `unix:${target.socket}`, 'send-text', '--match', `id:${target.window}`, '--bracketed-paste', 'enable', '--stdin'], clean);
  }
  await sleep(150);
  pressKey(target, 'Enter');
}

export function sendKey(sessionId, key) {
  if (!KEYS.has(key)) throw new Error(`Key not allowed: ${key}`);
  const target = inputTarget(sessionId);
  if (!target.ok) throw new Error(target.reason);
  pressKey(target, key);
}
