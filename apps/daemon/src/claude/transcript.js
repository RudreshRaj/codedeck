import path from 'node:path';

// Turns Claude Code transcript entries into the deck's chat items. The transcript format is internal to
// Claude Code and changes between versions: everything that knows it lives in this file.
//
// Items: { id, kind: 'user' | 'assistant' | 'tool' | 'note', time, ... }

const MAX_TEXT = 6000;
const MAX_DETAIL = 4000;
const MAX_RESULT = 3000;

const cut = (s, n) => (typeof s === 'string' && s.length > n ? s.slice(0, n) + '…' : s);

const HIDDEN_TAGS = ['system-reminder', 'ide_opened_file', 'ide_selection', 'browser_instruction', 'local-command-caveat', 'local-command-stdout'];

export function cleanPrompt(text) {
  if (typeof text !== 'string') return '';
  let t = text;
  for (const tag of HIDDEN_TAGS) t = t.replace(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>`, 'g'), '');
  const command = t.match(/<command-name>([^<]*)<\/command-name>/);
  if (command) {
    const args = t.match(/<command-args>([\s\S]*?)<\/command-args>/)?.[1] ?? '';
    return `${command[1].trim()} ${args.trim()}`.trim();
  }
  t = t.replace(/<command-message>[\s\S]*?<\/command-message>/g, '').trim();
  if (t.startsWith('Caveat:')) return '';
  return t;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter((b) => b?.type === 'text').map((b) => b.text).join('\n');
}

function relative(file, cwd) {
  if (typeof file !== 'string') return '';
  return cwd && file.startsWith(cwd + path.sep) ? file.slice(cwd.length + 1) : file;
}

export function describeTool(name, input = {}, cwd) {
  switch (name) {
    case 'Bash':
      return { summary: input.description || String(input.command ?? '').split('\n')[0], detail: { command: cut(input.command, MAX_DETAIL) } };
    case 'Read':
      return { summary: relative(input.file_path, cwd), file: input.file_path };
    case 'Edit':
      return {
        summary: relative(input.file_path, cwd),
        file: input.file_path,
        detail: { old: cut(input.old_string, MAX_DETAIL), new: cut(input.new_string, MAX_DETAIL) },
      };
    case 'MultiEdit':
      return { summary: relative(input.file_path, cwd), file: input.file_path };
    case 'Write':
      return { summary: relative(input.file_path, cwd), file: input.file_path, detail: { new: cut(input.content, MAX_DETAIL) } };
    case 'Grep':
      return { summary: `${input.pattern}${input.path ? ` in ${relative(input.path, cwd)}` : ''}` };
    case 'Glob':
      return { summary: input.pattern };
    case 'WebFetch':
      return { summary: input.url };
    case 'WebSearch':
      return { summary: input.query };
    case 'Agent':
    case 'Task':
      return { summary: input.description };
    case 'Skill':
      return { summary: input.skill };
    case 'TodoWrite':
      return { summary: 'Updated the task list' };
    case 'AskUserQuestion':
      return { summary: input.questions?.[0]?.question };
    default: {
      const first = Object.values(input).find((v) => typeof v === 'string');
      return { summary: cut(first ?? '', 160) };
    }
  }
}

export function createTranscript() {
  const items = new Map();
  let cwd = null;
  let model = null;

  function put(item, changed) {
    items.set(item.id, item);
    changed.push(item);
  }

  // Returns the items this entry added or changed
  function add(entry) {
    const changed = [];
    if (!entry || entry.isSidechain) return changed;
    if (entry.cwd) cwd = entry.cwd;
    const time = entry.timestamp;

    if (entry.type === 'assistant') {
      const msg = entry.message ?? {};
      if (msg.model && msg.model !== '<synthetic>') model = msg.model;
      (msg.content ?? []).forEach((block, i) => {
        if (block.type === 'text' && block.text?.trim()) {
          put({ id: `${entry.uuid}:${i}`, kind: 'assistant', time, text: cut(block.text, MAX_TEXT) }, changed);
        } else if (block.type === 'tool_use') {
          put({ id: block.id, kind: 'tool', time, name: block.name, status: 'running', ...describeTool(block.name, block.input, cwd) }, changed);
        }
      });
    } else if (entry.type === 'user') {
      const content = entry.message?.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type !== 'tool_result') continue;
          const tool = items.get(block.tool_use_id);
          if (!tool) continue;
          put({ ...tool, status: block.is_error ? 'error' : 'done', result: cut(textOf(block.content), MAX_RESULT) }, changed);
        }
      }
      const kind = entry.origin?.kind;
      if (kind && kind !== 'human') return changed;
      const text = cleanPrompt(textOf(content));
      const images = Array.isArray(content) ? content.filter((b) => b.type === 'image').length : 0;
      if (text || images) put({ id: entry.uuid, kind: 'user', time, text: cut(text, MAX_TEXT), images }, changed);
    } else if (entry.type === 'system') {
      if (entry.subtype === 'compact_boundary') put({ id: entry.uuid, kind: 'note', time, text: 'Conversation compacted' }, changed);
      if (entry.subtype === 'api_error') put({ id: entry.uuid, kind: 'note', time, tone: 'error', text: 'API error, retrying' }, changed);
    }
    return changed;
  }

  return {
    add,
    items: () => [...items.values()],
    get cwd() {
      return cwd;
    },
    get model() {
      return model;
    },
  };
}

// Facts for the session list, from the head and tail of a transcript
export function summarize(headText, tailText) {
  const meta = { title: null, lastPrompt: null, firstPrompt: null, cwd: null, entrypoint: null, branch: null, model: null };
  const scan = (text, onEntry) => {
    for (const line of text.split('\n')) {
      if (!line) continue;
      if (!line.includes('"ai-title"') && !line.includes('"last-prompt"') && !line.includes('"cwd"')) continue;
      try {
        onEntry(JSON.parse(line));
      } catch {}
    }
  };
  scan(tailText, (e) => {
    if (e.type === 'ai-title' && e.aiTitle) meta.title = e.aiTitle;
    if (e.type === 'last-prompt' && e.lastPrompt) meta.lastPrompt = e.lastPrompt;
    if (e.cwd) meta.cwd = e.cwd;
    if (e.entrypoint) meta.entrypoint = e.entrypoint;
    if (e.gitBranch) meta.branch = e.gitBranch;
    if (e.type === 'assistant' && e.message?.model && e.message.model !== '<synthetic>') meta.model = e.message.model;
  });
  if (!meta.title || !meta.cwd) {
    scan(headText, (e) => {
      if (e.type === 'ai-title' && e.aiTitle && !meta.title) meta.title = e.aiTitle;
      if (e.cwd && !meta.cwd) meta.cwd = e.cwd;
      if (e.entrypoint && !meta.entrypoint) meta.entrypoint = e.entrypoint;
      if (e.type === 'user' && !meta.firstPrompt && (!e.origin || e.origin.kind === 'human')) {
        const c = e.message?.content;
        const t = cleanPrompt(typeof c === 'string' ? c : Array.isArray(c) ? c.find((b) => b.type === 'text')?.text : '');
        if (t) meta.firstPrompt = t;
      }
    });
  }
  return meta;
}
