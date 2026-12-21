import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PYTHON = path.join(os.homedir(), '.local/share/codedeck/whisper/bin/python');
const SCRIPT = fileURLToPath(new URL('./transcribe.py', import.meta.url));
const IDLE_MS = 15 * 60_000;

export const transcriberInstalled = () => fs.existsSync(PYTHON);

// One Whisper process, started on first use and kept loaded while the mic is in use, so text comes back in about
// a second. It exits after a quarter of an hour unused to give its memory back.
let proc = null;
let idle = null;
let nextId = 1;
const waiting = new Map();

function start() {
  if (proc) return proc;
  proc = spawn(PYTHON, [SCRIPT], { stdio: ['pipe', 'pipe', 'ignore'] });
  let buffer = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const reply = JSON.parse(line);
      waiting.get(reply.id)?.(reply);
      waiting.delete(reply.id);
    }
  });
  proc.on('exit', () => {
    proc = null;
    waiting.forEach((done, id) => done({ id, error: 'Speech to text stopped' }));
    waiting.clear();
  });
  return proc;
}

function keepAlive() {
  clearTimeout(idle);
  idle = setTimeout(() => proc?.kill(), IDLE_MS);
}

export function warmTranscriber() {
  start();
  keepAlive();
}

export function transcribe(audioBase64) {
  const id = nextId++;
  start().stdin.write(`${JSON.stringify({ id, audio: audioBase64 })}\n`);
  keepAlive();
  return new Promise((resolve, reject) => {
    waiting.set(id, (reply) => (reply.error ? reject(new Error(reply.error)) : resolve(reply.text)));
  });
}
