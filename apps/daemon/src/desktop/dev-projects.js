import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Projects under the work folders: git repositories (for the Git card) and folders with a package.json and
// scripts (for adding a dev server). Walks a few levels deep and skips dependency and build folders.
const ROOTS = ['Desktop/Work', 'Desktop/Personal'].map((p) => path.join(os.homedir(), p));
const DEPTH = 5;
const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'target', 'coverage', 'venv', '__pycache__']);
const CACHE_MS = 5 * 60_000;

function scripts(dir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const names = Object.keys(pkg.scripts ?? {});
    return names.length ? names : null;
  } catch {
    return null;
  }
}

function walk(dir, depth, repo, found) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const isRepo = entries.some((e) => e.name === '.git');
  const owner = isRepo ? dir : repo;
  const list = scripts(dir);
  if (isRepo || list) {
    const name = owner && owner !== dir ? `${path.basename(owner)}/${path.relative(owner, dir)}` : path.basename(dir);
    found.push({ path: dir, name, repo: isRepo, scripts: list ?? [] });
  }
  if (depth === 0) return;
  for (const e of entries) {
    if (e.isDirectory() && !e.name.startsWith('.') && !SKIP.has(e.name)) walk(path.join(dir, e.name), depth - 1, owner, found);
  }
}

let cache = { at: 0, list: [] };
export function findProjects({ fresh = false } = {}) {
  if (fresh || Date.now() - cache.at > CACHE_MS) {
    const found = [];
    for (const root of ROOTS) walk(root, DEPTH, null, found);
    cache = { at: Date.now(), list: found };
  }
  return cache.list;
}

// The command that runs a package.json script, with the package manager the project's lockfile points to
export function scriptCommand(dir, script) {
  const has = (f) => fs.existsSync(path.join(dir, f));
  if (has('pnpm-lock.yaml')) return `pnpm run ${script}`;
  if (has('yarn.lock')) return `yarn run ${script}`;
  if (has('bun.lockb') || has('bun.lock')) return `bun run ${script}`;
  return `npm run ${script}`;
}
