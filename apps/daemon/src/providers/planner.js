import crypto from 'node:crypto';
import { store, storeTopic } from '../store.js';
import { run } from '../desktop/hypr.js';

// Calendar events and the to-do list, kept on the laptop in planner.json. The deck, the CLI and Claude all write
// through here. Times are local wall-clock strings ("2026-12-22T15:00"), so the file reads plainly and the deck
// shows the same hours as the laptop.
export const planner = store('planner', { events: [], todos: [] });

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const newId = () => crypto.randomBytes(3).toString('hex');

export function text(value, name, max, { required = false } = {}) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (required && !v) throw new Error(`${name} is empty`);
  if (v.length > max) throw new Error(`${name} is longer than ${max} characters`);
  return v;
}

// Also refuses dates that exist only by rolling over, like 2026-02-31
const validDate = (value) => DATE.test(value) && new Date(`${value}T00:00`).getDate() === Number(value.slice(8));

// "2026-12-22 15:00" or "2026-12-22T15:00" -> "2026-12-22T15:00"
export function dateTime(value, name) {
  const v = String(value ?? '').trim().replace(' ', 'T');
  if (!DATETIME.test(v) || !validDate(v.slice(0, 10)) || !(new Date(v).getHours() === Number(v.slice(11, 13)))) {
    throw new Error(`${name} must look like 2026-12-22 15:00`);
  }
  return v;
}

function due(value) {
  if (value == null || value === '') return null;
  if (!validDate(value)) throw new Error('The due date must look like 2026-12-24');
  return value;
}

// An id, or the start of one when only one item starts that way
export function find(list, id) {
  const key = String(id ?? '');
  const exact = list.find((x) => x.id === key);
  if (exact) return exact;
  const matches = key ? list.filter((x) => x.id.startsWith(key)) : [];
  if (matches.length !== 1) throw new Error(`No item with id ${key}`);
  return matches[0];
}

export const linkOf = (event) => (/^https?:\/\/\S+$/i.test(event.where ?? '') ? event.where : null);

// input: { id?, title, start, end, where?, notes? }; with an id, fields left undefined keep their value
export function saveEvent(input) {
  let saved;
  planner.update((p) => {
    const old = input.id ? find(p.events, input.id) : null;
    const pick = (key) => (input[key] === undefined && old ? old[key] : input[key]);
    saved = {
      id: old?.id ?? newId(),
      title: text(pick('title'), 'The title', 120, { required: true }),
      start: dateTime(pick('start'), 'The start'),
      end: dateTime(pick('end'), 'The end'),
      where: text(pick('where'), 'The place or link', 500),
      notes: text(pick('notes'), 'The notes', 2000),
    };
    if (new Date(saved.end) <= new Date(saved.start)) throw new Error('The event must end after it starts');
    p.events = [...p.events.filter((e) => e.id !== saved.id), saved].sort((a, b) => a.start.localeCompare(b.start));
    return p;
  });
  return saved;
}

export function deleteEvent(id) {
  planner.update((p) => {
    const event = find(p.events, id);
    p.events = p.events.filter((e) => e.id !== event.id);
    return p;
  });
}

// input: { id?, text, due? }; with an id, fields left undefined keep their value
export function saveTodo(input) {
  let saved;
  planner.update((p) => {
    const old = input.id ? find(p.todos, input.id) : null;
    const pick = (key) => (input[key] === undefined && old ? old[key] : input[key]);
    saved = {
      id: old?.id ?? newId(),
      text: text(pick('text'), 'The item', 200, { required: true }),
      due: due(pick('due')),
      done: old?.done ?? false,
      doneAt: old?.doneAt ?? null,
      createdAt: old?.createdAt ?? Date.now(),
    };
    p.todos = old ? p.todos.map((t) => (t.id === old.id ? saved : t)) : [...p.todos, saved];
    return p;
  });
  return saved;
}

export function setTodoDone(id, done) {
  let saved;
  planner.update((p) => {
    const todo = find(p.todos, id);
    saved = { ...todo, done, doneAt: done ? Date.now() : null };
    p.todos = p.todos.map((t) => (t.id === todo.id ? saved : t));
    return p;
  });
  return saved;
}

export function deleteTodo(id) {
  planner.update((p) => {
    const todo = find(p.todos, id);
    p.todos = p.todos.filter((t) => t.id !== todo.id);
    return p;
  });
}

export const clearDone = () => planner.update((p) => ({ ...p, todos: p.todos.filter((t) => !t.done) }));

// The link is only ever passed to xdg-open as one quoted argument
async function openLink(id) {
  const link = linkOf(find(planner.get().events, id));
  if (!link) throw new Error('This event has no link');
  await run(`xdg-open '${new URL(link).href.replace(/'/g, "'\\''")}'`);
}

const ACTIONS = {
  'event.save': (msg) => saveEvent(msg.event ?? {}),
  'event.delete': (msg) => deleteEvent(msg.id),
  'event.open': (msg) => openLink(msg.id),
  'todo.save': (msg) => saveTodo(msg.todo ?? {}),
  'todo.done': (msg) => setTodoDone(msg.id, msg.done === true),
  'todo.delete': (msg) => deleteTodo(msg.id),
  'todo.clearDone': () => clearDone(),
};

export default {
  match: (topic) => topic === 'planner',
  open(topic, out) {
    const stop = storeTopic(out, planner);
    return {
      async action(msg) {
        const fn = ACTIONS[msg.action];
        if (!fn) throw new Error(`Unknown action ${msg.action}`);
        await fn(msg);
      },
      close: stop,
    };
  },
};
