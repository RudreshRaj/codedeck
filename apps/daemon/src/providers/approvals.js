import path from 'node:path';
import { allPending, answer, approvals } from '../claude/approvals.js';
import { liveSessions } from '../claude/registry.js';
import { factsFor } from '../claude/facts.js';

// Every permission request and question waiting across sessions, oldest first, with the facts that help decide
// (folder, branch, what a push sends). Answers go back through the same pending map the hook waits on.

const facts = new Map(); // card id -> facts, worked out once per request

async function view() {
  const names = new Map(liveSessions().map((s) => [s.sessionId, s.name]));
  const cards = allPending();
  for (const id of facts.keys()) if (!cards.some((c) => c.id === id)) facts.delete(id);
  return {
    requests: await Promise.all(
      cards.map(async (card) => {
        if (!facts.has(card.id)) facts.set(card.id, await factsFor(card));
        return {
          ...card,
          project: card.cwd ? path.basename(card.cwd) : null,
          session: names.get(card.sessionId) ?? null,
          facts: facts.get(card.id),
        };
      }),
    ),
  };
}

export default {
  match: (topic) => topic === 'approvals',
  open(topic, out) {
    let closed = false;
    const refresh = async () => {
      const v = await view();
      if (!closed) out.set(v);
    };
    approvals.on('change', refresh);
    refresh();
    return {
      action(msg) {
        if (msg.action !== 'answer') throw new Error(`Unknown action ${msg.action}`);
        answer(String(msg.id ?? ''), msg.decision);
      },
      close() {
        closed = true;
        approvals.off('change', refresh);
      },
    };
  },
};
