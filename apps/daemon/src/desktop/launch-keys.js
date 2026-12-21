import crypto from 'node:crypto';
import { findApp } from './apps.js';
import { cleanCombo } from './launch-combo.js';
import { CONTROLS, OLD_NAMES } from './launch-controls.js';

// The Launch page's keys as stored in launcher.json:
//   { version: 2, pages: [{ id, title, icon, keys: [key] }] }
// A key is { id, type, label?, icon?, tone? } plus what it does:
//   app { app }  url { url }  dev { port }  combo { combo }  control { control }  macro { steps }  folder { keys }
//   command { command }: only written by hand in the file, never from the deck.
// A macro step is { app } | { url } | { combo } | { control, on? } | { wait } (seconds).
export const MAX_KEYS = 24; // a 6 x 4 grid
export const MAX_FOLDER_KEYS = MAX_KEYS - 1; // one cell is the way back
const MAX_PAGES = 8;
const MAX_STEPS = 10;

export const GLYPHS = [
  'keys', 'globe', 'code', 'term', 'folder', 'bubble', 'game', 'rec', 'cone', 'music', 'mail', 'note', 'link', 'pr',
  'cal', 'book', 'server', 'flask', 'pull', 'coffee', 'kbd', 'shot', 'lock', 'mic', 'dnd', 'sun', 'moon', 'bell',
  'vol', 'play', 'laptop', 'monitor', 'wifi', 'power', 'refresh', 'spark', 'search', 'file', 'clock', 'users',
  'trend', 'chat', 'target', 'layers', 'cpu', 'headph', 'home', 'pencil', 'hash', 'disk', 'net', 'branch', 'gauge',
];
export const TONES = ['accent', 'accent-2', 'accent-soft', 'ok', 'warn', 'danger', 'subtext1'];

export const newId = () => crypto.randomBytes(4).toString('hex');

const text = (v, max, what) => {
  const s = String(v ?? '').trim();
  if (!s || s.length > max) throw new Error(`${what} must be 1 to ${max} characters`);
  return s;
};

function cleanUrl(v) {
  let url;
  try {
    url = new URL(String(v).trim());
  } catch {
    throw new Error('That is not a web address');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.href.length > 2000) throw new Error('Only http and https links can be opened');
  return url.href;
}

const cleanPort = (v) => {
  const port = Number(v);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('A port is a number from 1 to 65535');
  return port;
};

const cleanApp = (v) => {
  if (typeof v !== 'string' || !findApp(v)) throw new Error('That app is not installed');
  return v;
};

const cleanControl = (v) => {
  if (!Object.hasOwn(CONTROLS, v)) throw new Error('Unknown laptop control');
  return v;
};

function cleanStep(step) {
  if (step?.app !== undefined) return { app: cleanApp(step.app) };
  if (step?.url !== undefined) return { url: cleanUrl(step.url) };
  if (step?.combo !== undefined) return { combo: cleanCombo(step.combo) };
  if (step?.control !== undefined) {
    const control = cleanControl(step.control);
    return typeof step.on === 'boolean' && CONTROLS[control].set ? { control, on: step.on } : { control };
  }
  if (step?.wait !== undefined) {
    const wait = Number(step.wait);
    if (!(wait >= 0.5 && wait <= 10)) throw new Error('A wait is 0.5 to 10 seconds');
    return { wait };
  }
  throw new Error('Unknown macro step');
}

// A key as the deck sent it (new or edited), checked field by field. Hand-written command keys keep their command
// but the deck can never set one.
export function cleanKey(input, { inFolder = false, id = newId(), command } = {}) {
  if (!input || typeof input !== 'object') throw new Error('No key given');
  const key = { id, type: input.type };
  if (input.label !== undefined && input.label !== '') key.label = text(input.label, 24, 'A name');
  if (input.icon !== undefined && input.icon !== null) {
    if (!GLYPHS.includes(input.icon)) throw new Error('Unknown icon');
    key.icon = input.icon;
  }
  if (input.tone !== undefined && input.tone !== null) {
    if (!TONES.includes(input.tone)) throw new Error('Unknown colour');
    key.tone = input.tone;
  }
  switch (key.type) {
    case 'app':
      return { ...key, app: cleanApp(input.app) };
    case 'url':
      return { ...key, url: cleanUrl(input.url) };
    case 'dev':
      return { ...key, port: cleanPort(input.port) };
    case 'combo':
      return { ...key, combo: cleanCombo(input.combo) };
    case 'control':
      return { ...key, control: cleanControl(input.control) };
    case 'macro': {
      const steps = Array.isArray(input.steps) ? input.steps : [];
      if (!steps.length || steps.length > MAX_STEPS) throw new Error(`A macro has 1 to ${MAX_STEPS} steps`);
      return { ...key, label: key.label ?? 'Macro', steps: steps.map(cleanStep) };
    }
    case 'folder':
      if (inFolder) throw new Error('A folder cannot hold another folder');
      return { ...key, label: key.label ?? 'Folder', keys: [] };
    case 'command':
      if (!command) throw new Error('Commands are added in the launcher file on the laptop');
      return { ...key, command };
    default:
      throw new Error('Unknown kind of key');
  }
}

const cleanPageTitle = (v) => text(v, 16, 'A page name');

function newPage(title, keys = [], icon = 'keys') {
  return { id: newId(), title: cleanPageTitle(title), icon, keys };
}

