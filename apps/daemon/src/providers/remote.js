// Commands from the laptop to every deck on screen: next, prev, page:<n> (1-based), show:<page id>, mic.
// Each command carries its time, so a deck acts on each one once and ignores the last one again on reconnect.
const outs = new Set();
export const PAGE_IDS = ['home', 'sessions', 'approval', 'usage', 'launch', 'system', 'dev', 'focus', 'planner', 'music', 'feeds', 'ambient', 'overview'];
export const COMMANDS = new RegExp(`^(next|prev|mic|page:[1-9]\\d?|show:(${PAGE_IDS.join('|')}))$`);

export function sendToDecks(command) {
  const value = { n: Date.now(), command };
  outs.forEach((out) => out.set(value));
  return outs.size;
}

export default {
  match: (topic) => topic === 'remote',
  open(topic, out) {
    outs.add(out);
    out.set({ n: 0 });
    return { close: () => outs.delete(out) };
  },
};
