import { readText } from './sys-common.js';

// Memory in GB: what apps hold, what the kernel caches (and can give back), and swap
export function memory() {
  const info = Object.fromEntries(
    readText('/proc/meminfo')
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split(/:\s+/))
      .map(([k, v]) => [k, parseInt(v, 10) / 1048576]),
  );
  const used = info.MemTotal - info.MemAvailable;
  const cache = Math.min(info.Buffers + info.Cached + info.SReclaimable - info.Shmem, info.MemTotal - used);
  return {
    used,
    total: info.MemTotal,
    cache: Math.max(0, cache),
    swapUsed: info.SwapTotal - info.SwapFree,
    swapTotal: info.SwapTotal,
  };
}
