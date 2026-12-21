import { perSecond, readText } from './sys-common.js';

// Bridges, containers and tunnels repeat traffic the real interfaces already count
const VIRTUAL = /^(lo|docker|br-|veth|virbr|tun|tap|tailscale|wg|zt)/;

// Download and upload over the real interfaces, in megabits per second
export function netSampler() {
  const rate = perSecond();
  return () => {
    let rx = 0;
    let tx = 0;
    for (const line of readText('/proc/net/dev').split('\n').slice(2)) {
      const [name, data] = line.split(':');
      if (!data || VIRTUAL.test(name.trim())) continue;
      const n = data.trim().split(/\s+/).map(Number);
      rx += n[0];
      tx += n[8];
    }
    const [down, up] = rate([rx, tx]);
    return { down: (down * 8) / 1e6, up: (up * 8) / 1e6 };
  };
}
