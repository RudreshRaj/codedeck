import { useEffect, useState } from 'react';
import { act } from './connection.js';
import { useConnection } from './hooks.js';

// The tablet's own battery, where the browser reports it
export function useDeviceBattery() {
  const [battery, setBattery] = useState(null);
  useEffect(() => {
    if (!navigator.getBattery) return;
    let b;
    const read = () => setBattery({ level: Math.round(b.level * 100), charging: b.charging });
    navigator.getBattery().then((x) => {
      b = x;
      read();
      b.addEventListener('levelchange', read);
      b.addEventListener('chargingchange', read);
    });
    return () => {
      b?.removeEventListener('levelchange', read);
      b?.removeEventListener('chargingchange', read);
    };
  }, []);
  return battery;
}

// Round-trip time to the laptop, measured every 15 s
export function useLatency() {
  const { status } = useConnection();
  const [ms, setMs] = useState(null);
  useEffect(() => {
    if (status !== 'ready') return;
    let stop = false;
    const measure = async () => {
      const t = performance.now();
      const res = await act('info', 'ping');
      if (!stop && res.ok) setMs(Math.round(performance.now() - t));
    };
    measure();
    const id = setInterval(measure, 15_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [status]);
  return ms;
}
