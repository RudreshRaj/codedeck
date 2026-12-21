import fs from 'node:fs';
import path from 'node:path';
import { registryDir } from './paths.js';

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

// Claude Code keeps one file per running session: pid, session id, folder, status, tmux pane
export function liveSessions() {
  let files = [];
  try {
    files = fs.readdirSync(registryDir).filter((f) => /^\d+\.json$/.test(f));
  } catch {
    return [];
  }
  const out = [];
  for (const f of files) {
    try {
      const r = JSON.parse(fs.readFileSync(path.join(registryDir, f), 'utf8'));
      if (r.sessionId && alive(r.pid)) out.push(r);
    } catch {}
  }
  return out;
}
