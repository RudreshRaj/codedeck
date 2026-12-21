import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { clients, focusAddress } from '../desktop/hypr.js';
import { inputTarget } from './input.js';
import { liveSessions } from './registry.js';

// Brings a running session to the front on the laptop: its tmux pane or kitty tab first, then the window that
// shows it. The window is found by walking up from the process that draws the session to a Hyprland window.

const run = (cmd, args) => new Promise((resolve) => execFile(cmd, args, { timeout: 3000 }, (err, out) => resolve(err ? null : out)));

function parentOf(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    return Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
  } catch {
    return 0;
  }
}

async function windowFor(pid) {
  const byPid = new Map((await clients()).map((c) => [c.pid, c]));
  for (let p = pid; p > 1; p = parentOf(p)) if (byPid.has(p)) return byPid.get(p);
  return null;
}

export async function showSession(sessionId) {
  const reg = liveSessions().find((s) => s.sessionId === sessionId);
  if (!reg) throw new Error('The session is not running');
  const target = inputTarget(sessionId);
  let drawnBy = reg.pid;

  if (target.kind === 'tmux') {
    const tmux = (...args) => run('tmux', ['-S', target.socket, ...args]);
    await tmux('select-window', '-t', target.pane);
    await tmux('select-pane', '-t', target.pane);
    // The terminal that shows the pane is a tmux client's ancestor, not the session's
    const session = (await tmux('display-message', '-p', '-t', target.pane, '#{session_name}'))?.trim();
    const listed = await tmux('list-clients', '-F', '#{client_pid} #{session_name}');
    const client = listed?.split('\n').map((l) => l.split(' ')).find(([, name]) => name === session);
    if (!client) throw new Error('This tmux session is not open in any terminal');
    drawnBy = Number(client[0]);
  } else if (target.kind === 'kitty') {
    await run('kitty', ['@', '--to', `unix:${target.socket}`, 'focus-window', '--match', `id:${target.window}`]);
  }

  const win = await windowFor(drawnBy);
  if (!win) throw new Error('Could not find the window this session is in');
  await focusAddress(win.address);
}
