import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { config } from './config.js';

// A JSON document in the CodeDeck folder. Reads once, writes atomically, and notices when something else
// (the CLI, an editor, Claude) changes the file, so every open deck sees the same data.
const stores = new Map();

export function store(name, initial) {
  if (stores.has(name)) return stores.get(name);
  const file = path.join(config.dir, `${name}.json`);
  const events = new EventEmitter();
  let value = load();

  function load() {
    try {
      return { ...structuredClone(initial), ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    } catch {
      return structuredClone(initial);
    }
  }

  function save(next) {
    value = next;
    fs.mkdirSync(config.dir, { recursive: true, mode: 0o700 });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(tmp, file);
    events.emit('change', value);
    return value;
  }

  let timer = null;
  try {
    fs.mkdirSync(config.dir, { recursive: true, mode: 0o700 });
    fs.watch(config.dir, (_, changed) => {
      if (changed !== `${name}.json`) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Our own writes come back here too; only a different document is news
        const next = load();
        if (JSON.stringify(next) === JSON.stringify(value)) return;
        value = next;
        events.emit('change', value);
      }, 150);
    });
  } catch {}

  const s = {
    get: () => value,
    // fn receives a copy and returns the next value
    update: (fn) => save(fn(structuredClone(value))),
    on: (fn) => {
      events.on('change', fn);
      return () => events.off('change', fn);
    },
  };
  stores.set(name, s);
  return s;
}

// A provider that publishes a store as it is, and refreshes the deck when the file changes
export function storeTopic(out, s, view = (v) => v) {
  out.set(view(s.get()));
  return s.on((v) => out.set(view(v)));
}
