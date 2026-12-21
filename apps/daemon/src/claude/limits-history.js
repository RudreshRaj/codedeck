import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// The plan's limits over time, as the status line logged them (one JSON line per change)
const file = path.join(config.dir, 'limits-history.jsonl');
const KEEP = 8 * 24 * 3600 * 1000;
const HOUR = 3600 * 1000;

export function readHistory() {
  try {
    return fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  } catch {
    return [];
  }
}

export function pruneHistory() {
  const kept = readHistory().filter((s) => s.t > Date.now() - KEEP);
  if (!kept.length) return;
  fs.writeFileSync(`${file}.tmp`, kept.map((s) => JSON.stringify(s)).join('\n') + '\n', { mode: 0o600 });
  fs.renameSync(`${file}.tmp`, file);
}

// Percent per hour, from the readings of the last three hours, or of the whole window when there are too few
function rate(points, now) {
  const recent = points.filter(([t]) => t >= now - 3 * HOUR);
  const [use, basis] = recent.length >= 2 && recent.at(-1)[0] - recent[0][0] >= 20 * 60000 ? [recent, 'the last 3 hours'] : [points, 'this window'];
  if (use.length < 2) return null;
  const [t0, v0] = use[0];
  const [t1, v1] = use.at(-1);
  if (t1 - t0 < 10 * 60000) return null;
  return { perHour: ((v1 - v0) / (t1 - t0)) * HOUR, basis };
}

// When the limit runs out at the current pace, if before it resets
function project(points, used, resetsAt, now) {
  const r = rate(points, now);
  if (!r) return { points, perHour: null };
  const runOutAt = r.perHour > 0 ? now + ((100 - used) / r.perHour) * HOUR : null;
  return { points, perHour: r.perHour, basis: r.basis, runOutAt: runOutAt && (!resetsAt || runOutAt < resetsAt) ? runOutAt : null };
}

export function forecast(history, fiveHour, sevenDay, now = Date.now()) {
  const out = {};
  if (sevenDay?.resetsAt) {
    const start = sevenDay.resetsAt - 7 * 24 * HOUR;
    const points = history.filter((s) => s.t >= start && s.week != null).map((s) => [s.t, s.week]);
    out.week = project(points, sevenDay.used, sevenDay.resetsAt, now);
  }
  if (fiveHour?.resetsAt) {
    const start = fiveHour.resetsAt - 5 * HOUR;
    const points = history.filter((s) => s.t >= start && s.five != null).map((s) => [s.t, s.five]);
    out.fiveHour = project(points, fiveHour.used, fiveHour.resetsAt, now);
  }
  return out;
}
