import { isRunning, processSampler, signalProcess } from '../desktop/sys-procs.js';

// The heaviest processes for the System page, and ending one. The deck names a process by pid and start time;
// ending asks politely (SIGTERM) and, only for a process that was already asked and is still running, a force
// quit (SIGKILL) is allowed.
const INTERVAL = 2000;
const LIMIT = 10;

export default {
  match: (topic) => topic === 'processes',
  open(topic, out) {
    const sample = processSampler();
    const asked = new Map(); // pid -> start time, for processes sent SIGTERM

    const tick = () => {
      for (const [pid, start] of asked) if (!isRunning(pid, start)) asked.delete(pid);
      const items = sample(LIMIT).map((p) => ({ ...p, ending: asked.get(p.pid) === p.start }));
      out.set({ ready: true, items });
    };
    sample(LIMIT);
    const first = setTimeout(tick, 700);
    const timer = setInterval(tick, INTERVAL);

    return {
      action(msg) {
        const pid = Number(msg.pid);
        const start = Number(msg.start);
        if (msg.action === 'end') {
          signalProcess(pid, start, 'SIGTERM');
          asked.set(pid, start);
          return tick();
        }
        if (msg.action === 'kill') {
          if (asked.get(pid) !== start) throw new Error('End the process first; force quit is for one that did not stop');
          signalProcess(pid, start, 'SIGKILL');
          return tick();
        }
        throw new Error(`Unknown action ${msg.action}`);
      },
      close() {
        clearTimeout(first);
        clearInterval(timer);
      },
    };
  },
};
