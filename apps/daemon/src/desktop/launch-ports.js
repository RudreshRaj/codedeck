import fs from 'node:fs';

// TCP ports something is listening on, from the kernel's socket tables: a dev server key shows it is up
const LISTEN = '0A';

export function listeningPorts() {
  const ports = new Set();
  for (const table of ['/proc/net/tcp', '/proc/net/tcp6']) {
    let text = '';
    try {
      text = fs.readFileSync(table, 'utf8');
    } catch {
      continue;
    }
    for (const line of text.split('\n').slice(1)) {
      const [, local, , state] = line.trim().split(/\s+/);
      if (state === LISTEN) ports.add(parseInt(local.split(':')[1], 16));
    }
  }
  return ports;
}
