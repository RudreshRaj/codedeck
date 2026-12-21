import { execFileSync } from 'node:child_process';

// Links Android devices to the deck over adb: USB, or Wi-Fi after the first USB connection
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000 }).trim();

export function adbAvailable() {
  try {
    adb('version');
    return true;
  } catch {
    return false;
  }
}

export function devices() {
  return adb('devices', '-l')
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts[0])
    .map(([serial, state, ...rest]) => ({
      serial,
      state,
      model: rest.find((p) => p.startsWith('model:'))?.slice(6).replace(/_/g, ' ') ?? serial,
    }));
}

export function reverse(serial, port) {
  adb('-s', serial, 'reverse', `tcp:${port}`, `tcp:${port}`);
}

export function openUrl(serial, url) {
  adb('-s', serial, 'shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', `'${url}'`, 'com.android.chrome');
}

// Switches a USB-connected device to Wi-Fi adb so the cable can be unplugged
export function toWifi(serial) {
  const ip = adb('-s', serial, 'shell', 'ip', '-f', 'inet', 'addr', 'show', 'wlan0').match(/inet ([\d.]+)/)?.[1];
  if (!ip) throw new Error('The device is not on Wi-Fi');
  adb('-s', serial, 'tcpip', '5555');
  execFileSync('sleep', ['2']);
  adb('connect', `${ip}:5555`);
  return `${ip}:5555`;
}

// Opens the installed deck app (Chrome installs it as a WebAPK package); without one, the deck's address in Chrome
export function openDeck(serial, url) {
  const app = adb('-s', serial, 'shell', 'pm', 'list', 'packages', 'org.chromium.webapk').split('\n')[0]?.replace('package:', '').trim();
  if (app) adb('-s', serial, 'shell', 'monkey', '-p', app, '-c', 'android.intent.category.LAUNCHER', '1');
  else openUrl(serial, url);
}
