import fs from 'node:fs';

export function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

// Turns counters that only grow (bytes, ticks) into amounts per second between two calls
export function perSecond() {
  let last = null;
  return (values) => {
    const now = Date.now();
    const prev = last;
    last = { now, values };
    if (!prev) return values.map(() => 0);
    const seconds = Math.max(0.001, (now - prev.now) / 1000);
    return values.map((v, i) => Math.max(0, (v - prev.values[i]) / seconds));
  };
}

// The last `size` values of a series, oldest first, for the deck's charts
export function series(size) {
  const values = [];
  return {
    push(value) {
      values.push(value);
      if (values.length > size) values.shift();
    },
    get: () => [...values],
  };
}
