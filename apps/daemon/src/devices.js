import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const file = path.join(config.dir, 'devices.json');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Only key hashes are stored: the file alone cannot be used to connect
function load() {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

function save(devices) {
  fs.mkdirSync(config.dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, JSON.stringify(devices, null, 2), { mode: 0o600 });
}

let devices = load();
const codes = new Map();

export function createPairCode() {
  const code = crypto.randomBytes(12).toString('base64url');
  codes.set(code, Date.now() + config.pairCodeTtlMs);
  return { code, expiresInSec: config.pairCodeTtlMs / 1000 };
}

export function redeemPairCode(code, name) {
  const expires = codes.get(code);
  codes.delete(code);
  if (!expires || expires < Date.now()) return null;
  const key = crypto.randomBytes(32).toString('base64url');
  const device = {
    id: crypto.randomUUID(),
    name: String(name || 'Device').slice(0, 60),
    keyHash: sha(key),
    pairedAt: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
  };
  devices.push(device);
  save(devices);
  return { key, device };
}

export function deviceForKey(key) {
  if (typeof key !== 'string') return null;
  const hash = sha(key);
  const device = devices.find((d) => d.keyHash === hash);
  if (device) {
    device.lastSeen = new Date().toISOString();
    save(devices);
  }
  return device ?? null;
}

export function listDevices() {
  return devices.map(({ keyHash, ...d }) => d);
}

export function renameDevice(id, name) {
  const device = devices.find((d) => d.id === id || d.id.startsWith(id));
  if (!device) return false;
  device.name = String(name).slice(0, 60);
  save(devices);
  return true;
}

export function revokeDevice(id) {
  const before = devices.length;
  devices = devices.filter((d) => d.id !== id && !d.id.startsWith(id));
  save(devices);
  return before - devices.length;
}
