import { execFile } from 'node:child_process';
import net from 'node:net';
import { lanAddresses } from './config.js';
import { store } from './store.js';
import { devices } from './adb.js';

// Keeps Wi-Fi adb devices connected, both kinds: Android's own Wireless debugging (paired once with a code, found
// by its mDNS name) and the older `adb tcpip 5555` mode set up over USB. adb forgets them whenever the tablet sleeps off the network; this asks
// again at the address it had, and if the router gave it a new one, looks for it on the local network.
const PORT = 5555;
const known = store('adb', { wifi: [] });
const adb = (...args) => new Promise((resolve) => execFile('adb', args, { timeout: 8000 }, (err, out) => resolve(err ? '' : out)));

export const overWifi = (serial) => serial.includes(':') || serial.includes('._adb-tls-connect.');

const wifiReady = () => {
  try {
    return devices().filter((d) => d.state === 'device' && overWifi(d.serial));
  } catch {
    return [];
  }
};

export function remember(serial) {
  if (!known.get().wifi.includes(serial)) known.update((k) => ({ wifi: [serial, ...k.wifi].slice(0, 4) }));
}

function portOpen(host, timeout = 400) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port: PORT, timeout });
    const done = (ok) => (socket.destroy(), resolve(ok));
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));
  });
}

// Every address on the laptop's own /24 that listens on the adb port
async function scan() {
  const own = lanAddresses()[0];
  if (!own) return [];
  const prefix = own.split('.').slice(0, 3).join('.');
  const hosts = Array.from({ length: 254 }, (_, i) => `${prefix}.${i + 1}`).filter((h) => h !== own);
  const open = await Promise.all(hosts.map(async (h) => ((await portOpen(h)) ? h : null)));
  return open.filter(Boolean).map((h) => `${h}:${PORT}`);
}

// Connects the remembered tablet, or finds it. Resolves with the serials now connected over Wi-Fi.
// Paired devices with Wireless debugging on announce themselves; adb usually connects them by itself
async function connectAnnounced() {
  const services = (await adb('mdns', 'services')).split('\n').filter((l) => l.includes('_adb-tls-connect._tcp'));
  for (const line of services) {
    const address = line.trim().split(/\s+/).pop();
    if (/^[\d.]+:\d+$/.test(address)) await adb('connect', address);
  }
}

export async function connectWifi({ search = true } = {}) {
  await connectAnnounced();
  for (const serial of known.get().wifi) if (await portOpen(serial.split(':')[0])) await adb('connect', serial);
  if (!wifiReady().length && search) for (const serial of await scan()) await adb('connect', serial);
  const ready = wifiReady();
  ready.filter((d) => d.serial.endsWith(`:${PORT}`)).forEach((d) => remember(d.serial));
  return ready;
}

export function keepWifiConnected(log) {
  let lastScan = 0;
  let busy = false;
  const check = async () => {
    if (busy || wifiReady().length) return;
    busy = true;
    const search = Date.now() - lastScan > 2 * 60_000;
    if (search) lastScan = Date.now();
    const ready = await connectWifi({ search });
    if (ready.length) log(`reconnected ${ready.map((d) => d.serial).join(', ')} over Wi-Fi adb`);
    busy = false;
  };
  check();
  const timer = setInterval(check, 20_000);
  return { stop: () => clearInterval(timer) };
}
