import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { hyprctl, run } from './hypr.js';

const dispatch = (expr) => hyprctl('dispatch', expr);

// Laptop controls for the Launch page: the controls card, control keys and macro steps. A control with `read`
// has an on/off state; one with `set` can be switched to a given state (a macro step "mic on").
const scripts = path.join(os.homedir(), '.config/hypr/scripts');

const exec = (file, args) =>
  new Promise((resolve) => execFile(file, args, { timeout: 3000 }, (err, stdout) => resolve(err ? null : stdout.trim())));

const isMuted = async (node) => (await exec('wpctl', ['get-volume', node]))?.includes('MUTED') ?? null;
const setMuted = (node, on) => exec('wpctl', ['set-mute', node, on ? '1' : '0']);

export const CONTROLS = {
  screenshot: { label: 'Screenshot', glyph: 'shot', press: () => run(`${scripts}/screenshot.sh full`) },
  lock: { label: 'Lock', glyph: 'lock', press: () => run('loginctl lock-session') },
  mute: {
    label: 'Mute',
    glyph: 'volx',
    press: () => run(`${scripts}/osd.sh mute`),
    read: () => isMuted('@DEFAULT_AUDIO_SINK@'),
    set: (on) => setMuted('@DEFAULT_AUDIO_SINK@', on),
  },
  mic: {
    label: 'Mute mic',
    glyph: 'micoff',
    press: () => run(`${scripts}/osd.sh mic`),
    read: () => isMuted('@DEFAULT_AUDIO_SOURCE@'),
    set: (on) => setMuted('@DEFAULT_AUDIO_SOURCE@', on),
  },
  dnd: {
    label: 'Do not disturb',
    glyph: 'dnd',
    press: () => exec('swaync-client', ['-d', '-sw']),
    read: async () => {
      const out = await exec('swaync-client', ['-D', '-sw']);
      return out === null ? null : out === 'true';
    },
    set: (on) => exec('swaync-client', [on ? '-dn' : '-df', '-sw']),
  },
  night: {
    label: 'Night light',
    glyph: 'sun',
    // The script also shows a note on the laptop; it switches between 4000 K and no tint
    press: () => run(`${scripts}/nightlight.sh`),
    read: async () => {
      const out = (await hyprctl('hyprsunset', 'identity', 'get').catch(() => '')).trim();
      return out === 'false' ? true : out === 'true' ? false : null;
    },
    set: (on) => (on ? hyprctl('hyprsunset', 'temperature', '4000') : hyprctl('hyprsunset', 'identity')),
  },
  'play-pause': { label: 'Play / pause', glyph: 'play', press: () => exec('playerctl', ['play-pause']) },
  pause: { label: 'Pause music', glyph: 'pause', press: () => exec('playerctl', ['pause']) },
  next: { label: 'Next track', glyph: 'next', press: () => exec('playerctl', ['next']) },
  previous: { label: 'Previous track', glyph: 'prev', press: () => exec('playerctl', ['previous']) },
  'volume-up': { label: 'Volume +', glyph: 'vol', press: () => run(`${scripts}/osd.sh volume-up`) },
  'volume-down': { label: 'Volume −', glyph: 'vol', press: () => run(`${scripts}/osd.sh volume-down`) },
  // Hyprland ignores its own shortcuts when they come from a virtual keyboard (wtype), so window moves are
  // dispatched directly
  'window-left': { label: 'Window left', glyph: 'chevl', press: () => dispatch('hl.dsp.window.move({ direction = "left" })') },
  'window-right': { label: 'Window right', glyph: 'chev', press: () => dispatch('hl.dsp.window.move({ direction = "right" })') },
  fullscreen: { label: 'Fullscreen', glyph: 'monitor', press: () => dispatch('hl.dsp.window.fullscreen()') },
  float: { label: 'Float window', glyph: 'layers', press: () => dispatch('hl.dsp.window.float({ action = "toggle" })') },
  notifications: { label: 'Notifications', glyph: 'bell', press: () => exec('swaync-client', ['-t', '-sw']) },
};

// Older launcher files named some controls differently
export const OLD_NAMES = { 'screenshot-full': 'screenshot' };

// The card's toggles and what each is now; null when the laptop cannot say
export async function readControls() {
  const ids = Object.keys(CONTROLS).filter((id) => CONTROLS[id].read);
  const values = await Promise.all(ids.map((id) => CONTROLS[id].read()));
  return Object.fromEntries(ids.map((id, i) => [id, values[i]]));
}

export async function outputName() {
  const out = await exec('wpctl', ['inspect', '@DEFAULT_AUDIO_SINK@']);
  return /node\.description = "([^"]*)"/.exec(out ?? '')?.[1] ?? null;
}

// on: true or false to switch to that state, undefined to toggle
export async function runControl(id, on) {
  const control = CONTROLS[id];
  if (on === undefined || !control.set) await control.press();
  else await control.set(on);
}
