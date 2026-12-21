import { encode, S, ERR, applyPatch } from '@codedeck/protocol';

// Providers publish data by topic; screens subscribe by topic. Neither knows about the other.
// A provider: { match(topic), open(topic, out) -> { close(), action?(msg) } }; what action returns goes back as data.
// A topic opens on its first subscriber and closes on its last. `out.set(value)` sends a full value,
// `out.patch(patch)` sends only a change (see applyPatch); new subscribers always get the full value.
export function createHub(providers, log) {
  const topics = new Map(); // topic -> { subs: Set, value, handle }

  function send(subs, msg) {
    for (const ws of subs) ws.send(msg);
  }

  function open(topic) {
    const provider = providers.find((p) => p.match(topic));
    if (!provider) return null;
    const entry = { subs: new Set(), value: undefined, handle: null };
    const out = {
      set(value) {
        entry.value = value;
        send(entry.subs, encode(S.DATA, { topic, data: value }));
      },
      patch(patch) {
        entry.value = applyPatch(entry.value, patch);
        send(entry.subs, encode(S.DATA, { topic, patch }));
      },
    };
    topics.set(topic, entry);
    try {
      entry.handle = provider.open(topic, out);
    } catch (err) {
      log(`topic ${topic} failed: ${err.message}`);
      topics.delete(topic);
      return null;
    }
    return entry;
  }

  return {
    subscribe(ws, topic) {
      const entry = topics.get(topic) ?? open(topic);
      if (!entry) return ws.send(encode(S.ERROR, { code: ERR.UNKNOWN_TOPIC, message: topic }));
      entry.subs.add(ws);
      if (entry.value !== undefined) ws.send(encode(S.DATA, { topic, data: entry.value }));
    },
    unsubscribe(ws, topic) {
      const entry = topics.get(topic);
      if (!entry?.subs.delete(ws) || entry.subs.size) return;
      topics.delete(topic);
      entry.handle?.close?.();
    },
    async action(ws, msg) {
      const reply = (ok, error, data) => ws.send(encode(S.RESULT, { ref: msg.ref, ok, error, data }));
      const entry = topics.get(String(msg.topic));
      if (!entry?.subs.has(ws) || !entry.handle?.action) return reply(false, 'Nothing to act on');
      try {
        const data = await entry.handle.action(msg, { device: ws.device });
        // Only plain objects go back: some actions return whatever the command they ran returned
        reply(true, undefined, data?.constructor === Object ? data : undefined);
      } catch (err) {
        reply(false, err.message);
      }
    },
    drop(ws) {
      for (const topic of [...topics.keys()]) this.unsubscribe(ws, topic);
    },
  };
}
