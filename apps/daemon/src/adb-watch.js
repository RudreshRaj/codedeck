import { spawn } from 'node:child_process';
import { config } from './config.js';
import { adbAvailable, devices, reverse } from './adb.js';
import { remember } from './adb-wifi.js';

// Re-links every adb device as soon as it appears (cable plugged in, tablet restarted), so the deck on it
// reconnects by itself. `adb track-devices` reports changes as they happen; nothing is polled.
export function watchAdb(log) {
  if (!adbAvailable()) return null;
  const linked = new Set();

  const relink = () => {
    let ready = [];
    try {
      ready = devices().filter((d) => d.state === 'device');
    } catch {
      return;
    }
    for (const d of ready) {
      if (linked.has(d.serial)) continue;
      try {
        reverse(d.serial, config.adbPort);
        linked.add(d.serial);
        if (d.serial.endsWith(':5555')) remember(d.serial);
        log(`linked ${d.model} over adb`);
      } catch {}
    }
    for (const serial of linked) if (!ready.some((d) => d.serial === serial)) linked.delete(serial);
  };

  let child = null;
  let stopped = false;
  const start = () => {
    child = spawn('adb', ['track-devices'], { stdio: ['ignore', 'pipe', 'ignore'] });
    child.stdout.on('data', () => setTimeout(relink, 500));
    child.on('exit', () => !stopped && setTimeout(start, 5000));
  };
  start();
  return {
    stop() {
      stopped = true;
      child?.kill();
    },
  };
}
