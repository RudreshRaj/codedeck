import { spawn } from 'node:child_process';
import fs from 'node:fs';

// Notifications as apps send them to the laptop's notification server, read off the session bus. The server's
// reply carries the notification's id, which later updates of the same notification (replaces_id) refer to.
const MATCHES = [
  "type='method_call',interface='org.freedesktop.Notifications',member='Notify'",
  "type='method_return',sender='org.freedesktop.Notifications'",
];

const fromUri = (s) => (s?.startsWith('file://') ? decodeURIComponent(s.slice(7)) : s) || null;

// The sender and the processes above it, so the app's window can be found even when a helper sent it
function ancestors(pid) {
  const chain = [];
  while (pid > 1 && chain.length < 8) {
    chain.push(pid);
    try {
      const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
      pid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
    } catch {
      break;
    }
  }
  return chain;
}

function fromCall(data) {
  const [app, replacesId, appIcon, summary, body, , hints] = data;
  const hint = (k) => hints?.[k]?.data;
  return {
    app: app || null,
    replacesId: replacesId || null,
    icon: fromUri(appIcon) || fromUri(hint('image-path')) || hint('desktop-entry') || null,
    desktopEntry: hint('desktop-entry') ?? null,
    summary: summary ?? '',
    body: body ?? '',
    urgency: hint('urgency') ?? 1,
    pids: hint('sender-pid') ? ancestors(Number(hint('sender-pid'))) : [],
  };
}

// Calls onNotification({ serverId, ...fromCall }) for each notification; returns a stop function
export function watchNotifications(onNotification) {
  const pending = new Map(); // `${sender}#${cookie}` -> notification waiting for its id
  let proc = null;
  let restart = null;
  let stopped = false;

  const settle = (key, serverId) => {
    const n = pending.get(key);
    if (!n) return;
    pending.delete(key);
    clearTimeout(n.timer);
    delete n.timer;
    onNotification({ ...n, serverId });
  };

  const handle = (msg) => {
    if (msg.type === 'method_call') {
      const key = `${msg.sender}#${msg.cookie}`;
      pending.set(key, { ...fromCall(msg.payload.data), timer: setTimeout(() => settle(key, null), 1000) });
    } else if (msg.payload?.type === 'u') {
      settle(`${msg.destination}#${msg.reply_cookie}`, msg.payload.data[0]);
    }
  };

  const start = () => {
    proc = spawn('busctl', ['--user', 'monitor', '--json=short', ...MATCHES.map((m) => `--match=${m}`)], { stdio: ['ignore', 'pipe', 'ignore'] });
    let buf = '';
    proc.stdout.on('data', (chunk) => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        try {
          handle(JSON.parse(line));
        } catch {}
      }
    });
    proc.on('exit', () => !stopped && (restart = setTimeout(start, 5000)));
  };
  start();

  return () => {
    stopped = true;
    clearTimeout(restart);
    proc?.kill();
  };
}
