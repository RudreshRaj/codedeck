import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { series } from '../desktop/sys-common.js';
import { cpuSampler, frequency } from '../desktop/sys-cpu.js';
import { memory } from '../desktop/sys-memory.js';
import { netSampler } from '../desktop/sys-net.js';
import { disks, diskIoSampler } from '../desktop/sys-disk.js';
import { gpuSampler } from '../desktop/sys-gpu.js';
import { ping } from '../desktop/sys-ping.js';

// The laptop's vitals. `system` feeds Home (battery, cpu, memory, temp, volume) and the System page (cores, clock,
// network, GPU, disks, load, with a short history for the charts). `system:ping` runs only while the System page
// is in view, so the laptop does not ping all day.
const INTERVAL = 2000;
const HISTORY = 60;
const PING_HOST = '1.1.1.1';
const PING_INTERVAL = 3000;

const read = (p) => {
  try {
    return fs.readFileSync(p, 'utf8').trim();
  } catch {
    return null;
  }
};

function battery() {
  const dir = fs.readdirSync('/sys/class/power_supply').find((d) => d.startsWith('BAT'));
  if (!dir) return null;
  const base = `/sys/class/power_supply/${dir}`;
  return { level: Number(read(`${base}/capacity`)), charging: ['Charging', 'Full'].includes(read(`${base}/status`)) };
}

let tempFile;
function temperature() {
  if (tempFile === undefined) {
    tempFile = null;
    for (const z of fs.readdirSync('/sys/class/thermal').filter((d) => d.startsWith('thermal_zone'))) {
      const type = read(`/sys/class/thermal/${z}/type`);
      if (['x86_pkg_temp', 'TCPU', 'k10temp', 'acpitz'].includes(type)) {
        tempFile = `/sys/class/thermal/${z}/temp`;
        if (type !== 'acpitz') break;
      }
    }
  }
  return tempFile ? Math.round(Number(read(tempFile)) / 1000) : null;
}

function volume() {
  return new Promise((resolve) =>
    execFile('wpctl', ['get-volume', '@DEFAULT_AUDIO_SINK@'], { timeout: 2000 }, (err, out) => {
      if (err) return resolve(null);
      const m = /([\d.]+)/.exec(out);
      resolve({ level: m ? Math.round(Number(m[1]) * 100) : 0, muted: out.includes('MUTED') });
    }),
  );
}

function openVitals(out) {
  const sample = { cpu: cpuSampler(), net: netSampler(), io: diskIoSampler(), gpu: gpuSampler() };
  const history = { cpu: series(HISTORY), down: series(HISTORY), up: series(HISTORY), gpu: series(HISTORY) };
  Object.values(sample).forEach((s) => s());

  const tick = async () => {
    const cpu = sample.cpu();
    const net = sample.net();
    const gpu = sample.gpu();
    history.cpu.push(cpu.total);
    history.down.push(net.down);
    history.up.push(net.up);
    if (gpu?.busy != null) history.gpu.push(gpu.busy);
    out.set({
      battery: battery(),
      cpu: cpu.total,
      memory: memory(),
      temp: temperature(),
      volume: await volume(),
      cores: cpu.cores,
      ghz: frequency(),
      threads: cpu.cores.length,
      load: os.loadavg(),
      uptime: os.uptime(),
      net,
      gpu,
      disks: disks(),
      io: sample.io(),
      history: Object.fromEntries(Object.entries(history).map(([k, s]) => [k, s.get()])),
    });
  };
  // The first reading needs a moment to measure against
  const first = setTimeout(tick, 700);
  const timer = setInterval(tick, INTERVAL);
  return {
    async action(msg) {
      if (msg.action === 'volume') {
        const level = Math.max(0, Math.min(100, Math.round(Number(msg.level))));
        await new Promise((r) => execFile('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', `${level}%`], r));
        await new Promise((r) => execFile('wpctl', ['set-mute', '@DEFAULT_AUDIO_SINK@', '0'], r));
        return tick();
      }
      if (msg.action === 'mute') {
        await new Promise((r) => execFile('wpctl', ['set-mute', '@DEFAULT_AUDIO_SINK@', 'toggle'], r));
        return tick();
      }
      throw new Error(`Unknown action ${msg.action}`);
    },
    close() {
      clearTimeout(first);
      clearInterval(timer);
    },
  };
}

function openPing(out) {
  const history = series(30);
  let timer;
  let closed = false;
  const tick = async () => {
    const ms = await ping(PING_HOST);
    if (closed) return;
    history.push(ms);
    out.set({ host: PING_HOST, ms, history: history.get() });
    timer = setTimeout(tick, PING_INTERVAL);
  };
  tick();
  return {
    close() {
      closed = true;
      clearTimeout(timer);
    },
  };
}

export default {
  match: (topic) => topic === 'system' || topic === 'system:ping',
  open: (topic, out) => (topic === 'system:ping' ? openPing(out) : openVitals(out)),
};
