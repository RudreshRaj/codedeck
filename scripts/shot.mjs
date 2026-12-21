// Screenshots a deck page in headless Chrome, for checking screens while building them.
//   node scripts/shot.mjs <url> <out.png> [width=1280] [height=800] [waitMs=4000] [chromePort=9333]
// Each caller needs its own chromePort. The Chrome profile is kept per port, so a deck paired once stays paired.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const [url, out, w = '1280', h = '800', wait = '4000', port = '9333'] = process.argv.slice(2);
const profile = path.join(os.tmpdir(), `codedeck-shot-${port}`);
const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.on('open', r));
let id = 0;
const pending = new Map();
const logs = [];
ws.on('message', (m) => {
  const d = JSON.parse(m);
  if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
  pending.get(d.id)?.(d.result);
});
const call = (method, params = {}) => new Promise((r) => (pending.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
await call('Runtime.enable');
await call('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url });
await sleep(+wait);
const { data } = await call('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(out, Buffer.from(data, 'base64'));
if (logs.length) console.log('Page errors:\n' + logs.join('\n'));
chrome.kill();
process.exit(0);
