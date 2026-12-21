import { execFile } from 'node:child_process';
import path from 'node:path';

// Saved dev servers run in one tmux session, one window per server, so the user can `tmux attach -t codedeck-dev`
// and see them. Windows stay open when the server exits (remain-on-exit), so a crash keeps its last output.
export const SESSION = 'codedeck-dev';
// The service may run without the user's shell setup (nvm): put this Node first on the PATH
const PATH = `${path.dirname(process.execPath)}:${process.env.PATH}`;

function tmux(args) {
  return new Promise((resolve, reject) =>
    execFile('tmux', args, { timeout: 5000 }, (err, out, errOut) => (err ? reject(new Error(errOut.trim() || err.message)) : resolve(out))),
  );
}

// Windows of the session, by the server id they were tagged with
export async function serverWindows() {
  const format = ['#{window_id}', '#{@codedeck}', '#{pane_id}', '#{pane_pid}', '#{pane_dead}', '#{pane_dead_status}', '#{pane_dead_time}'].join('\t');
  let out;
  try {
    out = await tmux(['list-windows', '-t', `=${SESSION}`, '-F', format]);
  } catch {
    return new Map();
  }
  const windows = new Map();
  for (const line of out.trim().split('\n').filter(Boolean)) {
    const [window, id, pane, pid, dead, status, deadTime] = line.split('\t');
    if (id) windows.set(id, { window, pane, pid: Number(pid), dead: dead === '1', status: Number(status), deadAt: Number(deadTime) * 1000 || null });
  }
  return windows;
}

// Every pane on the user's tmux server, to find the one a server found by its port runs in
export async function allPanes() {
  try {
    const out = await tmux(['list-panes', '-a', '-F', '#{pane_id}\t#{pane_pid}']);
    return out
      .trim()
      .split('\n')
      .map((l) => l.split('\t'))
      .map(([pane, pid]) => ({ pane, pid: Number(pid) }));
  } catch {
    return [];
  }
}

// Opens a window holding a shell, tags it, then swaps the shell for the server, so a command that exits at once
// still leaves its output behind
export async function startWindow(id, cwd, command) {
  let window;
  try {
    await tmux(['has-session', '-t', `=${SESSION}`]);
    window = await tmux(['new-window', '-d', '-P', '-F', '#{window_id}', '-t', `=${SESSION}:`, '-n', id, '-c', cwd]);
  } catch {
    window = await tmux(['new-session', '-d', '-P', '-F', '#{window_id}', '-s', SESSION, '-n', id, '-c', cwd]);
  }
  window = window.trim();
  await tmux(['set-option', '-w', '-t', window, 'remain-on-exit', 'on']);
  await tmux(['set-option', '-w', '-t', window, '@codedeck', id]);
  await tmux(['respawn-pane', '-k', '-t', window, '-c', cwd, '-e', `PATH=${PATH}`, 'bash', '-lc', command]);
}

export const restartWindow = (window) => tmux(['respawn-pane', '-k', '-t', window]);
export const killWindow = (window) => tmux(['kill-window', '-t', window]).catch(() => {});
export const interrupt = (pane) => tmux(['send-keys', '-t', pane, 'C-c']);

// The last lines a pane printed; runs of blank lines (an exited pane's empty screen) fold into one
export async function paneLines(pane, count) {
  const out = await tmux(['capture-pane', '-p', '-J', '-t', pane, '-S', `-${count + 50}`]);
  const lines = out.split('\n').filter((line, i, all) => line.trim() || (i > 0 && all[i - 1].trim()));
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.slice(-count);
}
