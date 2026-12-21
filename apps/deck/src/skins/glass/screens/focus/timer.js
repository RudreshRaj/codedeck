// The focus topic sends each block's time left as measured on the laptop when it was sent; the deck counts on from
// there with its own clock, so a tablet whose clock is off still shows the right time.
export function timeLeft(block, receivedAt, now = Date.now()) {
  return Math.max(0, block.running ? block.remainingMs - (now - receivedAt) : block.remainingMs);
}

// 1125000 -> "18:45", 4500000 -> "1:15:00"
export function clock(ms) {
  const s = Math.ceil(ms / 1000);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const kindLabel = (kind) => (kind === 'deep' ? 'Deep work' : 'Short break');

// What comes after the current block, or null when it is the last
export function nextBlock(session) {
  const { block, round, plan } = session;
  if (block.kind === 'break') return { kind: 'deep', minutes: plan.deep, round: round + 1 };
  if (round >= plan.blocks) return null;
  return { kind: 'break', minutes: plan.short, round };
}
