#!/usr/bin/env node
// Claude Code runs this as its status line. It keeps the session's latest status (plan limits, context use,
// model) for CodeDeck, and prints a short line for the terminal.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const home = process.env.CODEDECK_DIR || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'codedeck');
const dir = path.join(home, 'status');
const history = path.join(home, 'limits-history.jsonl');

// One line per change of the plan's limits, so the deck can tell how fast they are being used
function record(limits) {
  const sample = { five: limits.five_hour?.used_percentage ?? null, week: limits.seven_day?.used_percentage ?? null };
  if (sample.five == null && sample.week == null) return;
  let last = null;
  try {
    const fd = fs.openSync(history, 'r');
    const size = fs.fstatSync(fd).size;
    const buf = Buffer.alloc(Math.min(size, 300));
    fs.readSync(fd, buf, 0, buf.length, size - buf.length);
    fs.closeSync(fd);
    last = JSON.parse(buf.toString().trim().split('\n').pop());
  } catch {}
  if (last && last.five === sample.five && last.week === sample.week) return;
  fs.appendFileSync(history, JSON.stringify({ t: Date.now(), ...sample, weekResets: limits.seven_day?.resets_at ?? null }) + '\n', { mode: 0o600 });
}

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let s;
  try {
    s = JSON.parse(input);
  } catch {
    return;
  }
  if (/^[\w-]+$/.test(s.session_id ?? '')) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const file = path.join(dir, `${s.session_id}.json`);
      fs.writeFileSync(`${file}.tmp`, JSON.stringify({ ...s, savedAt: Date.now() }));
      fs.renameSync(`${file}.tmp`, file);
      if (s.rate_limits) record(s.rate_limits);
    } catch {}
  }
  const pct = (n) => `${Math.round(n)}%`;
  const parts = [s.model?.display_name];
  if (s.rate_limits?.five_hour) parts.push(`5h ${pct(s.rate_limits.five_hour.used_percentage)}`);
  if (s.rate_limits?.seven_day) parts.push(`week ${pct(s.rate_limits.seven_day.used_percentage)}`);
  if (s.context_window?.used_percentage != null) parts.push(`context ${pct(s.context_window.used_percentage)}`);
  process.stdout.write(parts.filter(Boolean).join(' · '));
});
