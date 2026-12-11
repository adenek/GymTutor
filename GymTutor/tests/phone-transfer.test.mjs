import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer, TutorApplication } from '../server.mjs';
import { lanAddresses, PhoneTransfers } from '../phone-transfer.mjs';

const IMAGE = 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1]).toString('base64');
const NETWORK = { 'Wi-Fi': [{ family: 'IPv4', internal: false, address: '192.168.10.2' }] };

async function fixture(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtutor-phone-'));
  fs.mkdirSync(path.join(root, 'static'));
  for (const name of ['phone-upload.html', 'phone-upload.js', 'photo-tools.js', 'phone-upload.css']) fs.writeFileSync(path.join(root, 'static', name), name);
  fs.writeFileSync(path.join(root, 'static', 'index.html'), 'private app');
  const app = { root, validateImage: TutorApplication.prototype.validateImage, publicConfiguration: () => ({ private: true }) };
  const server = createServer({ app, watch: false, phoneTransferOptions: { interfaces: () => NETWORK, ...options } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    assert.ok(path.resolve(root).startsWith(path.resolve(os.tmpdir()) + path.sep + 'gymtutor-phone-'));
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { server, base };
}
async function create(base) {
  const response = await fetch(base + '/api/phone-transfer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  return { status: response.status, ...(await response.json()) };
}
function relayRequest(session, { pathname = '/upload', method = 'POST', body = JSON.stringify({ image: IMAGE, fileName: 'Mon exercice.png' }), headers = {} } = {}) {
  const link = new URL(session.links[0].url), token = link.hash.slice(1);
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: link.port, path: pathname, method,
      headers: { Host: link.host, Origin: link.origin, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...headers } }, response => {
      let raw = ''; response.setEncoding('utf8'); response.on('data', chunk => { raw += chunk; });
      response.on('end', () => { let data; try { data = JSON.parse(raw); } catch { data = raw; } resolve({ status: response.statusCode, data, headers: response.headers }); });
    });
    req.on('error', reject); req.setTimeout(3000, () => req.destroy(new Error('relay timeout')));
    req.end(['GET', 'HEAD'].includes(method) ? undefined : body);
  });
}

