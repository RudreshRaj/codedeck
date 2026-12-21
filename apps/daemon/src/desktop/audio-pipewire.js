import { execFile, spawn } from 'node:child_process';
import { iconData } from './apps.js';

// The laptop's sound as PipeWire sees it (pw-dump), and changes to it through WirePlumber (wpctl)

function pwDump() {
  return new Promise((resolve, reject) =>
    execFile('pw-dump', { timeout: 5000, maxBuffer: 32 * 1024 * 1024 }, (err, stdout) => (err ? reject(new Error('PipeWire did not answer')) : resolve(JSON.parse(stdout)))),
  );
}

export function wpctl(...args) {
  return new Promise((resolve, reject) =>
    execFile('wpctl', args.map(String), { timeout: 5000 }, (err) => (err ? reject(new Error('The laptop did not take the change')) : resolve())),
  );
}

// Asked through WirePlumber: for Bluetooth and sound card outputs the volume lives on the device's route, which
// pw-dump's node properties do not follow
function level(id) {
  return new Promise((resolve) =>
    execFile('wpctl', ['get-volume', String(id)], { timeout: 3000 }, (err, stdout) => {
      const m = /Volume:\s*([\d.]+)/.exec(stdout ?? '');
      resolve({ level: m ? Math.round(Number(m[1]) * 100) : 0, muted: /MUTED/.test(stdout ?? '') });
    }),
  );
}
const withLevel = async (item) => ({ ...item, ...(await level(item.ids?.[0] ?? item.id)) });

// What kind of output a sink is, for its icon and second line: from the device and its active route
function describeOutput(node, devices) {
  const p = node.info.props;
  const device = devices.get(p['device.id']);
  const dp = device?.info.props ?? {};
  const route = device?.info.params?.Route?.find((r) => r.direction === 'Output' && r.device === p['card.profile.device']);
  const hdmi = /hdmi|displayport/i.test(`${p['node.name']} ${route?.name ?? ''}`);
  const bluetooth = dp['device.api'] === 'bluez5';
  const headphones = /head(phone|set)/i.test(`${route?.name ?? ''} ${dp['device.form-factor'] ?? ''}`);
  return {
    name: dp['device.description'] || p['node.description'] || p['node.name'],
    form: hdmi ? 'display' : headphones ? 'headphones' : 'speaker',
    via: !device ? 'Virtual' : bluetooth ? 'Bluetooth' : hdmi ? 'HDMI' : dp['device.bus'] === 'usb' ? 'USB' : route?.description || 'Built-in',
  };
}

// Streams of one app are shown and changed together (Chrome opens one per tab with sound)
function groupApps(streams) {
  const apps = new Map();
  for (const node of streams) {
    const p = node.info.props;
    const name = (p['application.name'] || p['application.process.binary'] || p['node.name']).replace(/\s*\(.*\)$/, '');
    const key = name.toLowerCase();
    const app = apps.get(key) ?? { key, name, icon: iconData(p['application.icon-name'] || p['application.process.binary']), ids: [], playing: false };
    app.ids.push(node.id);
    app.playing ||= node.info.state === 'running';
    apps.set(key, app);
  }
  return [...apps.values()];
}

export async function readAudio() {
  const objects = await pwDump();
  const nodes = objects.filter((o) => o.type === 'PipeWire:Interface:Node' && o.info?.props);
  const devices = new Map(objects.filter((o) => o.type === 'PipeWire:Interface:Device').map((d) => [d.id, d]));
  const defaults = objects.find((o) => o.type === 'PipeWire:Interface:Metadata' && o.props?.['metadata.name'] === 'default')?.metadata ?? [];
  const defaultName = (key) => defaults.find((m) => m.key === key)?.value?.name;
  const ofClass = (cls) => nodes.filter((n) => n.info.props['media.class'] === cls);

  const sinkName = defaultName('default.audio.sink');
  const sourceName = defaultName('default.audio.source');
  const outputs = ofClass('Audio/Sink').map((n) => ({ id: n.id, ...describeOutput(n, devices), default: n.info.props['node.name'] === sinkName }));
  const source = ofClass('Audio/Source').find((n) => n.info.props['node.name'] === sourceName);
  const mic = source && { id: source.id, name: source.info.props['node.description'] || source.info.props['node.name'] };

  return {
    outputs: await Promise.all(outputs.map(withLevel)),
    apps: await Promise.all(groupApps(ofClass('Stream/Output/Audio')).map(withLevel)),
    mic: mic ? await withLevel(mic) : null,
  };
}

// Calls onChange (debounced) whenever anything in PipeWire changes; returns a stop function
export function watchAudio(onChange) {
  let proc = null;
  let timer = null;
  let restart = null;
  let stopped = false;
  const changed = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 200);
  };
  const start = () => {
    proc = spawn('pw-dump', ['--monitor', '--no-colors'], { stdio: ['ignore', 'pipe', 'ignore'] });
    proc.stdout.on('data', changed);
    proc.on('exit', () => !stopped && (restart = setTimeout(start, 3000)));
  };
  start();
  return () => {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(restart);
    proc?.kill();
  };
}
