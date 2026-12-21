// How a session's state and place read, for any skin
export const STATUS = {
  approval: { label: 'Approve', tone: 'ap', icon: 'shield' },
  question: { label: 'Question', tone: 'wt', icon: 'chat' },
  busy: { label: 'Working', tone: 'wk', icon: null },
  idle: { label: 'Your turn', tone: 'idle', icon: 'chat' },
  ended: { label: 'Ended', tone: 'en', icon: 'check' },
};

export const WHERE = { tmux: 'tmux', vscode: 'VS Code', terminal: 'Terminal', background: 'Background' };

// A session's state, telling a question apart from a permission request
export function stateOf(session, requests = []) {
  if (session.status !== 'approval') return session.status in STATUS ? session.status : 'idle';
  return requests.some((r) => r.sessionId === session.id && !r.questions) ? 'approval' : 'question';
}

export function shortModel(model) {
  const m = model?.match(/claude-(\w+)-(\d+)-(\d+)/);
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}.${m[3]}` : model;
}

// "Earlier today", "Yesterday", "Friday", "12 Dec"
export function dayGroup(ms, now = new Date()) {
  const day = new Date(ms);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (ms >= start) return 'Earlier today';
  if (ms >= start - 86400000) return 'Yesterday';
  if (ms >= start - 6 * 86400000) return day.toLocaleDateString(undefined, { weekday: 'long' });
  return day.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
