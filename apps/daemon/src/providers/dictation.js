import { transcribe, transcriberInstalled, warmTranscriber } from '../desktop/transcribe.js';

// The deck records; the laptop turns the recording into text
export default {
  match: (topic) => topic === 'dictation',
  open(topic, out) {
    out.set({ installed: transcriberInstalled() });
    return {
      async action(msg) {
        if (!transcriberInstalled()) throw new Error('Speech to text is not installed on the laptop: run npm run dictation:install');
        if (msg.action === 'warm') return warmTranscriber();
        if (msg.action === 'transcribe') {
          if (typeof msg.audio !== 'string' || !msg.audio) throw new Error('No recording');
          return { text: await transcribe(msg.audio) };
        }
        throw new Error(`Unknown action ${msg.action}`);
      },
      close() {},
    };
  },
};
