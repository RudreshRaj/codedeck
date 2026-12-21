import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { C, S, ERR, encode, decode } from '@codedeck/protocol';
import { config, lanAddress } from './config.js';
import { setupPage } from './setup-page.js';
import { handleHook } from './claude/hooks.js';
import { setDeckOpen } from './claude/approvals.js';
import { caDerPath } from './tls.js';
import { removeFeed, setFeed } from './providers/feeds.js';
import { COMMANDS, sendToDecks } from './providers/remote.js';
import { createPairCode, deviceForKey, listDevices, redeemPairCode, renameDevice, revokeDevice } from './devices.js';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

// The deck's files hold no secrets; everything private goes through the authenticated socket
function serveDeck(req, res) {
  const url = new URL(req.url, 'http://x');
  // Lets the setup page check that this device already trusts the certificate
  if (url.pathname === '/health') {
    return res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' }).end('ok');
  }
  const root = path.resolve(config.deckDist);
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  if (!fs.existsSync(file)) return res.writeHead(503).end('Deck not built: run npm run build');
  const hashed = file.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(file).pipe(res);
}

// Only wrong codes and keys count, so a paired device can reconnect as often as it needs to
const failures = new Map();
function recentFailures(ip) {
  const now = Date.now();
  const recent = (failures.get(ip) ?? []).filter((t) => now - t < 60_000);
  failures.set(ip, recent);
  return recent;
}
const blocked = (ip) => recentFailures(ip).length >= 5;
const failed = (ip) => recentFailures(ip).push(Date.now());

export function startServer(hub, log, tls) {
  const server = https.createServer(tls, serveDeck);
  const adb = http.createServer(serveDeck);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
  // Permission prompts go to the deck only while a paired deck is connected to take them
  const decks = new Set();
  setDeckOpen(() => decks.size > 0);
  for (const s of [server, adb]) {
    s.on('upgrade', (req, socket, head) => {
      if (new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    });
  }
  adb.listen(config.adbPort, '127.0.0.1');
  server.adb = adb;

  wss.on('connection', (ws, req) => {
    const ip = req.socket.remoteAddress;
    let device = null;
    ws.isAlive = true;
    ws.on('pong', () => (ws.isAlive = true));
    const fail = (code, message, close) => {
      ws.send(encode(S.ERROR, { code, message }));
      if (close) ws.close();
    };

    ws.on('message', (raw) => {
      const msg = decode(raw);
      if (!msg) return fail(ERR.BAD_MESSAGE, 'Unreadable message');

      if (msg.type === C.PAIR) {
        if (blocked(ip)) return fail(ERR.RATE_LIMITED, 'Too many wrong attempts, wait a minute', true);
        const paired = redeemPairCode(msg.code, msg.name);
        if (!paired) failed(ip);
        if (!paired) return fail(ERR.BAD_CODE, 'This pairing code is used or expired. Run npm run pair again.', true);
        device = ws.device = paired.device;
        decks.add(ws);
        log(`paired ${device.name} (${ip})`);
        ws.send(encode(S.PAIRED, { key: paired.key, deviceId: device.id }));
        return ws.send(encode(S.READY, { version: config.version }));
      }

      if (msg.type === C.HELLO) {
        if (blocked(ip)) return fail(ERR.RATE_LIMITED, 'Too many wrong attempts, wait a minute', true);
        device = ws.device = deviceForKey(msg.key);
        if (!device) failed(ip);
        if (!device) return fail(ERR.BAD_KEY, 'This device is not paired', true);
        decks.add(ws);
        log(`connected ${device.name} (${ip})`);
        return ws.send(encode(S.READY, { version: config.version }));
      }

      if (!device) return fail(ERR.NOT_READY, 'Pair or say hello first', true);
      if (msg.type === C.SUBSCRIBE) return hub.subscribe(ws, String(msg.topic));
      if (msg.type === C.ACTION) return hub.action(ws, msg);
      if (msg.type === C.UNSUBSCRIBE) return hub.unsubscribe(ws, String(msg.topic));
      fail(ERR.BAD_MESSAGE, `Unknown type ${msg.type}`);
    });

    ws.on('close', () => {
      decks.delete(ws);
      hub.drop(ws);
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) ws.terminate();
      ws.isAlive = false;
      ws.ping();
    }
  }, 30_000);
  wss.on('close', () => clearInterval(heartbeat));

  // A device that does not trust the certificate yet fails here, before any request
  server.on('tlsClientError', (err, socket) => log(`TLS refused by ${socket.remoteAddress}: ${err.code ?? err.message}`));

  server.listen(config.port, '0.0.0.0');
  return server;
}

function readJson(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) reject(new Error('too large'));
      else chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

// Loopback-only: the CLI on this laptop, and Claude Code's hooks
export function startLocalServer() {
  const server = http.createServer(async (req, res) => {
    const json = (status, body) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    const hook = req.method === 'POST' && req.url.match(/^\/hook\/(\w+)$/);
    if (hook) {
      const aborted = new AbortController();
      res.on('close', () => !res.writableFinished && aborted.abort());
      try {
        return json(200, await handleHook(hook[1], await readJson(req), aborted.signal));
      } catch {
        return json(200, {});
      }
    }
    if (req.method === 'POST' && req.url === '/pair') return json(200, createPairCode());
    if (req.method === 'GET' && req.url === '/devices') return json(200, listDevices());
    const revoke = req.method === 'DELETE' && req.url.match(/^\/devices\/([\w-]+)$/);
    if (revoke) return json(200, { removed: revokeDevice(revoke[1]) });
    const rename = req.method === 'PUT' && req.url.match(/^\/devices\/([\w-]+)\/name\/(.+)$/);
    if (rename) return json(200, { renamed: renameDevice(rename[1], decodeURIComponent(rename[2])) });
    const demo = config.demo && req.method === 'POST' && req.url.match(/^\/demo\/(\w+)$/);
    if (demo) return json(200, { done: (await import('./demo/providers.js')).demoEvent(demo[1]) });
    const deck = req.method === 'POST' && req.url.match(/^\/deck\/([\w:]+)$/);
    if (deck) {
      if (!COMMANDS.test(deck[1])) return json(400, { error: 'unknown command' });
      return json(200, { decks: sendToDecks(deck[1]) });
    }
    if (req.method === 'POST' && req.url === '/feed') {
      try {
        const body = await readJson(req, 16 * 1024);
        return json(200, body.remove ? { removed: removeFeed(body.key) } : { feed: setFeed(body) });
      } catch (err) {
        return json(400, { error: err.message });
      }
    }
    json(404, { error: 'not found' });
  });
  server.listen(config.localPort, '127.0.0.1');
  return server;
}

// Plain HTTP for one job: giving a new device the CA certificate before it can trust HTTPS
export function startSetupServer(log) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    log(`setup ${url.pathname} from ${req.socket.remoteAddress}: ${req.headers['user-agent'] ?? ''}`);
    if (url.pathname === '/codedeck-ca.crt') {
      res.writeHead(200, { 'Content-Type': 'application/x-x509-ca-cert', 'Content-Disposition': 'attachment; filename="codedeck-ca.crt"' });
      return fs.createReadStream(caDerPath).pipe(res);
    }
    const code = url.searchParams.get('pair') ?? '';
    const deckUrl = `https://${lanAddress()}:${config.port}/${/^[\w-]+$/.test(code) ? `#pair=${code}` : ''}`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(setupPage(deckUrl));
  });
  server.listen(config.setupPort, '0.0.0.0');
  return server;
}
