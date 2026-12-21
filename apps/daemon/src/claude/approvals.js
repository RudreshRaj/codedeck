import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';

// Permission prompts waiting for an answer from the deck. Claude Code's PermissionRequest hook asks here and
// waits; whichever answers first, the deck or the terminal, wins.

const pending = new Map(); // id -> { card, resolve }
export const approvals = new EventEmitter();

let deckOpen = () => false;
export function setDeckOpen(fn) {
  deckOpen = fn;
}

export function pendingFor(sessionId) {
  return [...pending.values()].filter((p) => p.card.sessionId === sessionId).map((p) => p.card);
}

export function sessionsWaiting() {
  return new Set([...pending.values()].map((p) => p.card.sessionId));
}

function finish(id, decision) {
  const entry = pending.get(id);
  if (!entry) return false;
  pending.delete(id);
  entry.resolve(decision);
  approvals.emit('change', entry.card.sessionId);
  return true;
}

// Resolves with 'allow' | 'always' | 'deny', or null to let the terminal ask as usual
export function ask(card, { signal, timeoutMs }) {
  if (!deckOpen()) return Promise.resolve(null);
  const id = crypto.randomUUID();
  return new Promise((resolve) => {
    pending.set(id, { card: { ...card, id, createdAt: Date.now() }, resolve });
    approvals.emit('change', card.sessionId);
    const timer = setTimeout(() => finish(id, null), timeoutMs);
    // The hook's request ends early when Claude Code stops waiting for it
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      finish(id, null);
    });
  });
}

export function allPending() {
  return [...pending.values()].map((p) => p.card).sort((a, b) => a.createdAt - b.createdAt);
}

// decision: 'allow' | 'always' | 'deny', { deny: 'reason' }, or { answers } for Claude's questions
export function answer(id, decision) {
  const known =
    ['allow', 'always', 'deny'].includes(decision) ||
    (decision && typeof decision.deny === 'string' && decision.deny.length <= 2000) ||
    (decision && decision.answers && typeof decision.answers === 'object' && Object.values(decision.answers).every((v) => typeof v === 'string'));
  if (!known) throw new Error('Unknown decision');
  if (!finish(id, decision)) throw new Error('This request was already answered');
}

// The session moved on (answered in the terminal, a new prompt, the turn ended): its cards are stale
export function clearSession(sessionId) {
  for (const [id, p] of pending) if (p.card.sessionId === sessionId) finish(id, null);
}
