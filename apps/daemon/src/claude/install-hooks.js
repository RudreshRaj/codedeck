import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { claudeDir } from './paths.js';
import { APPROVAL_WAIT_SEC } from './hooks.js';

// Adds CodeDeck's hooks to Claude Code's user settings, or takes them out again. Every other setting and hook
// is kept, and the file is backed up first. CodeDeck's entries are the ones whose command runs its hook.sh.

const script = fileURLToPath(new URL('../../hook.sh', import.meta.url));
const statusScript = fileURLToPath(new URL('../../statusline.js', import.meta.url));
const settingsFile = path.join(claudeDir, 'settings.json');
const ours = (entry) => entry.hooks?.some((h) => h.command?.includes(script));

const wanted = {
  PermissionRequest: { matcher: '*', hooks: [{ type: 'command', command: `CODEDECK_HOOK_WAIT=${APPROVAL_WAIT_SEC + 5} ${script} PermissionRequest`, timeout: APPROVAL_WAIT_SEC + 10 }] },
  PostToolUse: { matcher: '*', hooks: [{ type: 'command', command: `${script} PostToolUse`, async: true }] },
  UserPromptSubmit: { hooks: [{ type: 'command', command: `${script} UserPromptSubmit`, async: true }] },
  Stop: { hooks: [{ type: 'command', command: `${script} Stop`, async: true }] },
};

function read() {
  return JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
}

function write(settings) {
  fs.copyFileSync(settingsFile, `${settingsFile}.codedeck.bak`);
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + '\n');
}

function strip(settings) {
  for (const [event, entries] of Object.entries(settings.hooks ?? {})) {
    const kept = entries.filter((e) => !ours(e));
    if (kept.length) settings.hooks[event] = kept;
    else delete settings.hooks[event];
  }
  if (settings.hooks && !Object.keys(settings.hooks).length) delete settings.hooks;
  return settings;
}

// The status line is CodeDeck's only if its command runs statusline.js; one set by hand is left alone
const ownsStatusLine = (settings) => settings.statusLine?.command?.includes(statusScript);

export function installHooks() {
  const settings = strip(read());
  settings.hooks ??= {};
  for (const [event, entry] of Object.entries(wanted)) (settings.hooks[event] ??= []).push(entry);
  if (!settings.statusLine) settings.statusLine = { type: 'command', command: statusScript };
  write(settings);
  return settingsFile;
}

export function removeHooks() {
  const settings = strip(read());
  if (ownsStatusLine(settings)) delete settings.statusLine;
  write(settings);
  return settingsFile;
}

export function hooksInstalled() {
  const settings = read();
  const hooks = settings.hooks ?? {};
  const on = Object.keys(wanted).filter((event) => hooks[event]?.some(ours));
  return ownsStatusLine(settings) ? [...on, 'statusLine'] : on;
}
