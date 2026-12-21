import os from 'node:os';
import path from 'node:path';

// The whole deck with made-up data, for trying CodeDeck or recording it, on its own ports and folder so it can run
// beside the real service. It prints a link that opens the deck already paired.
process.env.CODEDECK_DEMO = '1';
process.env.CODEDECK_DIR ??= path.join(os.tmpdir(), 'codedeck-demo');
process.env.CODEDECK_PORT ??= '7580';
process.env.CODEDECK_LOCAL_PORT ??= '7581';
process.env.CODEDECK_SETUP_PORT ??= '7582';
process.env.CODEDECK_ADB_PORT ??= '7583';
process.env.CODEDECK_NO_ADB = '1';

// Cleared before anything reads it, so each run starts from the same made-up day
const fs = await import('node:fs');
fs.rmSync(process.env.CODEDECK_DIR, { recursive: true, force: true });

const { seed } = await import('./demo/seed.js');
seed();
await import('./index.js');
const { createPairCode } = await import('./devices.js');
console.log(`\nOpen the demo deck: http://localhost:${process.env.CODEDECK_ADB_PORT}/#pair=${createPairCode().code}\n`);
