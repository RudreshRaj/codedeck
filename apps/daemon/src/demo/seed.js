import fs from 'node:fs';
import { config } from '../config.js';
import { saveEvent, saveTodo, setTodoDone } from '../providers/planner.js';
import { addTask, editTask, setNote, startSession, focus } from '../providers/focus.js';
import { setFeed } from '../providers/feeds.js';
import { settings } from '../providers/settings.js';
import * as D from './data.js';

const pad = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const day = (offset) => local(new Date(Date.now() + offset * 86_400_000)).slice(0, 10);

// The demo folder's events and to-dos, a focus session under way and a few feeds
export function seed() {
  fs.mkdirSync(config.dir, { recursive: true, mode: 0o700 });

  for (const e of D.PLANNER_EVENTS) {
    const quarter = 15 * 60_000;
    const start = new Date(Math.round((Date.now() + e.in * 3600_000) / quarter) * quarter);
    saveEvent({ title: e.title, start: local(start), end: local(new Date(start.getTime() + e.minutes * 60_000)), where: e.where });
  }
  for (const t of D.PLANNER_TODOS) {
    const todo = saveTodo({ text: t.text, due: t.due === null ? null : day(t.due) });
    if (t.done) setTodoDone(todo.id, true);
  }

  startSession({ goal: D.FOCUS.goal, deep: D.FOCUS.minutes, short: 5, blocks: 2 });
  focus.update((s) => {
    s.session.block.startedAt = Date.now() - D.FOCUS.startedMinutesAgo * 60_000;
    return s;
  });
  for (const t of D.FOCUS.tasks) {
    const task = addTask(t.text);
    if (t.done) editTask(task.id, { done: true });
  }
  setNote(D.FOCUS.note);

  D.FEEDS.forEach(setFeed);
  settings.update((s) => ({ ...s, palette: 'laptop', night: { ...s.night, on: false }, location: { lat: 12.97, lon: 77.59, name: 'Bengaluru' } }));
}
