import fs from 'node:fs';
import path from 'node:path';
import { projectsDir } from '../claude/paths.js';
import { readRange } from '../claude/files.js';

// Token use from this laptop's own session history: every assistant reply records what it used. Covers the
// last week, read once and then followed as files grow.

const DAY = 24 * 3600 * 1000;
const WINDOW = 5 * 3600 * 1000;
const KEEP = 8 * DAY;

function allTranscripts(dir, found = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) allTranscripts(p, found);
    else if (e.name.endsWith('.jsonl')) found.push(p);
  }
  return found;
}

function tokensOf(usage) {
  const parts = usage.iterations?.length ? usage.iterations : [usage];
  const t = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  for (const u of parts) {
    t.input += u.input_tokens ?? 0;
    t.output += u.output_tokens ?? 0;
    t.cacheRead += u.cache_read_input_tokens ?? 0;
    t.cacheWrite += u.cache_creation_input_tokens ?? 0;
  }
  return t;
}

export function modelName(id) {
  const m = /claude-(\w+)-(\d+)-(\d+)/.exec(id ?? '');
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}.${m[3]}` : id;
}

function createLedger() {
  const files = new Map(); // path -> { offset, partial }
  const replies = new Map(); // message id -> record

  const take = (line) => {
    if (!line.includes('"usage"') || !line.includes('"assistant"')) return;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      return;
    }
    const m = e.message;
    if (e.type !== 'assistant' || !m?.usage || !m.id || m.model === '<synthetic>') return;
    const t = Date.parse(e.timestamp);
    if (!(t > Date.now() - KEEP)) return;
    replies.set(m.id, { t, model: m.model, project: e.cwd ? path.basename(e.cwd) : null, ...tokensOf(m.usage) });
  };

  return {
    scan() {
      const since = Date.now() - KEEP;
      for (const file of allTranscripts(projectsDir)) {
        let stat;
        try {
          stat = fs.statSync(file);
        } catch {
          continue;
        }
        if (stat.mtimeMs < since) continue;
        const seen = files.get(file) ?? { offset: 0, partial: '' };
        if (stat.size < seen.offset) Object.assign(seen, { offset: 0, partial: '' });
        if (stat.size === seen.offset) continue;
        // Read in slices so a 100 MB transcript never sits in memory whole
        for (let start = seen.offset; start < stat.size; start += 8 * 1024 * 1024) {
          const text = seen.partial + readRange(file, start, Math.min(stat.size, start + 8 * 1024 * 1024));
          const cut = text.lastIndexOf('\n');
          seen.partial = text.slice(cut + 1);
          for (const line of text.slice(0, cut + 1).split('\n')) take(line);
        }
        seen.offset = stat.size;
        files.set(file, seen);
      }
      for (const [id, r] of replies) if (r.t < since) replies.delete(id);
    },
    records: () => [...replies.values()].sort((a, b) => a.t - b.t),
  };
}

const total = (r) => r.input + r.output + r.cacheRead + r.cacheWrite;

function emptySum() {
  return { tokens: 0, output: 0, cacheRead: 0, replies: 0 };
}

function add(sum, r) {
  sum.tokens += total(r);
  sum.output += r.output;
  sum.cacheRead += r.cacheRead;
  sum.replies += 1;
  return sum;
}

// Usage limits work in five-hour windows that start with the first message after the last window ended
function windows(records) {
  const list = [];
  let current = null;
  for (const r of records) {
    if (!current || r.t >= current.start + WINDOW) {
      const start = new Date(r.t);
      start.setMinutes(0, 0, 0);
      current = { start: start.getTime(), ...emptySum() };
      list.push(current);
    }
    add(current, r);
  }
  return list;
}

function summarize(records) {
  const now = Date.now();
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const today = midnight.getTime();

  const days = Array.from({ length: 7 }, (_, i) => ({ date: today - (6 - i) * DAY, ...emptySum() }));
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, tokens: 0 }));
  const models = new Map();
  const projects = new Map();
  const todaySum = emptySum();
  const weekSum = emptySum();

  for (const r of records) {
    const day = days.find((d) => r.t >= d.date && r.t < d.date + DAY);
    if (!day) continue;
    add(day, r);
    add(weekSum, r);
    models.set(modelName(r.model), (models.get(modelName(r.model)) ?? 0) + total(r));
    if (r.project) projects.set(r.project, (projects.get(r.project) ?? 0) + total(r));
    if (r.t >= today) {
      add(todaySum, r);
      hours[new Date(r.t).getHours()].tokens += total(r);
    }
  }

  const all = windows(records.filter((r) => r.t >= days[0].date));
  const last = all.at(-1);
  const active = last && now < last.start + WINDOW ? last : null;
  const busiest = all.reduce((m, w) => Math.max(m, w.tokens), 0);
  const rank = (map) => [...map].sort((a, b) => b[1] - a[1]).map(([name, tokens]) => ({ name, tokens }));

  return {
    window: active && {
      ...active,
      resetsAt: active.start + WINDOW,
      ofBusiest: busiest ? active.tokens / busiest : 0,
      perMinute: active.tokens / Math.max(1, (now - active.start) / 60000),
    },
    busiestWindow: busiest,
    windowsThisWeek: all.length,
    today: todaySum,
    week: weekSum,
    days,
    hours,
    models: rank(models),
    projects: rank(projects).slice(0, 6),
    updatedAt: now,
  };
}

export default {
  match: (topic) => topic === 'usage',
  open(topic, out) {
    const ledger = createLedger();
    let timer = null;
    const refresh = () => {
      clearTimeout(timer);
      timer = null;
      ledger.scan();
      out.set(summarize(ledger.records()));
    };
    refresh();
    let watcher = null;
    try {
      watcher = fs.watch(projectsDir, { recursive: true }, () => (timer ??= setTimeout(refresh, 3000)));
    } catch {}
    // Also moves the five-hour window along when nothing is being written
    const tick = setInterval(refresh, 60_000);
    return {
      close() {
        watcher?.close();
        clearTimeout(timer);
        clearInterval(tick);
      },
    };
  },
};
