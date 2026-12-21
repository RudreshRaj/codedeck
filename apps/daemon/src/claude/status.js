import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// What Claude Code last told its status line, per session (written by statusline.js)
export const statusDir = path.join(config.dir, 'status');

export function readStatuses() {
  let names = [];
  try {
    names = fs.readdirSync(statusDir).filter((n) => n.endsWith('.json'));
  } catch {
    return [];
  }
  return names
    .map((n) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(statusDir, n), 'utf8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function statusFor(sessionId) {
  try {
    return JSON.parse(fs.readFileSync(path.join(statusDir, `${sessionId}.json`), 'utf8'));
  } catch {
    return null;
  }
}

// Status files of sessions that ended long ago are only clutter
export function pruneStatuses(maxAgeMs = 8 * 24 * 3600 * 1000) {
  for (const s of readStatuses()) {
    if (Date.now() - s.savedAt > maxAgeMs) fs.rmSync(path.join(statusDir, `${s.session_id}.json`), { force: true });
  }
}
