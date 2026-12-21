// Records a tour of the demo deck: a video of every page and a screenshot of each, for the README.
//   npm run demo                         (in another terminal, and left running)
//   node scripts/record-demo.mjs [outDir=docs/media]
// Needs Google Chrome and ffmpeg. Taps and swipes are shown as a soft dot, like a finger on the tablet.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const OUT = path.resolve(process.argv[2] ?? 'docs/media');
const LOCAL = 'http://127.0.0.1:7581';
const DECK = 'http://localhost:7583';
const W = 1280;
const H = 800;
const SCALE = 1.5;
const PORT = 9555;
// Headless Chrome's window keeps this much of its height for itself; the page gets the rest
const WINDOW_FRAME = 87;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = path.join(os.tmpdir(), 'codedeck-frames');
fs.rmSync(frames, { recursive: true, force: true });
fs.mkdirSync(frames, { recursive: true });
fs.mkdirSync(path.join(OUT, 'screens'), { recursive: true });

const profile = path.join(os.tmpdir(), 'codedeck-record-profile');
fs.rmSync(profile, { recursive: true, force: true });
const chrome = spawn('google-chrome', ['--headless=new', '--hide-scrollbars', '--force-color-profile=srgb', `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`, `--window-size=${W},${H + WINDOW_FRAME}`, `--force-device-scale-factor=${SCALE}`, '--enable-gpu', '--use-angle=vulkan', 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => chrome.kill());

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.on('open', r));
let id = 0;
const pending = new Map();
const shots = [];
ws.on('message', (raw) => {
  const m = JSON.parse(raw);
  if (m.method === 'Page.screencastFrame') {
    const file = path.join(frames, `${String(shots.length).padStart(6, '0')}.jpg`);
    fs.writeFileSync(file, Buffer.from(m.params.data, 'base64'));
    shots.push({ file, at: m.params.metadata.timestamp });
    send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  }
  pending.get(m.id)?.(m.result ?? m.error);
});
const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
const call = (method, params = {}) => new Promise((r) => (pending.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const evaluate = async (expression) => (await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;

const laptop = (route) => fetch(`${LOCAL}${route}`, { method: 'POST' });
const show = (page) => laptop(`/deck/show:${page}`);

// A finger: a soft dot that presses, moves and lifts with the real pointer events under it
const FINGER = `(() => {
  if (window.__finger) return;
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.7);box-shadow:0 0 24px rgba(255,255,255,.35);pointer-events:none;z-index:9999;opacity:0;transform:scale(.6);transition:opacity .18s,transform .18s';
  document.body.appendChild(dot);
  window.__finger = (x, y, down) => { dot.style.left = x + 'px'; dot.style.top = y + 'px'; dot.style.opacity = down ? 1 : 0; dot.style.transform = down ? 'scale(1)' : 'scale(.6)'; };
})()`;
const finger = (x, y, down) => evaluate(`window.__finger && window.__finger(${x}, ${y}, ${down})`);
const mouse = (type, x, y) => call('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' });

async function tap(x, y, hold = 140) {
  await finger(x, y, true);
  await sleep(160);
  await mouse('mousePressed', x, y);
  await sleep(hold);
  await mouse('mouseReleased', x, y);
  await sleep(120);
  await finger(x, y, false);
}

// Taps the first element on screen matching the selector that holds the text; failing that, one whose row does
// (a checkbox beside its label)
async function tapOn(selector, text = '') {
  const box = await evaluate(`(() => {
    const onScreen = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => e.offsetParent && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth);
    const has = (e) => e.textContent.includes(${JSON.stringify(text)});
    const el = onScreen.find(has) ?? onScreen.find((e) => e.parentElement && has(e.parentElement));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!box) throw new Error(`Nothing to tap: ${selector} ${text}`);
  await tap(Math.round(box.x), Math.round(box.y));
}

async function swipe(direction) {
  const y = 520;
  const [from, to] = direction === 'left' ? [1000, 300] : [300, 1000];
  await finger(from, y, true);
  await sleep(120);
  await mouse('mousePressed', from, y);
  for (let i = 1; i <= 14; i++) {
    const x = Math.round(from + ((to - from) * i) / 14);
    await mouse('mouseMoved', x, y);
    await finger(x, y, true);
    await sleep(16);
  }
  await mouse('mouseReleased', to, y);
  await finger(to, y, false);
}

async function screenshot(name) {
  const shot = await call('Page.captureScreenshot', { format: 'webp', quality: 90 });
  fs.writeFileSync(path.join(OUT, 'screens', `${name}.webp`), Buffer.from(shot.data, 'base64'));
}

await call('Page.enable');
await call('Runtime.enable');
// The deck goes fullscreen on the first touch, which would shrink headless Chrome's window to its default size
await call('Page.addScriptToEvaluateOnNewDocument', { source: 'Element.prototype.requestFullscreen = () => Promise.resolve();' });
const { code } = await (await fetch(`${LOCAL}/pair`, { method: 'POST' })).json();
await call('Page.navigate', { url: `${DECK}/#pair=${code}` });
await sleep(4000);
await evaluate(FINGER);
await show('home');
await laptop('/demo/replay');
await sleep(2500);

send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W * SCALE, maxHeight: H * SCALE, everyNthFrame: 1 });
const t0 = Date.now();
const mark = (label) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${label}`);

mark('Home');
await sleep(3500);
await screenshot('home');

mark('Sessions: a session working live');
await swipe('left');
await sleep(4500);
await screenshot('sessions');
await tapOn('.se', 'Dark mode');
await sleep(2500);
await tapOn('.se', 'Fix flaky');
await sleep(2500);

mark('Claude asks to push: the banner, then the Approval page');
await laptop('/demo/push');
await sleep(6500);
await screenshot('approval');
await sleep(1200);
await tapOn('button', 'Allow');
await sleep(2000);

mark('Usage');
await show('usage');
await sleep(4000);
await screenshot('usage');

mark('Launch');
await swipe('left');
await sleep(3500);
await screenshot('launch');

mark('System');
await swipe('left');
await sleep(3500);
await screenshot('system');

mark('Dev');
await swipe('left');
await sleep(3500);
await screenshot('dev');

mark('Focus');
await swipe('left');
await sleep(3500);
await screenshot('focus');
await tapOn('.page.active .note-bx', 'Add a parallel');
await sleep(1500);

mark('Planner');
await swipe('left');
await sleep(3000);
await screenshot('planner');
await tapOn('.page.active .bx', 'Review the webhook PR');
await sleep(1800);

mark('Music');
await swipe('left');
await sleep(3000);
await screenshot('music');
await tapOn('.page.active .play');
await sleep(1500);
await tapOn('.page.active .play');
await sleep(1500);

mark('Notifications');
await swipe('left');
await sleep(3500);
await screenshot('notifications');

mark('Themes');
await show('overview');
await sleep(2500);
await screenshot('settings');
for (const palette of ['Mocha', 'Lagoon', 'Dawn', 'Laptop']) {
  await tapOn('.page.active button', palette);
  await sleep(1800);
}
await show('home');
await sleep(2500);

mark('Ambient');
await show('ambient');
await sleep(3500);
await screenshot('ambient');
mark('end');

send('Page.stopScreencast');
await sleep(500);
chrome.kill();

// Frames arrive only when the screen changes; each is held until the next, then the whole is made 30 fps
const list = shots.map((s, i) => `file '${s.file}'\nduration ${Math.max(0.001, (shots[i + 1]?.at ?? s.at + 1) - s.at).toFixed(4)}`).join('\n');
fs.writeFileSync(path.join(frames, 'list.txt'), `${list}\nfile '${shots.at(-1).file}'\n`);
const video = path.join(OUT, 'codedeck-demo.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(frames, 'list.txt'), '-vf', `scale=${W * SCALE}:${H * SCALE}:flags=lanczos,fps=30,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-movflags', '+faststart', video]);
console.log(`\n${shots.length} frames -> ${video}\nScreens -> ${path.join(OUT, 'screens')}`);
process.exit(0);
