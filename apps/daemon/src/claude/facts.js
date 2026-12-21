import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

// Facts that help decide on a permission request: where it runs, the git branch, and for a push, what it sends
const git = (cwd, ...args) =>
  new Promise((resolve) => execFile('git', ['-C', cwd, ...args], { timeout: 3000 }, (err, out) => resolve(err ? null : out.trim())));

export const tilde = (p) => (p?.startsWith(os.homedir()) ? `~${p.slice(os.homedir().length)}` : p);

export async function factsFor(card) {
  const cwd = card.cwd;
  if (!cwd) return [];
  const facts = [['Folder', tilde(cwd)]];
  const branch = await git(cwd, 'branch', '--show-current');
  if (!branch) return facts;

  const upstream = await git(cwd, 'rev-parse', '--abbrev-ref', '@{u}');
  // A branch with no upstream yet is compared with the default branch, which is what a first push sends
  const base = upstream ?? (await git(cwd, 'rev-parse', '--abbrev-ref', 'origin/HEAD'));
  const ahead = base ? Number(await git(cwd, 'rev-list', '--count', `${base}..HEAD`)) : null;
  facts.push(['Branch', ahead ? `${branch} · ${ahead} commit${ahead === 1 ? '' : 's'} ahead` : branch]);

  const command = card.detail?.command ?? '';
  if (card.tool === 'Bash' && /\bgit\s+push\b/.test(command) && base && ahead) {
    const log = await git(cwd, 'log', '--format=%h %s', '-n', '5', `${base}..HEAD`);
    if (log) facts.push(['Commits', log]);
    facts.push(['Effect', upstream ? `Updates ${upstream}` : 'Creates the branch on the remote. Nothing is merged.']);
  }
  return facts;
}

// What "Always allow" would add, in words: the first rule Claude Code itself suggests
export function describeSuggestion(suggestion, cwd) {
  const rule = suggestion?.rules?.[0];
  if (!rule) return suggestion?.type === 'setMode' ? `switch to ${suggestion.mode}` : null;
  const where = path.basename(cwd ?? '');
  const content = rule.ruleContent?.replace(/:\*$/, '').replace(/\*\*?$/, '').trim();
  return `${content ? `${content}` : rule.toolName}${where ? ` in ${where}` : ''}`;
}
