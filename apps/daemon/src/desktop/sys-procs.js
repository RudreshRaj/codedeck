import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readText } from './sys-common.js';

// Processes and their CPU and memory use, from /proc. CPU is the share of the whole machine (all cores), so the
// rows add up to the CPU card's total.
const TICKS = 100; // USER_HZ, 100 on every Linux build the deck runs on
const PAGE = 4096;
const KERNEL_THREAD = 0x200000;
// Programs best described by the project folder they run in: interpreters also by their script
const INTERPRETERS = /^(node|python[\d.]*|bun|deno|ruby|php|java|perl)$/;
const IN_FOLDER = /^(claude|npm|npx|cargo|go|make)$/;
const ID = /^[\da-f-]{20,}$/i;

// Fields of /proc/<pid>/stat after the command name, which may itself hold spaces and brackets
function stat(pid) {
  const text = readText(`/proc/${pid}/stat`);
  if (!text) return null;
  const close = text.lastIndexOf(')');
  const f = text.slice(close + 2).split(' ');
  return {
    name: text.slice(text.indexOf('(') + 1, close),
    flags: Number(f[6]),
    ticks: Number(f[11]) + Number(f[12]),
    start: Number(f[19]),
    rss: Number(f[21]) * PAGE,
  };
}

const owner = (pid) => {
  try {
    return fs.statSync(`/proc/${pid}`).uid;
  } catch {
    return null;
  }
};

const users = new Map(
  (readText('/etc/passwd') ?? '')
    .split('\n')
    .map((l) => l.split(':'))
    .map(([name, , uid]) => [Number(uid), name]),
);

// A short second line for a row: what the program is doing, rather than its full command line
function describe(pid, name) {
  let args = (readText(`/proc/${pid}/cmdline`) ?? '').split('\0').filter(Boolean);
  // Chrome and Electron rewrite their arguments into one space-separated string
  if (args.length === 1) args = args[0].split(' ');
  const type = args.map((a) => /^--type=([\w-]+)/.exec(a)?.[1]).find(Boolean);
  if (type) return type.replace(/-/g, ' ');
  const script = args.slice(1).find((a) => !a.startsWith('-') && !ID.test(a));
  if (INTERPRETERS.test(name) || IN_FOLDER.test(name)) {
    let folder = '';
    try {
      folder = path.basename(fs.readlinkSync(`/proc/${pid}/cwd`));
    } catch {}
    return [INTERPRETERS.test(name) && script && path.basename(script), folder].filter(Boolean).join(' · ');
  }
  const program = args[0] && path.basename(args[0]);
  if (program && program !== name) return program;
  return script ? path.basename(script).slice(0, 60) : '';
}

export function processSampler() {
  let last = new Map(); // pid -> ticks
  let lastAt = 0;
  const cores = os.cpus().length;
  const me = process.getuid();

  return (limit) => {
    const now = Date.now();
    const seconds = Math.max(0.001, (now - lastAt) / 1000);
    const next = new Map();
    const all = [];
    for (const entry of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(entry)) continue;
      const s = stat(entry);
      if (!s || s.flags & KERNEL_THREAD) continue;
      const pid = Number(entry);
      next.set(pid, s.ticks);
      const before = last.get(pid);
      const cpu = before == null || !lastAt ? 0 : ((s.ticks - before) / TICKS / seconds / cores) * 100;
      all.push({ pid, start: s.start, name: s.name, cpu, mem: s.rss });
    }
    last = next;
    lastAt = now;

    const top = (key) => [...all].sort((a, b) => b[key] - a[key]).slice(0, limit);
    const chosen = new Map([...top('cpu'), ...top('mem')].map((p) => [p.pid, p]));
    return [...chosen.values()].map((p) => {
      const uid = owner(p.pid);
      return { ...p, id: p.pid, cpu: Math.round(p.cpu * 10) / 10, detail: describe(p.pid, p.name), mine: uid === me, user: users.get(uid) ?? String(uid) };
    });
  };
}

// Signals a process only if it belongs to this user, is still the same process the deck was shown (same start
// time, so a reused pid is never hit), and is not this service or its parent
export function signalProcess(pid, start, signal) {
  if (!Number.isInteger(pid) || pid <= 1 || !Number.isInteger(start)) throw new Error('No such process');
  if (pid === process.pid || pid === process.ppid) throw new Error('That is the CodeDeck service itself');
  const s = stat(pid);
  if (!s || s.start !== start) throw new Error('That process has already ended');
  if (owner(pid) !== process.getuid()) throw new Error('That process belongs to another user');
  process.kill(pid, signal);
}

export const isRunning = (pid, start) => stat(pid)?.start === start;
