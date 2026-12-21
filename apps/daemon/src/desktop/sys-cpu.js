import fs from 'node:fs';
import { readText } from './sys-common.js';

// Busy share of the whole processor and of each logical core, from /proc/stat between two calls
export function cpuSampler() {
  let last = null;
  return () => {
    const now = readText('/proc/stat')
      .split('\n')
      .filter((line) => /^cpu\d* /.test(line))
      .map((line) => {
        const n = line.trim().split(/\s+/).slice(1, 9).map(Number);
        return { idle: n[3] + n[4], total: n.reduce((a, b) => a + b, 0) };
      });
    const prev = last;
    last = now;
    if (!prev) return null;
    const busy = (s, i) => Math.round(100 * (1 - (s.idle - prev[i].idle) / Math.max(1, s.total - prev[i].total)));
    const [total, ...cores] = now.map(busy);
    return { total, cores };
  };
}

// Average current clock over all cores, in GHz
export function frequency() {
  const dir = '/sys/devices/system/cpu';
  const khz = fs
    .readdirSync(dir)
    .filter((d) => /^cpu\d+$/.test(d))
    .map((d) => Number(readText(`${dir}/${d}/cpufreq/scaling_cur_freq`)))
    .filter(Boolean);
  return khz.length ? Math.round(khz.reduce((a, b) => a + b, 0) / khz.length / 1e4) / 100 : null;
}
