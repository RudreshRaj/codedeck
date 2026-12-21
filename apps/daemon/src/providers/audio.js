import { readAudio, watchAudio, wpctl } from '../desktop/audio-pipewire.js';

// Outputs, per-app volume and microphone (Music page). The deck names a device or an app it was shown; the
// laptop checks it still exists before changing anything.
function toLevel(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error('Not a valid volume');
  return (Math.round(Math.max(0, Math.min(100, n))) / 100).toFixed(2);
}

function fail(message) {
  throw new Error(message);
}

export default {
  match: (topic) => topic === 'audio',
  open(topic, out) {
    let state = null;
    let sent = '';
    const send = (value) => {
      const json = JSON.stringify(value);
      if (json !== sent) out.set(value);
      sent = json;
    };
    send({ ready: false });

    const refresh = async () => {
      try {
        state = await readAudio();
        send({ ready: true, ...state, apps: state.apps.map(({ ids, ...app }) => ({ ...app, streams: ids.length })) });
      } catch {
        send({ ready: false });
      }
    };
    const stop = watchAudio(refresh);

    const output = (id) => state?.outputs.find((o) => o.id === Number(id)) ?? fail('That output is gone');
    const app = (key) => state?.apps.find((a) => a.key === String(key)) ?? fail('That app is no longer playing');
    const defaultOutput = () => state?.outputs.find((o) => o.default) ?? fail('No output in use');
    const mic = () => state?.mic ?? fail('No microphone');

    const actions = {
      output: (msg) => wpctl('set-default', output(msg.id).id),
      volume: (msg) => wpctl('set-volume', defaultOutput().id, toLevel(msg.level)),
      mute: () => wpctl('set-mute', defaultOutput().id, 'toggle'),
      'app-volume': (msg) => Promise.all(app(msg.key).ids.map((id) => wpctl('set-volume', id, toLevel(msg.level)))),
      'app-mute': (msg) => {
        const a = app(msg.key);
        return Promise.all(a.ids.map((id) => wpctl('set-mute', id, a.muted ? 0 : 1)));
      },
      'mic-volume': (msg) => wpctl('set-volume', mic().id, toLevel(msg.level)),
      'mic-mute': () => wpctl('set-mute', mic().id, 'toggle'),
    };

    return {
      async action(msg) {
        const run = actions[msg.action];
        if (!run) throw new Error(`Unknown action ${msg.action}`);
        await run(msg);
        await refresh();
      },
      close: stop,
    };
  },
};
