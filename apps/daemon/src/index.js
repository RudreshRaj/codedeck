import { config, lanAddress, lanAddresses } from './config.js';
import { createHub } from './hub.js';
import { providers } from './providers/index.js';
import { startLocalServer, startServer, startSetupServer } from './server.js';
import { loadTls } from './tls.js';
import { watchAdb } from './adb-watch.js';
import { keepWifiConnected } from './adb-wifi.js';
import { captureNotifications } from './providers/notifications.js';

const log = (...args) => console.log(new Date().toLocaleTimeString(), ...args);

const hub = createHub(config.demo ? (await import('./demo/providers.js')).demoProviders : providers, log);
const server = startServer(hub, log, loadTls());

// Wi-Fi can hand the laptop a new address; the certificate follows it without a restart
let addresses = lanAddresses().join();
setInterval(() => {
  const now = lanAddresses().join();
  if (now === addresses) return;
  addresses = now;
  server.setSecureContext(loadTls());
  log(`address changed: https://${lanAddress()}:${config.port}`);
}, 15_000);
const local = startLocalServer();
const setup = startSetupServer(log);
const adbWatch = config.adb ? watchAdb(log) : null;
const wifiWatch = config.adb ? keepWifiConnected(log) : null;
if (!config.demo) captureNotifications();

server.on('listening', () =>
  log(config.demo ? `CodeDeck demo on http://localhost:${config.adbPort}` : `CodeDeck ${config.version} on https://${lanAddress()}:${config.port}`),
);
for (const s of [server, server.adb, local, setup]) {
  s.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${err.port} is in use: is CodeDeck already running?` : err);
    process.exit(1);
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    server.adb.close();
    local.close();
    setup.close();
    adbWatch?.stop();
    wifiWatch?.stop();
    process.exit(0);
  });
}
