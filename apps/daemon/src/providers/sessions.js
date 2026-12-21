import fs from 'node:fs';
import path from 'node:path';
import { liveSessions } from '../claude/registry.js';
import { projectDirs, projectsDir, registryDir } from '../claude/paths.js';
import { readHead, readTail } from '../claude/files.js';
import { summarize } from '../claude/transcript.js';
import { approvals, sessionsWaiting } from '../claude/approvals.js';

const RECENT_DAYS = 7;
const MAX_SESSIONS = 40;
const summaries = new Map(); // file -> { size, meta }

function where(live, entrypoint) {
  if (live?.tmux) return 'tmux';
  if (entrypoint === 'claude-vscode') return 'vscode';
  if (live?.kind === 'background' || live?.kind === 'bg') return 'background';
  return 'terminal';
}

function summaryOf(file, size) {
  const cached = summaries.get(file);
  if (cached?.size === size) return cached.meta;
  const meta = summarize(readHead(file, 64 * 1024), readTail(file, 256 * 1024).text);
  summaries.set(file, { size, meta });
  return meta;
}

function collect() {
  const since = Date.now() - RECENT_DAYS * 24 * 3600 * 1000;
  const live = new Map(liveSessions().map((r) => [r.sessionId, r]));
  const waiting = sessionsWaiting();
  const files = [];
  for (const dir of projectDirs()) {
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.jsonl')) continue;
      const file = path.join(dir, name);
      const stat = fs.statSync(file);
      const id = name.slice(0, -6);
      if (stat.mtimeMs >= since || live.has(id)) files.push({ id, file, stat });
    }
  }
  files.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);

  const sessions = files.slice(0, MAX_SESSIONS).map(({ id, file, stat }) => {
    const meta = summaryOf(file, stat.size);
    const reg = live.get(id);
    const cwd = reg?.cwd ?? meta.cwd;
    return {
      id,
      title: (reg?.nameSource !== 'derived' && reg?.name) || meta.title || meta.firstPrompt || meta.lastPrompt || 'Untitled session',
      project: cwd ? path.basename(cwd) : 'Unknown',
      cwd,
      updatedAt: Math.max(stat.mtimeMs, reg?.statusUpdatedAt ?? 0),
      live: Boolean(reg),
      status: waiting.has(id) ? 'approval' : reg ? reg.status ?? 'idle' : 'ended',
      where: where(reg, reg?.entrypoint === 'cli' ? 'cli' : meta.entrypoint),
      tmux: reg?.tmux ?? null,
      branch: meta.branch,
      model: meta.model,
    };
  });

  // Running sessions whose transcript is not written yet
  for (const reg of live.values()) {
    if (sessions.some((s) => s.id === reg.sessionId)) continue;
    sessions.unshift({
      id: reg.sessionId,
      title: reg.name || 'New session',
      project: path.basename(reg.cwd ?? ''),
      cwd: reg.cwd,
      updatedAt: reg.statusUpdatedAt ?? reg.startedAt,
      live: true,
      status: waiting.has(reg.sessionId) ? 'approval' : reg.status ?? 'idle',
      where: where(reg, reg.entrypoint),
      tmux: reg.tmux ?? null,
      branch: null,
      model: null,
    });
  }
  return sessions;
}

// The list of recent and running Claude Code sessions, kept up to date while the deck shows it
export default {
  match: (topic) => topic === 'sessions',
  open(topic, out) {
    let last = '';
    let timer = null;
    const refresh = () => {
      timer = null;
      const sessions = collect();
      const json = JSON.stringify(sessions);
      if (json !== last) {
        last = json;
        out.set({ sessions });
      }
    };
    const soon = () => (timer ??= setTimeout(refresh, 700));
    refresh();
    const watchers = [registryDir, projectsDir].flatMap((dir) => {
      try {
        return [fs.watch(dir, { recursive: dir === projectsDir }, soon)];
      } catch {
        return [];
      }
    });
    // A session that crashes leaves its registry file behind; this notices it has ended
    const sweep = setInterval(soon, 10_000);
    approvals.on('change', refresh);
    return {
      close() {
        watchers.forEach((w) => w.close());
        clearInterval(sweep);
        clearTimeout(timer);
        approvals.off('change', refresh);
      },
    };
  },
};
