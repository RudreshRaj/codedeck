import fs from 'node:fs';
import { pruneStatuses, readStatuses, statusDir } from '../claude/status.js';
import { forecast, pruneHistory, readHistory } from '../claude/limits-history.js';

// The plan's usage limits, as Claude Code last reported them to any session's status line
function window(w) {
  if (!w || w.used_percentage == null) return null;
  const resetsAt = w.resets_at ? w.resets_at * 1000 : null;
  if (resetsAt && resetsAt < Date.now()) return { used: 0, resetsAt: null };
  return { used: w.used_percentage, resetsAt };
}

function view() {
  const latest = readStatuses().find((s) => s.rate_limits);
  if (!latest) return { known: false };
  const r = latest.rate_limits;
  const fiveHour = window(r.five_hour);
  const sevenDay = window(r.seven_day);
  return {
    known: true,
    fiveHour,
    sevenDay,
    forecast: forecast(readHistory(), fiveHour, sevenDay),
    spend: r.spend_limit ? { ...window(r.spend_limit), usedUsd: r.spend_limit.used_usd, limitUsd: r.spend_limit.limit_usd, period: r.spend_limit.period } : null,
    reportedAt: latest.savedAt,
  };
}

export default {
  match: (topic) => topic === 'limits',
  open(topic, out) {
    pruneStatuses();
    pruneHistory();
    let last = '';
    const send = () => {
      const v = view();
      const key = JSON.stringify(v);
      if (key !== last) out.set(v), (last = key);
    };
    send();
    let watcher = null;
    let timer = null;
    try {
      fs.mkdirSync(statusDir, { recursive: true, mode: 0o700 });
      watcher = fs.watch(statusDir, () => (timer ??= setTimeout(() => ((timer = null), send()), 400)));
    } catch {}
    // A window that has reset is no longer "used" even if no session has reported since
    const tick = setInterval(send, 60_000);
    return {
      close() {
        watcher?.close();
        clearTimeout(timer);
        clearInterval(tick);
      },
    };
  },
};
