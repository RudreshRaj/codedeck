import { parseArgs } from 'node:util';
import qrcode from 'qrcode-terminal';
import { config, lanAddress } from './config.js';
import * as adb from './adb.js';
import { connectWifi } from './adb-wifi.js';
import { PAGE_IDS } from './providers/remote.js';
import { hooksInstalled, installHooks, removeHooks } from './claude/install-hooks.js';

const local = `http://127.0.0.1:${config.localPort}`;

async function call(method, route) {
  try {
    const res = await fetch(local + route, { method });
    return await res.json();
  } catch {
    console.error('CodeDeck is not running. Start it with: npm run daemon');
    process.exit(1);
  }
}

const [command, arg] = process.argv.slice(2);

// Brings a page up on the decks that are on screen; says so when none is
async function showOnDeck(page) {
  try {
    const res = await (await fetch(`${local}/deck/show:${page}`, { method: 'POST' })).json();
    if (res.error) console.error(`No page called ${page}. Pages: ${PAGE_IDS.join(', ')}`);
    else if (!res.decks) console.log('The deck is not on screen, so it was not switched.');
    return !res.error;
  } catch {
    console.log('CodeDeck is not running, so the deck was not switched.');
    return false;
  }
}

if (command === 'pair') {
  const { code, expiresInSec } = await call('POST', '/pair');
  const url = `http://${lanAddress()}:${config.setupPort}/?pair=${code}`;
  qrcode.generate(url, { small: true });
  console.log(`\nScan with the device's camera, or open:\n  ${url}\n`);
  console.log(`The code works once and expires in ${expiresInSec / 60} minutes.`);
} else if (command === 'connect') {
  // npm run connect [-- wifi]: link the adb device, open the deck on it and pair it
  if (!adb.adbAvailable()) {
    console.error('adb is not installed. Install it with: sudo apt install adb');
    process.exit(1);
  }
  let ready = adb.devices().filter((d) => d.state === 'device');
  if (!ready.length) {
    const waiting = adb.devices().find((d) => d.state === 'unauthorized');
    console.error(waiting ? 'Allow USB debugging on the device (tick "Always allow"), then run this again.' : 'No device found. Connect it with a USB cable and turn on USB debugging.');
    process.exit(1);
  }
  let device = ready[0];
  if (arg === 'wifi' && !device.serial.includes(':')) {
    const serial = adb.toWifi(device.serial);
    console.log(`Switched ${device.model} to Wi-Fi (${serial}). You can unplug the cable.`);
    device = { ...device, serial };
  }
  adb.reverse(device.serial, config.adbPort);
  const { code } = await call('POST', '/pair');
  adb.openUrl(device.serial, `http://localhost:${config.adbPort}/#pair=${code}`);
  console.log(`Opened CodeDeck on ${device.model}. It pairs by itself.`);
  console.log('Then in Chrome on the device: menu (⋮) › Install app.');
} else if (command === 'tablet') {
  // npm run tablet: find the tablet over Wi-Fi adb, link it and open the deck on it
  const ready = await connectWifi();
  if (!ready.length) {
    console.error('Tablet not found on the network.');
    console.error('- Wake the tablet and check it is on the same Wi-Fi, then run this again.');
    console.error('- If it restarted: on the tablet, Settings › Developer options › Wireless debugging, turn it on.');
    console.error('  First time only: tap "Pair device with pairing code" and run: adb pair <IP:port> <code>');
    process.exit(1);
  }
  for (const d of ready) {
    adb.reverse(d.serial, config.adbPort);
    adb.openDeck(d.serial, `http://localhost:${config.adbPort}/`);
    console.log(`Connected ${d.model} (${d.serial}) and opened CodeDeck.`);
  }
  process.exit(0);
} else if (command === 'hooks') {
  // npm run hooks [-- install | remove]
  if (arg === 'install') console.log(`Installed in ${installHooks()} (backup: settings.json.codedeck.bak). New and restarted sessions use them.`);
  else if (arg === 'remove') console.log(`Removed from ${removeHooks()}.`);
  else {
    const on = hooksInstalled();
    console.log(on.length ? `Installed: ${on.join(', ')}` : 'Not installed. Install with: npm run hooks -- install');
  }
} else if (command === 'devices') {
  if (arg === 'rename') {
    const [id, ...name] = process.argv.slice(4);
    const { renamed } = await call('PUT', `/devices/${id}/name/${encodeURIComponent(name.join(' '))}`);
    console.log(renamed ? 'Device renamed.' : 'No device with that id.');
  } else if (arg === 'revoke') {
    const id = process.argv[4];
    const { removed } = await call('DELETE', `/devices/${id}`);
    console.log(removed ? 'Device removed.' : 'No device with that id.');
  } else {
    const devices = await call('GET', '/devices');
    if (!devices.length) console.log('No paired devices.');
    for (const d of devices) console.log(`${d.id.slice(0, 8)}  ${d.name}  paired ${d.pairedAt.slice(0, 10)}  last seen ${d.lastSeen ?? 'never'}`);
    if (devices.length) console.log('\nRename: npm run devices -- rename <id> <name>\nUnpair: npm run devices -- revoke <id>');
  }
} else if (command === 'todo' || command === 'event' || command === 'focus') {
  // Planner and focus data; written through the same store as the service, so open decks update by themselves
  const planning = { todo: todoCommand, event: eventCommand, focus: focusCommand };
  try {
    await planning[command](arg, process.argv.slice(4));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
  // The stores watch their files; nothing else is left to wait for
  process.exit();
} else if (command === 'show') {
  process.exit((await showOnDeck(arg)) ? 0 : 1);
} else if (command === 'feed') {
  try {
    await feedCommand(arg, process.argv.slice(4));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
  process.exit();
} else {
  console.log('Usage: npm run pair | npm run devices [-- revoke <id>] | node src/cli.js todo|event|focus help');
}

// ---------- todo, event, focus: the planner from a terminal, and for Claude ----------
// The stores are imported only here: they watch their files, which would keep other commands from exiting.
// Function declarations, as the commands above run before this part of the module is evaluated.

function pad(n) {
  return String(n).padStart(2, '0');
}
function localDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function localDateTime(d) {
  return `${localDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function dayLabel(date) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function options(args, spec) {
  const { values, positionals } = parseArgs({ args, options: spec, allowPositionals: true });
  return { ...values, rest: positionals.join(' ') };
}

// today | tomorrow | none | 2026-12-24
function dueDate(value) {
  if (value === undefined) return undefined;
  if (value === 'none') return null;
  const d = new Date();
  if (value === 'today') return localDate(d);
  if (value === 'tomorrow') return localDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
  return value;
}

function todoLine(t) {
  return `${t.id}  [${t.done ? 'x' : ' '}] ${t.text}${t.due ? `  (due ${dayLabel(t.due)})` : ''}`;
}

async function todoCommand(sub, args) {
  const p = await import('./providers/planner.js');
  const o = options(args, { due: { type: 'string' }, text: { type: 'string' }, all: { type: 'boolean' } });
  if (sub === 'add') return console.log(`Added ${todoLine(p.saveTodo({ text: o.rest, due: dueDate(o.due) }))}`);
  if (sub === 'edit') return console.log(`Saved ${todoLine(p.saveTodo({ id: o.rest, text: o.text, due: dueDate(o.due) }))}`);
  if (sub === 'done' || sub === 'undo') return console.log(todoLine(p.setTodoDone(o.rest, sub === 'done')));
  if (sub === 'rm') return p.deleteTodo(o.rest), console.log('Removed.');
  if (sub === 'clear-done') return p.clearDone(), console.log('Removed the done items.');
  if (sub === 'list') {
    const todos = p.planner.get().todos;
    const open = todos.filter((t) => !t.done).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
    const done = todos.filter((t) => t.done);
    [...open, ...(o.all ? done : [])].forEach((t) => console.log(todoLine(t)));
    return console.log(`${open.length} open, ${done.length} done${o.all ? '' : ' (--all shows them)'}`);
  }
  console.log(`node cli.js todo add "<text>" [--due today|tomorrow|2026-12-24]
node cli.js todo list [--all]
node cli.js todo done|undo|rm <id>
node cli.js todo edit <id> [--text "<text>"] [--due <date>|none]
node cli.js todo clear-done`);
}

function eventLine(e) {
  return `${e.id}  ${dayLabel(e.start.slice(0, 10))} ${e.start.slice(11)}-${e.end.slice(11)}  ${e.title}${e.where ? `  @ ${e.where}` : ''}`;
}

async function eventCommand(sub, args) {
  const p = await import('./providers/planner.js');
  const o = options(args, {
    start: { type: 'string' },
    end: { type: 'string' },
    minutes: { type: 'string' },
    title: { type: 'string' },
    where: { type: 'string' },
    notes: { type: 'string' },
    today: { type: 'boolean' },
    date: { type: 'string' },
    days: { type: 'string' },
  });
  // The end is --end, or the start plus some minutes
  const endOf = (start, minutes) => (o.end ?? (minutes === undefined ? undefined : localDateTime(new Date(new Date(p.dateTime(start, 'The start')).getTime() + Number(minutes) * 60_000))));
  if (sub === 'add') return console.log(`Added ${eventLine(p.saveEvent({ title: o.rest, start: o.start, end: endOf(o.start, o.minutes ?? 30), where: o.where, notes: o.notes }))}`);
  if (sub === 'edit') {
    const old = p.find(p.planner.get().events, o.rest);
    // A new start alone moves the event and keeps its length
    const length = o.minutes ?? (o.start ? (new Date(old.end) - new Date(old.start)) / 60_000 : undefined);
    return console.log(`Saved ${eventLine(p.saveEvent({ id: old.id, title: o.title, start: o.start, end: endOf(o.start ?? old.start, length), where: o.where, notes: o.notes }))}`);
  }
  if (sub === 'rm') return p.deleteEvent(o.rest), console.log('Removed.');
  if (sub === 'list') {
    const from = o.date ?? localDate(new Date());
    const days = o.today || o.date ? 1 : Number(o.days ?? 7);
    const until = localDate(new Date(new Date(`${from}T00:00`).getTime() + days * 86_400_000 + 3_600_000));
    const events = p.planner.get().events.filter((e) => e.end.slice(0, 10) >= from && e.start.slice(0, 10) < until);
    events.forEach((e) => console.log(eventLine(e)));
    if (!events.length) console.log('No events.');
    return;
  }
  console.log(`node cli.js event add "<title>" --start "2026-12-22 15:00" [--end "2026-12-22 15:30" | --minutes 30] [--where "<place or https link>"] [--notes "<text>"]
node cli.js event list [--today | --date 2026-12-22 | --days 7]
node cli.js event edit <id> [--title ..] [--start ..] [--end .. | --minutes ..] [--where ..] [--notes ..]
node cli.js event rm <id>`);
}

async function focusCommand(sub, args) {
  const f = await import('./providers/focus.js');
  const o = options(args, { minutes: { type: 'string' }, break: { type: 'string' }, blocks: { type: 'string' }, task: { type: 'string', multiple: true } });
  const taskLine = (t) => `${t.id}  [${t.done ? 'x' : ' '}] ${t.text}`;
  if (sub === 'start') {
    // "a 20 minute session" means one 20 minute block; the 4 x 50 plan is for a session with no length given
    const blocks = o.blocks ?? (o.minutes ? 1 : 4);
    const s = f.startSession({ goal: o.rest, deep: o.minutes ?? 50, short: o.break ?? 5, blocks });
    const tasks = (o.task ?? []).map((t) => f.addTask(t));
    await showOnDeck('focus');
    console.log(`Focus started: ${s.goal || 'no goal'}, ${s.plan.blocks === 1 ? `${s.plan.deep} min` : `${s.plan.blocks} x ${s.plan.deep} min with ${s.plan.short} min breaks`}.`);
    return tasks.forEach((t) => console.log(taskLine(t)));
  }
  if (sub === 'end') return f.endSession(), console.log('Focus session ended; its tasks and note are kept in history.');
  if (sub === 'note') return f.setNote(o.rest), console.log('Note saved.');
  if (sub === 'task') {
    const [verb, ...more] = o.rest.split(' ');
    const rest = more.join(' ');
    if (verb === 'add') return console.log(`Added ${taskLine(f.addTask(rest))}`);
    if (verb === 'done' || verb === 'undo') return console.log(taskLine(f.editTask(rest, { done: verb === 'done' })));
    if (verb === 'rm') return f.deleteTask(rest), console.log('Removed.');
  }
  if (sub === 'status' || (sub === 'task' && o.rest === 'list')) {
    const s = f.focus.get().session;
    if (!s) return console.log('No focus session. Start one with: node cli.js focus start "<goal>"');
    const b = s.block;
    const left = b && Math.max(0, Math.round(f.remaining(b) / 60_000));
    console.log(`${s.goal || 'Focus'}: ${b ? `${b.kind === 'deep' ? `deep work, block ${s.round} of ${s.plan.blocks}` : 'break'}, ${left} min left${!b.startedAt ? ' (not started)' : b.pausedAt ? ' (paused)' : ''}` : 'all blocks done'}`);
    if (s.note) console.log(`Note: ${s.note}`);
    return s.tasks.forEach((t) => console.log(taskLine(t)));
  }
  console.log(`node cli.js focus status
node cli.js focus start ["<goal>"] [--minutes 50] [--break 5] [--blocks 4] [--task "<text>" ...]
node cli.js focus end
node cli.js focus note "<text>"
node cli.js focus task add "<text>" | task list | task done|undo|rm <id>`);
}

// ---------- feed: values for the Notifications page (deploys, CI, uptime, numbers) ----------

async function feedCommand(sub, args) {
  const f = await import('./providers/feeds.js');
  const o = options(args, { title: { type: 'string' }, value: { type: 'string' }, status: { type: 'string' }, detail: { type: 'string' }, change: { type: 'string' } });
  const line = (i) => `${i.key}  ${i.title}: ${i.value}${i.change ? ` ${i.change}` : ''}${i.status ? `  [${i.status}]` : ''}${i.detail ? `  ${i.detail}` : ''}`;
  if (sub === 'set') return console.log(`Set ${line(f.setFeed({ key: o.rest, title: o.title, value: o.value, status: o.status, detail: o.detail, change: o.change }))}`);
  if (sub === 'rm') return console.log(f.removeFeed(o.rest) ? 'Removed.' : 'No feed with that key.');
  if (sub === 'list') {
    const items = f.feeds.get().items;
    items.forEach((i) => console.log(line(i)));
    return console.log(items.length ? '' : 'No feeds.');
  }
  console.log(`node cli.js feed set <key> --value "<text>" [--title "<text>"] [--status ok|warn|bad] [--detail "<text>"] [--change "+18%"]
node cli.js feed list
node cli.js feed rm <key>`);
}
