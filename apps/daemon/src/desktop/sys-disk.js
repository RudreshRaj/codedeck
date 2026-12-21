import fs from 'node:fs';
import path from 'node:path';
import { perSecond, readText } from './sys-common.js';

const REAL_FS = new Set(['ext4', 'ext3', 'btrfs', 'xfs', 'f2fs', 'vfat', 'exfat', 'ntfs', 'ntfs3', 'fuseblk', 'zfs']);
const GB = 1e9;

// The physical disk a block device lives on: a partition's parent, or what an encrypted or LVM volume sits on
function diskOf(name) {
  const sys = `/sys/class/block/${name}`;
  if (fs.existsSync(`${sys}/partition`)) return path.basename(path.dirname(fs.realpathSync(sys)));
  const slaves = fs.existsSync(`${sys}/slaves`) ? fs.readdirSync(`${sys}/slaves`) : [];
  return slaves.length ? diskOf(slaves[0]) : name;
}

function kind(disk) {
  if (disk.startsWith('nvme')) return 'NVMe';
  if (disk.startsWith('mmcblk')) return 'SD card';
  if (readText(`/sys/block/${disk}/removable`)?.trim() === '1') return 'USB';
  return readText(`/sys/block/${disk}/queue/rotational`)?.trim() === '1' ? 'HDD' : 'SSD';
}

// Mounted real filesystems of 1 GB or more (no boot partitions, snaps or bind mounts), used and total in GB
export function disks() {
  const seen = new Set();
  const list = [];
  for (const line of readText('/proc/mounts').split('\n')) {
    const [device, mount, type] = line.split(' ');
    if (!device?.startsWith('/dev/') || !REAL_FS.has(type) || mount.startsWith('/boot') || seen.has(device)) continue;
    seen.add(device);
    try {
      const s = fs.statfsSync(mount.replace(/\\040/g, ' '));
      const total = (s.blocks * s.bsize) / GB;
      if (total < 1) continue;
      const name = path.basename(fs.realpathSync(device));
      list.push({ mount, kind: kind(diskOf(name)), used: ((s.blocks - s.bfree) * s.bsize) / GB, total });
    } catch {}
  }
  return list;
}

// Reads and writes across the physical disks, in MB/s
export function diskIoSampler() {
  const rate = perSecond();
  return () => {
    const physical = new Set(fs.readdirSync('/sys/block').filter((d) => !/^(loop|ram|zram|dm-|md|sr)/.test(d)));
    let read = 0;
    let written = 0;
    for (const line of readText('/proc/diskstats').split('\n')) {
      const n = line.trim().split(/\s+/);
      if (!physical.has(n[2])) continue;
      read += Number(n[5]) * 512;
      written += Number(n[9]) * 512;
    }
    const [r, w] = rate([read, written]);
    return { read: r / 1e6, write: w / 1e6 };
  };
}
