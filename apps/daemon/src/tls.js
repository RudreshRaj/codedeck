import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { config, lanAddresses } from './config.js';

const dir = path.join(config.dir, 'tls');
const file = (name) => path.join(dir, name);
const openssl = (...args) => execFileSync('openssl', args, { stdio: ['ignore', 'pipe', 'pipe'] });

// No name constraints: Android rejects a CA that has them. The CA key stays on this laptop, readable only by me.
const CA_CONF = `[req]
distinguished_name = dn
x509_extensions = ext
prompt = no
[dn]
CN = CodeDeck local CA
[ext]
basicConstraints = critical, CA:TRUE, pathlen:0
keyUsage = critical, keyCertSign, cRLSign
subjectKeyIdentifier = hash
`;

function ensureCa() {
  if (fs.existsSync(file('ca.crt'))) return;
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(file('ca.cnf'), CA_CONF);
  openssl('req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes', '-sha256', '-days', '3650',
    '-keyout', file('ca.key'), '-out', file('ca.crt'), '-config', file('ca.cnf'));
  fs.chmodSync(file('ca.key'), 0o600);
  openssl('x509', '-in', file('ca.crt'), '-outform', 'der', '-out', file('ca.der'));
}

function wantedNames() {
  const host = os.hostname().toLowerCase();
  return { ips: [...lanAddresses(), '127.0.0.1'].sort(), dns: [`${host}.local`, 'localhost'] };
}

function serverCertCurrent(names) {
  try {
    const meta = JSON.parse(fs.readFileSync(file('server.json'), 'utf8'));
    const fresh = meta.expires - Date.now() > 30 * 24 * 3600 * 1000;
    return fresh && names.ips.every((ip) => meta.ips.includes(ip));
  } catch {
    return false;
  }
}

// Browsers accept at most 398 days for a server certificate, so it renews itself well before that
function issueServerCert(names) {
  const san = [...names.ips.map((ip) => `IP:${ip}`), ...names.dns.map((d) => `DNS:${d}`)].join(', ');
  fs.writeFileSync(file('server.cnf'), `[req]
distinguished_name = dn
prompt = no
[dn]
CN = CodeDeck
[ext]
basicConstraints = critical, CA:FALSE
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always
subjectAltName = ${san}
`);
  openssl('req', '-new', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes',
    '-keyout', file('server.key'), '-out', file('server.csr'), '-config', file('server.cnf'));
  openssl('x509', '-req', '-in', file('server.csr'), '-CA', file('ca.crt'), '-CAkey', file('ca.key'), '-CAcreateserial',
    '-days', '390', '-sha256', '-extfile', file('server.cnf'), '-extensions', 'ext', '-out', file('server.crt'));
  fs.chmodSync(file('server.key'), 0o600);
  fs.writeFileSync(file('server.json'), JSON.stringify({ ips: names.ips, expires: Date.now() + 390 * 24 * 3600 * 1000 }));
}

export function loadTls() {
  ensureCa();
  const names = wantedNames();
  if (!serverCertCurrent(names)) issueServerCert(names);
  return { key: fs.readFileSync(file('server.key')), cert: fs.readFileSync(file('server.crt')) };
}

export const caDerPath = file('ca.der');