export function checkRoom(list, inFolder) {
  if (list.length >= (inFolder ? MAX_FOLDER_KEYS : MAX_KEYS)) throw new Error(inFolder ? 'This folder is full' : 'This page is full');
}

function checkPageRoom(doc) {
  if (doc.pages.length >= MAX_PAGES) throw new Error(`Up to ${MAX_PAGES} pages`);
}

// Where a key sits: the list holding it, its place, and the folder around it if any
export function findKey(doc, id) {
  for (const page of doc.pages) {
    for (const [index, key] of page.keys.entries()) {
      if (key.id === id) return { list: page.keys, index, key, page, folder: null };
      if (key.type !== 'folder') continue;
      const inner = key.keys.findIndex((k) => k.id === id);
      if (inner >= 0) return { list: key.keys, index: inner, key: key.keys[inner], page, folder: key };
    }
  }
  throw new Error('That key is gone');
}

// The list a key can be put in: a page, or a folder on it
export function findList(doc, pageId, folderId) {
  const page = doc.pages.find((p) => p.id === pageId);
  if (!page) throw new Error('That page is gone');
  if (!folderId) return { list: page.keys, inFolder: false };
  const folder = page.keys.find((k) => k.id === folderId && k.type === 'folder');
  if (!folder) throw new Error('That folder is gone');
  return { list: folder.keys, inFolder: true };
}

// Page edits from the deck: add, rename, move and remove pages. Returns the changed document.
export function editPage(doc, msg) {
  const index = doc.pages.findIndex((p) => p.id === msg.page);
  if (msg.action === 'addPage') {
    checkPageRoom(doc);
    doc.pages.push(newPage(msg.title, [], GLYPHS.includes(msg.icon) ? msg.icon : 'keys'));
    return doc;
  }
  if (index < 0) throw new Error('That page is gone');
  const page = doc.pages[index];
  switch (msg.action) {
    case 'renamePage':
      page.title = cleanPageTitle(msg.title);
      if (msg.icon !== undefined) {
        if (!GLYPHS.includes(msg.icon)) throw new Error('Unknown icon');
        page.icon = msg.icon;
      }
      return doc;
    case 'movePage': {
      const to = index + (msg.by === -1 ? -1 : 1);
      if (to >= 0 && to < doc.pages.length) [doc.pages[index], doc.pages[to]] = [doc.pages[to], doc.pages[index]];
      return doc;
    }
    case 'removePage':
      if (doc.pages.length === 1) throw new Error('The last page stays');
      doc.pages.splice(index, 1);
      return doc;
    default:
      throw new Error(`Unknown action ${msg.action}`);
  }
}

// ---- first run and older files ----

const STARTER_APPS = [
  'google-chrome', 'com.microsoft.VSCode', 'kitty', 'org.gnome.Nautilus', 'whatsapp-linux-app_whatsapp-linux-app',
  'discord', 'teams-for-linux_teams-for-linux', 'com.obsproject.Studio', 'vlc', 'org.gnome.Calculator',
];

function starterMacros() {
  const teams = STARTER_APPS.find((id) => id.startsWith('teams') && findApp(id));
  const standUp = [...(teams ? [{ app: teams }] : []), { control: 'mic', on: false }, { control: 'dnd', on: true }, { control: 'pause' }];
  const keys = [
    { id: newId(), type: 'combo', label: 'Reopen tab', combo: ['ctrl', 'shift', 't'] },
    { id: newId(), type: 'combo', label: 'Close tab', combo: ['ctrl', 'w'] },
    { id: newId(), type: 'control', control: 'window-left' },
    { id: newId(), type: 'control', control: 'window-right' },
    { id: newId(), type: 'control', control: 'fullscreen' },
    { id: newId(), type: 'macro', label: 'Stand-up mode', icon: 'coffee', tone: 'accent-soft', steps: standUp },
  ];
  return newPage('Macros', keys, 'kbd');
}

export function starter() {
  const apps = STARTER_APPS.filter(findApp).map((app) => ({ id: newId(), type: 'app', app }));
  return { version: 2, pages: [newPage('Main', apps), starterMacros()] };
}

// Version 1 had sections of buttons: { app } | { action } | { url } | { command }, each with an optional label
function fromButton(b) {
  const base = { id: newId(), ...(b.label ? { label: String(b.label).slice(0, 24) } : {}) };
  if (b.app) return { ...base, type: 'app', app: b.app };
  if (b.action) {
    const control = OLD_NAMES[b.action] ?? b.action;
    return Object.hasOwn(CONTROLS, control) ? { ...base, type: 'control', control } : null;
  }
  if (b.url) {
    try {
      return { ...base, type: 'url', url: cleanUrl(b.url) };
    } catch {
      return null;
    }
  }
  if (b.command) return { ...base, type: 'command', command: String(b.command) };
  return null;
}

export function migrate(old) {
  const pages = (old.sections ?? []).slice(0, MAX_PAGES - 1).map((s) => {
    const keys = (s.buttons ?? []).map(fromButton).filter(Boolean).slice(0, MAX_KEYS);
    return newPage(String(s.title || 'Keys').slice(0, 16), keys, /control/i.test(s.title ?? '') ? 'laptop' : 'keys');
  });
  const hasMacros = pages.some((p) => p.keys.some((k) => ['combo', 'macro'].includes(k.type)));
  if (!hasMacros) pages.push(starterMacros());
  return { version: 2, pages };
}
