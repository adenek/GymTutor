/** Relais photo éphémère : aucun accès au serveur principal ni au profil de l'élève. */
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import * as fs from 'node:fs';
import path from 'node:path';

const FIVE_MINUTES = 5 * 60 * 1000;
const MAX_BODY = 9 * 1024 * 1024;
const ASSETS = new Map([
  ['/', ['phone-upload.html', 'text/html']],
  ['/phone-upload.html', ['phone-upload.html', 'text/html']],
  ['/phone-upload.js', ['phone-upload.js', 'text/javascript']],
  ['/photo-tools.js', ['photo-tools.js', 'text/javascript']],
  ['/phone-upload.css', ['phone-upload.css', 'text/css']],
]);

export class PhoneTransferError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function send(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, { ...headers(), 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body),
    ...(status >= 400 ? { Connection: 'close' } : {}) });
  response.end(body);
}
function headers() {
  return { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
}
function privateAddress(address) {
  const parts = address.split('.').map(Number);
  return parts.length === 4 && parts.every(n => Number.isInteger(n) && n >= 0 && n <= 255) &&
    (parts[0] === 10 || parts[0] === 192 && parts[1] === 168 || parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31);
}
export function lanAddresses(interfaces = networkInterfaces()) {
  const seen = new Set(), addresses = [];
  for (const [label, entries] of Object.entries(interfaces)) for (const entry of entries || []) {
    if (entry.internal || !['IPv4', 4].includes(entry.family) || !privateAddress(entry.address) || seen.has(entry.address)) continue;
    seen.add(entry.address); addresses.push({ label, address: entry.address });
  }
  // Les interfaces physiques apparaissent avant les réseaux de machines virtuelles/VPN.
  return addresses.sort((a, b) => Number(/virtual|vethernet|vmware|docker|vpn|wsl/i.test(a.label)) - Number(/virtual|vethernet|vmware|docker|vpn|wsl/i.test(b.label)));
}

export class PhoneTransfers {
  constructor({ root, validateImage, now = Date.now, interfaces = networkInterfaces, ttl = FIVE_MINUTES, maxSessions = 4 } = {}) {
    this.root = root; this.validateImage = validateImage; this.now = now; this.interfaces = interfaces;
    this.ttl = ttl; this.maxSessions = maxSessions; this.sessions = new Map();
    this.relay = null; this.starting = null; this.timer = null; this.closed = false; this.uploads = 0;
  }
  prune() {
    for (const [id, session] of this.sessions) if (session.expiresAt <= this.now()) this.sessions.delete(id);
    if (!this.sessions.size && !this.starting) this.stopRelay();
  }
  stopRelay() {
    clearInterval(this.timer); this.timer = null;
    const relay = this.relay; this.relay = null;
    if (relay) { relay.close(); relay.closeAllConnections(); }
  }
  async start() {
    if (this.closed) throw new PhoneTransferError('Le transfert est fermé. Relance GymTutor.', 503);
    if (this.relay) return;
    if (this.starting) return this.starting;
    const addresses = lanAddresses(this.interfaces());
    if (!addresses.length) throw new PhoneTransferError('Connecte cet ordinateur au même réseau Wi-Fi que ton téléphone, puis réessaie.', 503);
    this.starting = (async () => {
      const relay = createServer((request, response) => { void this.handle(request, response, relay); });
      relay.requestTimeout = 30_000; relay.headersTimeout = 10_000; relay.maxConnections = 12;
      try {
        await new Promise((resolve, reject) => {
          relay.once('error', reject);
          relay.listen(0, '0.0.0.0', () => { relay.off('error', reject); resolve(); });
        });
      } catch {
        throw new PhoneTransferError('Le transfert ne peut pas démarrer. Vérifie les autorisations réseau de Node.js sur le réseau privé.', 503);
      }
      if (this.closed) { relay.close(); throw new PhoneTransferError('Le transfert est fermé.', 503); }
      this.addresses = addresses; this.relay = relay;
      relay.on('error', () => { this.sessions.clear(); this.stopRelay(); });
      this.timer = setInterval(() => this.prune(), 1000); this.timer.unref();
    })();
    try { await this.starting; } finally { this.starting = null; }
  }
  async create() {
    this.prune();
    if (this.closed) throw new PhoneTransferError('Le transfert est fermé. Relance GymTutor.', 503);
    if (this.sessions.size >= this.maxSessions) throw new PhoneTransferError('Ferme un autre transfert photo avant de recommencer.', 429);
    const id = randomBytes(24).toString('base64url'), token = randomBytes(32).toString('base64url');
    const expiresAt = this.now() + this.ttl;
    const session = { id, token, expiresAt, status: 'waiting', uploading: false };
    // Réserver avant de démarrer : annuler une ancienne session ne doit pas fermer
    // le relais pendant que cette création attend sa disponibilité.
    this.sessions.set(id, session);
    try {
      await this.start();
      if (this.closed) throw new PhoneTransferError('Le transfert est fermé. Relance GymTutor.', 503);
      if (this.sessions.get(id) !== session || expiresAt <= this.now()) throw new PhoneTransferError('Ce transfert a expiré ou a été annulé. Crée un nouveau QR code.', 410);
      const port = this.relay?.address()?.port;
      if (!port) throw new PhoneTransferError('Le transfert est indisponible. Crée un nouveau QR code.', 503);
      return { id, expiresAt, links: this.addresses.map(({ label, address }) => ({ label, url: `http://${address}:${port}/#${token}` })) };
    } catch (error) {
      this.sessions.delete(id); this.prune();
      throw error;
    }
  }
  get(id) {
    this.prune();
    const session = this.sessions.get(id);
    if (!session) throw new PhoneTransferError('Ce transfert a expiré ou a été annulé. Crée un nouveau QR code.', 410);
    return { status: session.status, expiresAt: session.expiresAt,
      ...(session.status === 'received' ? { image: session.image, fileName: session.fileName } : {}) };
  }
  cancel(id) { this.sessions.delete(id); this.prune(); }
  close() { this.closed = true; this.sessions.clear(); this.stopRelay(); }
  async handle(request, response, relay) {
    try {
      const port = relay.address()?.port, host = (request.headers.host || '').toLowerCase();
      if (!this.addresses.some(({ address }) => host === `${address}:${port}`)) throw new PhoneTransferError('Cette adresse de transfert n’est pas autorisée.', 403);
      if (request.headers.origin && request.headers.origin !== `http://${host}`) throw new PhoneTransferError('Cette origine n’est pas autorisée.', 403);
      const pathname = new URL(request.url, `http://${host}`).pathname;
      if (['GET', 'HEAD'].includes(request.method)) {
        const asset = ASSETS.get(pathname);
        if (!asset) throw new PhoneTransferError('Cette page n’existe pas.', 404);
        const [file, type] = asset, target = path.join(this.root, 'static', file);
        if (!fs.existsSync(target)) throw new PhoneTransferError('La page de transfert est indisponible. Relance GymTutor.', 503);
        const body = fs.readFileSync(target);
        response.writeHead(200, { ...headers(), 'Content-Type': type + '; charset=utf-8', 'Content-Length': body.length });
        response.end(request.method === 'HEAD' ? undefined : body); return;
      }
      if (request.method !== 'POST' || pathname !== '/upload') throw new PhoneTransferError('Cette fonction n’est pas disponible.', 404);
      if (request.headers.origin !== `http://${host}`) throw new PhoneTransferError('Ouvre le lien de transfert sur ton téléphone.', 403);
      if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')) throw new PhoneTransferError('Le format de la photo n’est pas valide.', 415);
      const authorization = request.headers.authorization || '';
      const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization)?.[1];
      const session = token && [...this.sessions.values()].find(item => item.token === token);
      if (!session || session.expiresAt <= this.now()) throw new PhoneTransferError('Ce lien a expiré ou a été annulé. Affiche un nouveau QR code sur l’ordinateur.', 410);
      if (session.status !== 'waiting') throw new PhoneTransferError('Cette photo a déjà été envoyée. Tu peux reprendre sur l’ordinateur.', 409);
      if (session.uploading || this.uploads >= 2) throw new PhoneTransferError('Un envoi est déjà en cours. Patiente puis réessaie.', 429);
      if (Number(request.headers['content-length']) > MAX_BODY) throw new PhoneTransferError('Cette photo est trop lourde.', 413);
      session.uploading = true; this.uploads++;
      try {
        const chunks = []; let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > MAX_BODY) throw new PhoneTransferError('Cette photo est trop lourde.', 413);
          chunks.push(chunk);
        }
        let payload;
        try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new PhoneTransferError('La photo n’a pas pu être lue. Réessaie.'); }
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new PhoneTransferError('La photo n’est pas valide.');
        try { this.validateImage(payload.image); } catch (error) { throw new PhoneTransferError(error.message || 'La photo n’est pas valide.'); }
        if (session.expiresAt <= this.now() || this.sessions.get(session.id) !== session) throw new PhoneTransferError('Ce lien a expiré ou a été annulé.', 410);
        session.image = payload.image;
        session.fileName = typeof payload.fileName === 'string' ? payload.fileName.replace(/[\x00-\x1f\x7f]/g, '').slice(0, 180) || 'Photo du téléphone' : 'Photo du téléphone';
        session.status = 'received'; send(response, 200, { ok: true });
      } finally { session.uploading = false; this.uploads--; }
    } catch (error) {
      if (response.destroyed || response.writableEnded) return;
      send(response, error instanceof PhoneTransferError ? error.status : 500,
        { error: error instanceof PhoneTransferError ? error.message : 'Le transfert a échoué. Réessaie.' });
    }
  }
}
