import fs from 'node:fs';
import { transcriptPath } from '../claude/paths.js';
import { jsonLines, readRange, readTail } from '../claude/files.js';
import { createTranscript } from '../claude/transcript.js';
import { approvals, answer, pendingFor } from '../claude/approvals.js';
import { inputTarget, sendKey, sendText } from '../claude/input.js';
import { showSession } from '../claude/window.js';
import { statusFor } from '../claude/status.js';

const INITIAL_BYTES = 2 * 1024 * 1024;
const LIMIT = 300;

// One session's conversation: the latest part on open, then each new entry as Claude Code writes it. Also what
// the deck can do in it: type, interrupt, answer permission requests and questions.
export default {
  match: (topic) => topic.startsWith('session:'),
  open(topic, out) {
    const id = topic.slice('session:'.length);

    const controls = () => {
      const target = inputTarget(id);
      const status = statusFor(id);
      return {
        canType: target.ok,
        typeReason: target.ok ? null : target.reason,
        approvals: pendingFor(id),
        context: status?.context_window?.used_percentage ?? null,
        modelName: status?.model?.display_name ?? null,
      };
    };
    const onApprovals = (sessionId) => sessionId === id && out.patch(controls());
    approvals.on('change', onApprovals);

    const action = async (msg) => {
      if (msg.action === 'send') {
        if (pendingFor(id).length) throw new Error('Answer the permission request first');
        return sendText(id, msg.text);
      }
      if (msg.action === 'key') return sendKey(id, msg.key);
      if (msg.action === 'interrupt') return sendKey(id, 'Escape');
      if (msg.action === 'show') return showSession(id);
      if (msg.action === 'answer') return answer(String(msg.approvalId), msg.decision);
      throw new Error(`Unknown action ${msg.action}`);
    };

    let file = null;
    let transcript = createTranscript();
    let offset = 0;
    let partial = '';
    let watcher = null;
    let timer = null;

    const load = () => {
      transcript = createTranscript();
      const { text, size, truncated } = readTail(file, INITIAL_BYTES);
      for (const entry of jsonLines(text)) transcript.add(entry);
      offset = size;
      partial = '';
      out.set({ id, cwd: transcript.cwd, model: transcript.model, truncated, items: transcript.items().slice(-LIMIT), ...controls() });
    };

    const update = () => {
      let size;
      try {
        size = fs.statSync(file).size;
      } catch {
        return;
      }
      if (size < offset) return load();
      if (size === offset) return;
      const text = partial + readRange(file, offset, size);
      offset = size;
      const cut = text.lastIndexOf('\n');
      partial = text.slice(cut + 1);
      const changed = new Map();
      for (const entry of jsonLines(text.slice(0, cut + 1))) {
        for (const item of transcript.add(entry)) changed.set(item.id, item);
      }
      if (changed.size) {
        const status = statusFor(id);
        out.patch({
          items: [...changed.values()],
          model: transcript.model,
          limit: LIMIT,
          context: status?.context_window?.used_percentage ?? null,
          modelName: status?.model?.display_name ?? null,
        });
      }
    };

    const follow = () => {
      load();
      watcher = fs.watch(file, () => (timer ??= setTimeout(() => ((timer = null), update()), 120)));
    };

    // A new session writes its transcript only after its first message
    let waiting = null;
    file = transcriptPath(id);
    if (file) follow();
    else {
      out.set({ id, items: [], ...controls() });
      waiting = setInterval(() => {
        file = transcriptPath(id);
        if (!file) return out.patch(controls());
        clearInterval(waiting);
        waiting = null;
        follow();
      }, 1500);
    }

    return {
      action,
      close() {
        watcher?.close();
        clearTimeout(timer);
        clearInterval(waiting);
        approvals.off('change', onApprovals);
      },
    };
  },
};