test('QR téléphone : transfert unique, aperçu récupérable et annulation libérant le relais', async t => {
  const { base } = await fixture(t), session = await create(base);
  assert.equal(session.status, 201); assert.match(session.id, /^[A-Za-z0-9_-]{32}$/);
  const link = new URL(session.links[0].url);
  assert.equal(link.hostname, '192.168.10.2'); assert.match(link.hash, /^#[A-Za-z0-9_-]{43}$/);
  assert.ok(session.expiresAt > Date.now() + 290_000);
  const waiting = await fetch(base + '/api/phone-transfer/' + session.id).then(r => r.json());
  assert.equal(waiting.status, 'waiting'); assert.equal(waiting.image, undefined);
  assert.deepEqual((await relayRequest(session)).data, { ok: true });
  assert.equal((await relayRequest(session)).status, 409);
  const preview = await fetch(base + '/api/phone-transfer/' + session.id).then(r => r.json());
  assert.equal(preview.status, 'received'); assert.equal(preview.image, IMAGE); assert.equal(preview.fileName, 'Mon exercice.png');
  assert.deepEqual(await fetch(base + '/api/phone-transfer/' + session.id).then(r => r.json()), preview);
  assert.equal((await fetch(base + '/api/phone-transfer/' + session.id, { method: 'DELETE' })).status, 200);
  assert.equal((await fetch(base + '/api/phone-transfer/' + session.id)).status, 410);
  await assert.rejects(relayRequest(session), /ECONNREFUSED|ECONNRESET|socket hang up/);
});

test('relais téléphone : seuls les quatre assets dédiés sont accessibles, application toujours locale', async t => {
  const { base } = await fixture(t), session = await create(base);
  for (const pathname of ['/', '/phone-upload.html', '/phone-upload.js', '/photo-tools.js', '/phone-upload.css']) {
    const result = await relayRequest(session, { pathname, method: 'GET' });
    assert.equal(result.status, 200, pathname); assert.equal(result.headers['cache-control'], 'no-store');
    assert.ok(result.headers['content-security-policy'].includes("connect-src 'self'"));
  }
  for (const pathname of ['/api/config', '/api/progress', '/index.html', '/server.mjs', '/.env', '/static/app.js', '/%2e%2e/server.mjs']) {
    assert.equal((await relayRequest(session, { pathname, method: 'GET' })).status, 404, pathname);
  }
  assert.equal((await fetch(base + '/api/config')).status, 200);
  assert.equal((await relayRequest({ links: [{ url: base }] }, { pathname: '/api/config', method: 'GET', headers: { Host: '192.168.10.2:' + new URL(base).port } })).status, 403);
});

test('relais téléphone : secret, origine et Host vérifiés avant tout envoi', async t => {
  const { base } = await fixture(t), session = await create(base);
  assert.equal((await relayRequest(session, { headers: { Host: 'attacker.example' } })).status, 403);
  assert.equal((await relayRequest(session, { headers: { Origin: 'https://attacker.example' } })).status, 403);
  assert.equal((await relayRequest(session, { headers: { Origin: '' } })).status, 403);
  assert.equal((await relayRequest(session, { headers: { Authorization: '' } })).status, 410);
  assert.equal((await relayRequest(session, { headers: { Authorization: 'Bearer ' + 'x'.repeat(43) } })).status, 410);
  assert.equal((await relayRequest(session, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await relayRequest(session, { method: 'PUT' })).status, 404);
  assert.equal((await relayRequest(session)).status, 200);
});

test('photo invalide ou trop lourde refusée ; le lien permet ensuite de réessayer', async t => {
  const { base } = await fixture(t), session = await create(base);
  assert.equal((await relayRequest(session, { body: 'invalid JSON' })).status, 400);
  assert.equal((await relayRequest(session, { body: JSON.stringify({ image: 'data:image/png;base64,YWJj' }) })).status, 400);
  assert.equal((await relayRequest(session, { body: '{}', headers: { 'Content-Length': String(10 * 1024 * 1024) } })).status, 413);
  const valid = await relayRequest(session, { body: JSON.stringify({ image: IMAGE, fileName: 'a\u0000b.png' }) });
  assert.equal(valid.status, 200);
  assert.equal((await fetch(base + '/api/phone-transfer/' + session.id).then(r => r.json())).fileName, 'ab.png');
});

test('expiration effective aussi pendant la réception ; aucune photo récupérable ensuite', async t => {
  let time = Date.now();
  const { base } = await fixture(t, { now: () => time, ttl: 5000 }), session = await create(base);
  time += 5001;
  assert.equal((await relayRequest(session)).status, 410);
  assert.equal((await fetch(base + '/api/phone-transfer/' + session.id)).status, 410);
  const next = await create(base); assert.equal(next.status, 201);
});

test('transferts simultanés limités et une session ne reçoit pas la photo d’une autre', async t => {
  const { base } = await fixture(t);
  const sessions = await Promise.all(Array.from({ length: 5 }, () => create(base)));
  assert.equal(sessions.filter(s => s.status === 201).length, 4); assert.equal(sessions.filter(s => s.status === 429).length, 1);
  const [first, second] = sessions.filter(s => s.status === 201);
  assert.equal((await relayRequest(first)).status, 200);
  assert.equal((await fetch(base + '/api/phone-transfer/' + second.id).then(r => r.json())).status, 'waiting');
});

test('sans adresse privée, message utile et aucune ouverture réseau ; IPv6 et interfaces publiques ignorées', async t => {
  const { base } = await fixture(t, { interfaces: () => ({ Ethernet: [{ family: 'IPv4', internal: false, address: '8.8.8.8' }] }) });
  const result = await create(base); assert.equal(result.status, 503); assert.match(result.error, /même réseau Wi-Fi/);
  assert.deepEqual(lanAddresses({ loopback: [{ family: 'IPv4', internal: true, address: '127.0.0.1' }],
    public: [{ family: 'IPv4', address: '8.8.8.8' }], v6: [{ family: 'IPv6', address: 'fe80::1' }],
    'vEthernet': [{ family: 4, address: '172.20.1.1' }], 'Wi-Fi': NETWORK['Wi-Fi'] }),
  [{ label: 'Wi-Fi', address: '192.168.10.2' }, { label: 'vEthernet', address: '172.20.1.1' }]);
});

test('fermer le serveur principal ferme aussi le relais et efface les photos en attente', async t => {
  const { base, server } = await fixture(t), session = await create(base);
  await relayRequest(session);
  server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  await assert.rejects(relayRequest(session), /ECONNREFUSED|ECONNRESET|socket hang up/);
});

test('annuler la dernière ancienne session pendant une création conserve le relais de la nouvelle', async t => {
  const transfers = new PhoneTransfers({ root: process.cwd(), validateImage: TutorApplication.prototype.validateImage, interfaces: () => NETWORK });
  t.after(() => transfers.close());
  const first = await transfers.create(), oldPort = new URL(first.links[0].url).port;
  const pending = transfers.create();
  transfers.cancel(first.id);
  const next = await pending;
  assert.equal(new URL(next.links[0].url).port, oldPort);
  assert.equal(transfers.sessions.size, 1); assert.equal(transfers.get(next.id).status, 'waiting');
  assert.equal((await relayRequest(next)).status, 200);
  transfers.cancel(next.id);
  assert.equal(transfers.sessions.size, 0); assert.equal(transfers.relay, null); assert.equal(transfers.timer, null);
});

for (const existing of [false, true]) test('fermer pendant la création ' + (existing ? 'avec un relais existant' : 'du premier relais') + ' ne laisse ni session ni serveur', async t => {
  const transfers = new PhoneTransfers({ root: process.cwd(), validateImage: TutorApplication.prototype.validateImage, interfaces: () => NETWORK });
  t.after(() => transfers.close());
  if (existing) await transfers.create();
  const pending = transfers.create();
  transfers.close();
  await assert.rejects(pending, /transfert est fermé/);
  assert.equal(transfers.sessions.size, 0); assert.equal(transfers.relay, null); assert.equal(transfers.starting, null); assert.equal(transfers.timer, null);
  await assert.rejects(transfers.create(), /transfert est fermé/);
  assert.equal(transfers.sessions.size, 0);
});

test('échecs de démarrage nettoyés : aucune réservation orpheline et nouvel essai possible', async t => {
  let connected = false;
  const transfers = new PhoneTransfers({ root: process.cwd(), validateImage: TutorApplication.prototype.validateImage, interfaces: () => connected ? NETWORK : {} });
  t.after(() => transfers.close());
  for (let attempt = 0; attempt < 5; attempt++) await assert.rejects(transfers.create(), /même réseau Wi-Fi/);
  assert.equal(transfers.sessions.size, 0); assert.equal(transfers.relay, null); assert.equal(transfers.starting, null); assert.equal(transfers.timer, null);
  connected = true;
  const session = await transfers.create();
  assert.equal(transfers.sessions.size, 1); assert.equal((await relayRequest(session)).status, 200);
});
