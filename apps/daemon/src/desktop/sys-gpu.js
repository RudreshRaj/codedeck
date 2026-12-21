import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { readText } from './sys-common.js';

// Intel integrated graphics through the i915 driver's files, readable without root: the actual clock, and the
// share of time the GPU spent out of RC6 (its idle power state), which is how busy it was. It has no memory of
// its own (it shares RAM) and no temperature sensor of its own.
function findCard() {
  for (const name of fs.readdirSync('/sys/class/drm')) {
    const dir = `/sys/class/drm/${name}`;
    if (!/^card\d+$/.test(name) || !fs.existsSync(`${dir}/gt_act_freq_mhz`)) continue;
    const rc6 = [`${dir}/gt/gt0/rc6_residency_ms`, `${dir}/power/rc6_residency_ms`].find((f) => fs.existsSync(f));
    return { dir, rc6 };
  }
  return null;
}

let gpuName = 'Intel graphics';
function lookUpName(dir) {
  const slot = /PCI_SLOT_NAME=(\S+)/.exec(readText(`${dir}/device/uevent`) ?? '')?.[1];
  if (!slot) return;
  execFile('lspci', ['-s', slot], { timeout: 2000 }, (err, out) => {
    const model = /\[([^\]]+)\]/.exec(out ?? '')?.[1];
    if (!err && model) gpuName = `Intel ${model}`;
  });
}

export function gpuSampler() {
  const card = findCard();
  if (!card) return () => null;
  lookUpName(card.dir);
  let last = null;
  return () => {
    const mhz = (f) => Number(readText(`${card.dir}/${f}`));
    const now = { at: Date.now(), rc6: card.rc6 ? Number(readText(card.rc6)) : null };
    const prev = last;
    last = now;
    const busy = prev && now.rc6 != null ? Math.max(0, Math.min(100, Math.round(100 - ((now.rc6 - prev.rc6) / (now.at - prev.at)) * 100))) : null;
    return { name: gpuName, busy, clock: mhz('gt_act_freq_mhz'), maxClock: mhz('gt_RP0_freq_mhz') || mhz('gt_max_freq_mhz') };
  };
}
