import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { connection } from './connection.js';

export function useConnection() {
  return useSyncExternalStore(connection.onChange, connection.getState);
}

// Live data from a laptop provider, by topic. undefined until the first value arrives.
export function useTopic(topic) {
  const subscribe = useCallback((fn) => connection.subscribe(topic, fn), [topic]);
  return useSyncExternalStore(subscribe, () => connection.read(topic));
}

// Re-renders on each new minute (or second), aligned to the clock
export function useNow(unit = 'minute') {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const ms = unit === 'second' ? 1000 : 60_000;
    let timer;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, ms - (Date.now() % ms));
    };
    timer = setTimeout(tick, ms - (Date.now() % ms));
    return () => clearTimeout(timer);
  }, [unit]);
  return now;
}

// Asks the laptop to do something; resolves with { ok, error }
export { act } from './connection.js';
