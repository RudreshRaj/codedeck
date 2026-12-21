import crypto from 'node:crypto';
import { store } from '../store.js';
import { onDnd, setDnd } from '../desktop/dnd.js';
import { find, text } from './planner.js';

// A focus session: a goal, a run of deep work blocks with short breaks between, its own small task list and
// note. Kept in focus.json with start times, not a ticking count, so the timer keeps going while no deck is open
// and after a restart. Starting a new session moves the old one, tasks and note included, into history.
const MIN = 60_000;
const HISTORY = 50;
export const focus = store('focus', { session: null, history: [] });

const newId = () => crypto.randomBytes(3).toString('hex');
const block = (kind, minutes) => ({ kind, minutes, startedAt: null, pausedAt: null, pausedMs: 0 });

export function remaining(b, now = Date.now()) {
  if (!b.startedAt) return b.minutes * MIN;
  const paused = b.pausedMs + (b.pausedAt ? now - b.pausedAt : 0);
  return b.minutes * MIN - (now - b.startedAt - paused);
}

const running = (b) => Boolean(b?.startedAt && !b.pausedAt);

function count(value, name, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  return n;
}

// Moves the session past its current block. The next one waits for play, so a break never starts unnoticed.
function advance(s) {
  const { kind } = s.block;
  if (kind === 'deep' && s.round >= s.plan.blocks) s.block = null;
  else if (kind === 'deep') s.block = block('break', s.plan.short);
  else {
    s.round += 1;
    s.block = block('deep', s.plan.deep);
  }
  s.dndWithBlock = false;
}

const blocksDone = (s) => (s.block?.kind === 'deep' ? s.round - 1 : s.round);

const archive = (s) => ({ goal: s.goal, startedAt: s.startedAt, endedAt: Date.now(), blocksDone: blocksDone(s), plan: s.plan, tasks: s.tasks, note: s.note });

// Runs fn on the current session and turns do not disturb off if fn ended the block it was tied to
function change(fn) {
  let release = false;
  focus.update((state) => {
    const s = state.session;
    if (!s) throw new Error('No focus session is running');
    const tied = s.dndWithBlock;
    fn(s, state);
    release = tied && !state.session?.dndWithBlock;
    return state;
  });
  if (release) setDnd(false).catch(() => {});
}

export function startSession({ goal = '', deep = 50, short = 5, blocks = 4 } = {}) {
  const plan = { deep: count(deep, 'Deep work minutes', 5, 180), short: count(short, 'Break minutes', 1, 60), blocks: count(blocks, 'Blocks', 1, 12) };
  const session = { id: newId(), goal: text(goal, 'The goal', 80), startedAt: Date.now(), plan, round: 1, block: { ...block('deep', plan.deep), startedAt: Date.now() }, tasks: [], note: '', dndWithBlock: false };
  const releasing = focus.get().session?.dndWithBlock;
  focus.update((state) => {
    if (state.session) state.history = [archive(state.session), ...state.history].slice(0, HISTORY);
    state.session = session;
    return state;
  });
  if (releasing) setDnd(false).catch(() => {});
  return session;
}

export const endSession = () =>
  change((s, state) => {
    state.history = [archive(s), ...state.history].slice(0, HISTORY);
    state.session = null;
  });

function playPause() {
  change((s) => {
    const b = s.block;
    if (!b) throw new Error('This session is done');
    const now = Date.now();
    if (!b.startedAt) b.startedAt = now;
    else if (b.pausedAt) {
      b.pausedMs += now - b.pausedAt;
      b.pausedAt = null;
    } else b.pausedAt = now;
  });
}

function extend(minutes) {
  const add = count(minutes, 'Minutes', 1, 60);
  change((s) => {
    if (!s.block) throw new Error('This session is done');
    s.block.minutes = Math.min(s.block.minutes + add, 240);
  });
}

const skip = () =>
  change((s) => {
    if (!s.block) throw new Error('This session is done');
    advance(s);
  });

export function addTask(value) {
  let task;
  change((s) => {
    if (s.tasks.length >= 40) throw new Error('The task list is full');
    task = { id: newId(), text: text(value, 'The task', 200, { required: true }), done: false };
    s.tasks.push(task);
  });
  return task;
}

export function editTask(id, patch) {
  let task;
  change((s) => {
    task = find(s.tasks, id);
    if (patch.text !== undefined) task.text = text(patch.text, 'The task', 200, { required: true });
    if (patch.done !== undefined) task.done = patch.done === true;
  });
  return task;
}

export const deleteTask = (id) =>
  change((s) => {
    const task = find(s.tasks, id);
    s.tasks = s.tasks.filter((t) => t !== task);
  });

export const setNote = (value) => change((s) => (s.note = text(value, 'The note', 2000)));

// Turning do not disturb on during a running block ties it to that block: it goes off when the block ends
async function dnd(on) {
  await setDnd(on === true);
  const s = focus.get().session;
  if (s && s.dndWithBlock !== (on === true && running(s.block))) change((x) => (x.dndWithBlock = on === true && running(x.block)));
}

// Ends blocks on time, also while no deck is open
let timer = null;
function watchBlock({ session }) {
  clearTimeout(timer);
  if (!running(session?.block)) return;
  timer = setTimeout(() => {
    if (focus.get().session?.id === session.id && remaining(focus.get().session.block) <= 0) change(advance);
  }, Math.max(0, remaining(session.block)) + 50);
  timer.unref();
}
focus.on(watchBlock);
watchBlock(focus.get());

const ACTIONS = {
  start: (msg) => startSession(msg),
  end: () => endSession(),
  playPause: () => playPause(),
  extend: (msg) => extend(msg.minutes ?? 5),
  skip: () => skip(),
  dnd: (msg) => dnd(msg.on),
  'task.add': (msg) => addTask(msg.text),
  'task.edit': (msg) => editTask(msg.id, { text: msg.text, done: msg.done }),
  'task.delete': (msg) => deleteTask(msg.id),
  note: (msg) => setNote(msg.text),
};

// remainingMs is measured on the laptop when sent, so the deck's countdown does not depend on its own clock
function view(state, dndState) {
  const s = state.session;
  const session = s && { ...s, block: s.block && { ...s.block, remainingMs: remaining(s.block), running: running(s.block) } };
  return { session, dnd: dndState };
}

export default {
  match: (topic) => topic === 'focus',
  open(topic, out) {
    let dndState = null;
    const send = () => out.set(view(focus.get(), dndState));
    send();
    const stopDnd = onDnd((d) => {
      dndState = d;
      send();
    });
    const stopStore = focus.on(send);
    return {
      async action(msg) {
        const fn = ACTIONS[msg.action];
        if (!fn) throw new Error(`Unknown action ${msg.action}`);
        await fn(msg);
      },
      close() {
        stopDnd();
        stopStore();
      },
    };
  },
};
