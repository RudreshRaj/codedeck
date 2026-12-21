import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Branch, changed files and ahead/behind for a repository. Status never takes git's index lock, so it cannot
// get in the way of git commands the user is running.
const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' };

function git(dir, args, timeout = 10_000) {
  return new Promise((resolve, reject) =>
    execFile('git', ['-C', dir, ...args], { env, timeout, maxBuffer: 4 * 1024 * 1024 }, (err, out, errOut) =>
      err ? reject(new Error(errOut.trim().split('\n').pop() || err.message)) : resolve(out),
    ),
  );
}

function lastTouched(dir) {
  try {
    return fs.statSync(path.join(dir, '.git', 'index')).mtimeMs;
  } catch {
    return 0;
  }
}

export async function repoStatus(dir) {
  const out = await git(dir, ['status', '--porcelain=v2', '--branch']);
  const repo = { path: dir, name: path.basename(dir), branch: null, ahead: 0, behind: 0, upstream: false, added: 0, modified: 0, deleted: 0, touched: lastTouched(dir) };
  for (const line of out.split('\n')) {
    if (line.startsWith('# branch.head ')) repo.branch = line.slice(14);
    else if (line.startsWith('# branch.ab ')) {
      const [, a, b] = /\+(\d+) -(\d+)/.exec(line);
      Object.assign(repo, { ahead: Number(a), behind: Number(b), upstream: true });
    } else if (line.startsWith('? ')) repo.added++;
    else if (/^[12u] /.test(line)) {
      const xy = line.slice(2, 4);
      if (xy.includes('D')) repo.deleted++;
      else if (xy.includes('A')) repo.added++;
      else repo.modified++;
    }
  }
  return repo;
}

export const fetchRepo = (dir) => git(dir, ['fetch', '--quiet'], 60_000);
