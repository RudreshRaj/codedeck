import { execFile, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { config } from '../config.js';

// The laptop's do not disturb, which is swaync's. While subscribed, swaync-client prints one JSON line per change:
// { count, dnd, visible, inhibited }. One subscription is shared and kept for the life of the service, so the count
// at the moment do not disturb went on is remembered and "held" can be told honestly.
const events = new EventEmitter();
let state = null; // until swaync-client first answers
let baseline = null;
let child = null;

function update(line) {
  let s;
  try {
    s = JSON.parse(line);
  } catch {
    return;
  }
  if (!s.dnd) baseline = null;
  else baseline = Math.min(baseline ?? s.count, s.count);
  state = { available: true, on: Boolean(s.dnd), held: s.dnd ? s.count - baseline : 0 };
  events.emit('change', state);
}

function subscribe() {
  child = spawn('swaync-client', ['--subscribe', '--skip-wait'], { stdio: ['ignore', 'pipe', 'ignore'] });
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.forEach(update);
  });
  child.on('error', () => {});
  // swaync restarts with the desktop; follow it
  child.on('close', () => {
    state = { available: false, on: false, held: 0 };
    events.emit('change', state);
    setTimeout(subscribe, 5000).unref();
  });
}

export function onDnd(fn) {
  if (config.demo) {
    state ??= { available: true, on: false, held: 0 };
  } else if (!child) subscribe();
  if (state) fn(state);
  events.on('change', fn);
  return () => events.off('change', fn);
}

export function setDnd(on) {
  // The demo has a pretend switch, so it never silences this laptop
  if (config.demo) {
    state = { available: true, on, held: 0 };
    events.emit('change', state);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) =>
    execFile('swaync-client', [on ? '--dnd-on' : '--dnd-off', '--skip-wait'], { timeout: 5000 }, (err) =>
      err ? reject(new Error('The laptop notifications did not answer')) : resolve(),
    ),
  );
}
