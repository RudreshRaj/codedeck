// The message contract between the laptop service and the deck. Both sides import this file.

export const PROTOCOL_VERSION = 1;
export const DEFAULT_PORT = 7480;

// Deck -> laptop
export const C = {
  PAIR: 'pair', // { code, name }
  HELLO: 'hello', // { key }
  SUBSCRIBE: 'subscribe', // { topic }
  UNSUBSCRIBE: 'unsubscribe', // { topic }
  ACTION: 'action', // { ref, topic, action, ...args }: asks the topic's provider to do something
};

// Laptop -> deck
export const S = {
  PAIRED: 'paired', // { key, deviceId }
  READY: 'ready', // { host, version }
  DATA: 'data', // { topic, data } a full value, or { topic, patch } a change to the last value (see applyPatch)
  ERROR: 'error', // { code, message }
  RESULT: 'result', // { ref, ok, error?, data? }: the outcome of an action, with anything it returns
};

export const ERR = {
  BAD_CODE: 'bad_code',
  BAD_KEY: 'bad_key',
  NOT_READY: 'not_ready',
  UNKNOWN_TOPIC: 'unknown_topic',
  BAD_MESSAGE: 'bad_message',
  ACTION_FAILED: 'action_failed',
  RATE_LIMITED: 'rate_limited',
};

export function encode(type, body = {}) {
  return JSON.stringify({ v: PROTOCOL_VERSION, type, ...body });
}

export function decode(raw) {
  try {
    const msg = JSON.parse(raw);
    return msg && typeof msg.type === 'string' ? msg : null;
  } catch {
    return null;
  }
}

// A patch changes a value shaped { items: [{ id, ... }], ...fields }: fields are replaced, items in
// patch.items replace the item with the same id or are appended, and the list keeps its last `limit` items.
export function applyPatch(value, patch) {
  const { items = [], limit, ...fields } = patch;
  const next = [...(value?.items ?? [])];
  const index = new Map(next.map((item, i) => [item.id, i]));
  for (const item of items) {
    if (index.has(item.id)) next[index.get(item.id)] = item;
    else {
      index.set(item.id, next.length);
      next.push(item);
    }
  }
  return { ...value, ...fields, items: limit && next.length > limit ? next.slice(-limit) : next };
}
