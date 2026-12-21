import fs from 'node:fs';
import os from 'node:os';
import { config } from '../config.js';
import { revokeDevice } from '../devices.js';

// Who and what the deck is paired with: the laptop's name, its user's first name for greetings, when it booted
function firstName() {
  try {
    const entry = fs.readFileSync('/etc/passwd', 'utf8').split('\n').find((l) => l.split(':')[2] === String(process.getuid()));
    const full = entry?.split(':')[4]?.split(',')[0]?.trim();
    return full ? full.split(/\s+/)[0] : os.userInfo().username;
  } catch {
    return os.userInfo().username;
  }
}

export default {
  match: (topic) => topic === 'info',
  open(topic, out) {
    out.set({
      name: config.name,
      host: os.hostname(),
      user: firstName(),
      bootedAt: Date.now() - os.uptime() * 1000,
      version: config.version,
      platform: os.platform(),
    });
    return {
      action(msg, { device }) {
        // The deck times this to show the link's latency
        if (msg.action === 'ping') return;
        // The deck asking to forget itself; it drops its own key once this succeeds
        if (msg.action === 'unpair') return void revokeDevice(device.id);
        throw new Error(`Unknown action ${msg.action}`);
      },
      close() {},
    };
  },
};
