import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readText } from './sys-common.js';

// Servers this user is running: listening TCP sockets owned by the user, matched to their process through
// /proc/<pid>/fd, and to the project folder through /proc/<pid>/cwd. Desktop apps that listen on a port for their
// own use (editors, browsers, Claude) are left out, as is CodeDeck itself.
const NOT_SERVERS = /^(code|code-insiders|cursor|chrome|chromium|firefox|claude|nvim|vim|adb|Discord|electron|slack|spotify|teams|obs|kdeconnectd|ssh|gpg-agent|Hyprland|Xwayland|pipewire|wireplumber|xdg-.*|gsd-.*|gnome-.*)$/;
const PROJECT_MARKERS = ['package.json', '.git', 'pyproject.toml', 'requirements.txt', 'manage.py', 'go.mod', 'Cargo.toml', 'Gemfile', 'composer.json'];
const home = os.homedir();

function listeningInodes() {
  const uid = process.getuid();
  const ports = new Map(); // inode -> port
  for (const file of ['/proc/net/tcp', '/proc/net/tcp6']) {
    for (const line of (readText(file) ?? '').split('\n').slice(1)) {
      const f = line.trim().split(/\s+/);
      if (f[3] !== '0A' || Number(f[7]) !== uid) continue;
      ports.set(f[9], parseInt(f[1].split(':').pop(), 16));
    }
  }
  return ports;
}

const bootTime = () => Number(/btime (\d+)/.exec(readText('/proc/stat'))[1]) * 1000;

export function processInfo(pid) {
  const text = readText(`/proc/${pid}/stat`);
  if (!text) return null;
  const close = text.lastIndexOf(')');
  const f = text.slice(close + 2).split(' ');
  const args = (readText(`/proc/${pid}/cmdline`) ?? '').split('\0').filter(Boolean);
  let cwd = null;
  try {
    cwd = fs.readlinkSync(`/proc/${pid}/cwd`);
  } catch {}
  return { pid, name: text.slice(text.indexOf('(') + 1, close), ppid: Number(f[1]), start: Number(f[19]), startedAt: bootTime() + Number(f[19]) * 10, args, cwd };
}

function projectRoot(dir) {
  for (let d = dir; d.startsWith(home) && d !== home; d = path.dirname(d)) {
    if (PROJECT_MARKERS.some((m) => fs.existsSync(path.join(d, m)))) return d;
  }
  return dir;
}

// Ancestors of a process, nearest first, to tell which tmux pane (or saved server) it runs under
export function ancestors(pid) {
  const chain = [];
  for (let p = processInfo(pid)?.ppid; p > 1 && chain.length < 30; p = processInfo(p)?.ppid) chain.push(p);
  return chain;
}

export function listeningServers() {
  const inodes = listeningInodes();
  if (!inodes.size) return [];
  const byPort = new Map();
  for (const entry of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(entry) || Number(entry) === process.pid) continue;
    const name = readText(`/proc/${entry}/comm`)?.trim();
    if (!name || NOT_SERVERS.test(name)) continue;
    let fds;
    try {
      fds = fs.readdirSync(`/proc/${entry}/fd`);
    } catch {
      continue;
    }
    for (const fd of fds) {
      let link;
      try {
        link = fs.readlinkSync(`/proc/${entry}/fd/${fd}`);
      } catch {
        continue;
      }
      const port = inodes.get(/^socket:\[(\d+)\]$/.exec(link)?.[1]);
      if (port == null) continue;
      const info = processInfo(Number(entry));
      const known = byPort.get(port);
      // A forked server shares its socket with its children: keep the parent, which started first
      if (info && (!known || info.start < known.start)) byPort.set(port, info);
    }
  }

  const servers = new Map(); // pid -> server, with all its ports
  for (const [port, info] of [...byPort].sort((a, b) => a[0] - b[0])) {
    if (!info.cwd || info.cwd === home || info.cwd === '/' || info.args.some((a) => a.endsWith('apps/daemon/src/index.js'))) continue;
    const s = servers.get(info.pid);
    if (s) s.ports.push(port);
    else {
      const root = projectRoot(info.cwd);
      servers.set(info.pid, { pid: info.pid, start: info.start, startedAt: info.startedAt, port, ports: [port], name: path.basename(root), cwd: root, command: describeCommand(info) });
    }
  }
  return [...servers.values()];
}

function describeCommand({ name, args }) {
  const shown = args.map((a, i) => (i < 2 && a.startsWith('/') ? path.basename(a) : a)).join(' ');
  return (shown || name).slice(0, 80);
}
