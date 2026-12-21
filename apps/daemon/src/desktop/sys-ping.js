import { execFile } from 'node:child_process';

// One echo to a host; the round trip in ms, or null when it did not come back
export function ping(host) {
  return new Promise((resolve) =>
    execFile('ping', ['-n', '-c', '1', '-W', '2', host], { timeout: 4000 }, (err, out) => {
      const ms = /time=([\d.]+)/.exec(out ?? '')?.[1];
      resolve(err || !ms ? null : Number(ms));
    }),
  );
}
