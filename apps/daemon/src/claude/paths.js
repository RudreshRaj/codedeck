import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const claudeDir = process.env.CODEDECK_CLAUDE_DIR || path.join(os.homedir(), '.claude');
export const projectsDir = path.join(claudeDir, 'projects');
export const registryDir = path.join(claudeDir, 'sessions');

// Project folder names start with "-", so never pass them to a shell or a CLI as bare arguments
export function projectDirs() {
  try {
    return fs.readdirSync(projectsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(projectsDir, d.name));
  } catch {
    return [];
  }
}

export function transcriptPath(sessionId) {
  if (!/^[\w-]+$/.test(sessionId)) return null;
  for (const dir of projectDirs()) {
    const file = path.join(dir, `${sessionId}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}
