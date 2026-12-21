import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORT } from '@codedeck/protocol';

const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');

export const config = {
  version: '0.1.0',
  name: process.env.CODEDECK_NAME || 'Laptop',
  port: Number(process.env.CODEDECK_PORT) || DEFAULT_PORT,
  // Pairing and device management; loopback only, never reachable from the network
  localPort: Number(process.env.CODEDECK_LOCAL_PORT) || DEFAULT_PORT + 1,
  // Plain HTTP, only for installing the certificate before the device trusts HTTPS
  setupPort: Number(process.env.CODEDECK_SETUP_PORT) || DEFAULT_PORT + 2,
  // Plain HTTP on loopback for devices linked by adb reverse: they open http://localhost:<port>, which browsers
  // treat as secure, so no certificate is needed
  adbPort: Number(process.env.CODEDECK_ADB_PORT) || DEFAULT_PORT + 3,
  // A second copy for development runs with its own folder, ports and devices
  dir: process.env.CODEDECK_DIR || path.join(configHome, 'codedeck'),
  adb: !process.env.CODEDECK_NO_ADB,
  // Made-up data instead of this laptop's (npm run demo)
  demo: Boolean(process.env.CODEDECK_DEMO),
  deckDist: fileURLToPath(new URL('../../deck/dist/', import.meta.url)),
  pairCodeTtlMs: 5 * 60 * 1000,
};

// Addresses devices on the home Wi-Fi use; skips Docker bridges and virtual interfaces
export function lanAddresses() {
  const skip = /^(lo|docker|br-|veth|virbr|tailscale|tun|wg)/;
  return Object.entries(os.networkInterfaces())
    .filter(([name]) => !skip.test(name))
    .flatMap(([, addrs]) => addrs ?? [])
    .filter((a) => a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
}

export function lanAddress() {
  return lanAddresses()[0] ?? '127.0.0.1';
}
