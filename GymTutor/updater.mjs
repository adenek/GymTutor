/** Version packages contain application files only. Learner data is never part of a release. */
import * as fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

export const MAX_PACKAGE = 40 * 1024 * 1024;
export class UpdateError extends Error {}
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function versionParts(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(version)) throw new UpdateError('Le numéro de version est invalide.');
  return version.split('.').map(Number);
}
export function newer(a, b) {
  const left = versionParts(a), right = versionParts(b);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] > right[i];
  return false;
}
export function httpsURL(value, base) {
  let url;
  try { url = new URL(value, base); } catch { throw new UpdateError('Indique une adresse HTTPS valide pour les versions.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw new UpdateError('Les versions doivent provenir d’une adresse HTTPS sans identifiants ni fragment.');
  return url.href;
}
export function sourceURL(value) {
  const url = new URL(httpsURL(value));
  // Public GitHub repository URLs are a shortcut to the release manifest asset.
  if (url.hostname === 'github.com' && /^\/[^/]+\/[^/]+\/?$/.test(url.pathname) && !url.search) {
    url.pathname = url.pathname.replace(/\/$/, '').replace(/\.git$/, '') + '/releases/latest/download/gymtutor-update.json';
  }
  return url.href;
}
export function releasePath(name) {
  if (name === '.env.example') return true;
  if (typeof name !== 'string' || name.length > 240 || name.includes('\\') || name.split('/').some(part => !part || part.startsWith('.') || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part))) return false;
  if (name.split('/').some(part => part.endsWith('.') || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) return false;
  if (/^(static|curriculum)\//.test(name)) return true;
  return /^(?:[a-zA-Z0-9_-]+\.mjs|(?:run|dev)\.bat|package\.json|README\.md)$/.test(name);
}
function safeTarget(root, name) {
  if (!releasePath(name)) throw new UpdateError('Un fichier de la version vise un emplacement interdit.');
  const target = path.resolve(root, name), relative = path.relative(root, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new UpdateError('Chemin de mise à jour interdit.');
  let current = root;
  for (const part of relative.split(path.sep)) {
    current = path.join(current, part);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) throw new UpdateError('La mise à jour refuse les liens symboliques.');
  }
  return target;
}
function applicationTarget(root, name, dataDir) {
  const target = safeTarget(root, name), relative = path.relative(path.resolve(dataDir), target);
  if (!relative || (!relative.startsWith('..') && !path.isAbsolute(relative))) throw new UpdateError('Un fichier de version ne peut pas remplacer des données personnelles.');
  return target;
}
/** One server per installation prevents an update from copying a database still open elsewhere. */
export function acquireAppLock(root) {
  const filename = path.join(root, '.gymtutor.lock');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.writeFileSync(filename, JSON.stringify({ pid: process.pid }), { flag: 'wx' });
      return () => { if (readJSON(filename)?.pid === process.pid) fs.unlinkSync(filename); };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const owner = readJSON(filename);
      if (!Number.isInteger(owner?.pid) || owner.pid < 1) throw new UpdateError('Le verrou de GymTutor est invalide. Vérifie qu’aucune fenêtre du serveur n’est ouverte.');
      try { process.kill(owner.pid, 0); }
      catch (error) {
        if (error.code === 'ESRCH') { fs.unlinkSync(filename); continue; }
        throw new UpdateError('GymTutor est déjà ouvert ou son état ne peut pas être vérifié. Ferme l’autre fenêtre du serveur avant de relancer.');
      }
      throw new UpdateError('GymTutor est déjà ouvert. Utilise la fenêtre existante ou ferme-la avant de relancer.');
    }
  }
  throw new UpdateError('GymTutor n’a pas pu réserver son dossier.');
}
export function parsePackage(bytes, expectedVersion) {
  if (bytes.length > MAX_PACKAGE) throw new UpdateError('La version dépasse la taille autorisée.');
  let bundle;
  try { bundle = JSON.parse(bytes.toString('utf8')); } catch { throw new UpdateError('Le fichier de version est illisible.'); }
  if (bundle?.application !== 'GymTutor' || bundle.format !== 1 || !Array.isArray(bundle.files) || !bundle.files.length || bundle.files.length > 5000) throw new UpdateError('Ce fichier n’est pas une version GymTutor.');
  versionParts(bundle.version);
  if (expectedVersion && bundle.version !== expectedVersion) throw new UpdateError('La version téléchargée ne correspond pas à la version annoncée.');
  const names = new Set(); let total = 0;
  const files = bundle.files.map(file => {
    if (!releasePath(file?.path) || names.has(file.path.toLowerCase()) || typeof file.content !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(file.content)) throw new UpdateError('La liste des fichiers de version est invalide.');
    names.add(file.path.toLowerCase());
    const bytes = Buffer.from(file.content, 'base64'); total += bytes.length;
    if (total > MAX_PACKAGE || digest(bytes) !== file.sha256) throw new UpdateError('Un fichier téléchargé est endommagé (SHA256).');
    return { path: file.path, bytes };
  });
  const required = ['package.json', 'server.mjs', 'launcher.mjs', 'updater.mjs', 'static/index.html', 'static/app.js',
    ...['math', 'physics', 'chemistry', 'biology', 'czech-literature'].map(subject => `curriculum/${subject}.json`)];
  if (required.some(name => !files.some(file => file.path === name))) throw new UpdateError('La version est incomplète.');
  let pkg;
  try { pkg = JSON.parse(files.find(file => file.path === 'package.json').bytes); } catch { throw new UpdateError('Le descriptif de version est invalide.'); }
  if (pkg.name !== 'gymtutor' || pkg.version !== bundle.version) throw new UpdateError('Le descriptif ne correspond pas à la version.');
  return { version: bundle.version, files };
}
export function atomicJSON(filename, value) {
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const temporary = filename + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2));
  fs.renameSync(temporary, filename);
}
function readJSON(filename) { try { return JSON.parse(fs.readFileSync(filename, 'utf8')); } catch { return null; } }
export function updateDirectory(dataDir) { return path.join(dataDir, 'updates'); }
export class AppUpdater {
  constructor({ root, dataDir, source = '', fetchImpl = globalThis.fetch, enabled = false }) {
    this.root = root; this.dataDir = dataDir; this.directory = updateDirectory(dataDir);
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    this.defaultSource = source || pkg.updateSource || ''; this.fetchImpl = fetchImpl; this.enabled = enabled;
    this.bootId = randomUUID(); this.available = null; this.busy = false;
    this.version = pkg.version;
    versionParts(this.version);
  }
  source() { return readJSON(path.join(this.directory, 'source.json'))?.url || this.defaultSource; }
  status() {
    return { version: this.version, source: this.source(), enabled: this.enabled, busy: this.busy, boot_id: this.bootId,
      available: this.available && { version: this.available.version, notes: this.available.notes },
      last_result: readJSON(path.join(this.directory, 'result.json')) };
  }
  setSource(value) {
    if (this.busy) throw new UpdateError('Une mise à jour est déjà en cours.');
    if (typeof value !== 'string' || value.length > 2048) throw new UpdateError('L’adresse des versions est invalide.');
    const url = value.trim() ? sourceURL(value.trim()) : '';
    atomicJSON(path.join(this.directory, 'source.json'), { url });
    this.available = null; return this.status();
  }
  async download(url, limit) {
    let response;
    const signal = AbortSignal.timeout(60000);
    try {
      for (let redirects = 0; redirects < 6; redirects++) {
        response = await this.fetchImpl(httpsURL(url), { redirect: 'manual', signal, headers: { Accept: 'application/json', 'User-Agent': 'GymTutor-Updater' } });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
          const location = response.headers.get('location');
          await response.body?.cancel();
          if (!location) throw new UpdateError('Le serveur de versions a renvoyé un lien incomplet.');
          url = httpsURL(location, url); continue;
        }
        if (!response.ok) throw new UpdateError(`Le serveur de versions est indisponible (HTTP ${response.status}).`);
        if (Number(response.headers.get('content-length')) > limit) { await response.body?.cancel(); throw new UpdateError('Le téléchargement dépasse la taille autorisée.'); }
        const chunks = []; let size = 0;
        for await (const chunk of response.body) {
          size += chunk.length;
          if (size > limit) throw new UpdateError('Le téléchargement dépasse la taille autorisée.');
          chunks.push(chunk);
        }
        return Buffer.concat(chunks);
      }
      throw new UpdateError('Le serveur de versions redirige trop de fois la demande.');
    } catch (error) {
      if (error instanceof UpdateError) throw error;
      throw new UpdateError('Impossible de télécharger la version. Vérifie la connexion Internet et l’adresse des versions.');
    }
  }
  async check() {
    if (this.busy) throw new UpdateError('Une mise à jour est déjà en cours.');
    this.busy = true; this.available = null;
    try {
      if (!this.source()) throw new UpdateError('Configure d’abord l’adresse des versions.');
      const source = sourceURL(this.source());
      let manifest;
      try { manifest = JSON.parse((await this.download(source, 64 * 1024)).toString('utf8')); }
      catch (error) { if (error instanceof UpdateError) throw error; throw new UpdateError('Le catalogue des versions est illisible.'); }
      if (manifest?.application !== 'GymTutor' || manifest.format !== 1 || typeof manifest.package !== 'string' || !/^[a-f0-9]{64}$/.test(manifest.sha256)) throw new UpdateError('Le catalogue des versions est invalide.');
      versionParts(manifest.version);
      if (manifest.min_node && newer(manifest.min_node, process.versions.node)) throw new UpdateError('Cette version nécessite un Node.js plus récent. Relance run.bat après avoir installé un runtime compatible.');
      if (newer(manifest.version, this.version)) this.available = { version: manifest.version, url: httpsURL(manifest.package, source), sha256: manifest.sha256,
        notes: typeof manifest.notes === 'string' ? manifest.notes.slice(0, 4000) : '' };
    } finally { this.busy = false; }
    return this.status();
  }
  async stage(version) {
    if (!this.enabled) throw new UpdateError('Relance GymTutor avec run.bat ou npm start pour installer les versions.');
    if (this.busy) throw new UpdateError('Une mise à jour est déjà en cours.');
    if (!this.available || version !== this.available.version) throw new UpdateError('Vérifie les versions disponibles avant de lancer la mise à jour.');
    this.busy = true;
    try {
      const bytes = await this.download(this.available.url, MAX_PACKAGE);
      if (digest(bytes) !== this.available.sha256) throw new UpdateError('Le téléchargement est endommagé ou a changé (SHA256). Vérifie de nouveau les versions.');
      const bundle = parsePackage(bytes, version);
      for (const file of bundle.files) applicationTarget(this.root, file.path, this.dataDir);
      fs.mkdirSync(this.directory, { recursive: true });
      fs.writeFileSync(path.join(this.directory, 'staged.json'), bytes);
      atomicJSON(path.join(this.directory, 'pending.json'), { version, sha256: digest(bytes) });
      return { restarting: true, version };
    } catch (error) { this.busy = false; throw error; }
  }
}

function copyData(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const name of fs.readdirSync(source)) {
    if (name === 'updates') continue;
    fs.cpSync(path.join(source, name), path.join(destination, name), { recursive: true, dereference: false, errorOnExist: false });
  }
}
function writeApplicationFile(root, name, bytes) {
  const target = safeTarget(root, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = target + '.gymtutor-tmp';
  fs.writeFileSync(temporary, bytes, { flag: 'wx' });
  try { fs.renameSync(temporary, target); } finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}
export function installStaged(root, dataDir) {
  const directory = updateDirectory(dataDir), pending = readJSON(path.join(directory, 'pending.json'));
  if (!pending) throw new UpdateError('Aucune version téléchargée n’est prête.');
  const bytes = fs.readFileSync(path.join(directory, 'staged.json'));
  if (digest(bytes) !== pending.sha256) throw new UpdateError('La version préparée a été modifiée.');
  const bundle = parsePackage(bytes, pending.version);
  const backupName = randomUUID(), backup = path.join(directory, 'backups', backupName);
  fs.mkdirSync(path.join(backup, 'files'), { recursive: true });
  const files = bundle.files.map(file => {
    const target = applicationTarget(root, file.path, dataDir), existed = fs.existsSync(target);
    if (existed) {
      const saved = path.join(backup, 'files', file.path); fs.mkdirSync(path.dirname(saved), { recursive: true }); fs.copyFileSync(target, saved);
    }
    return { path: file.path, existed };
  });
  // The server (and SQLite) has closed before the launcher calls this function.
  copyData(dataDir, path.join(backup, 'data'));
  const journal = { backup: backupName, files, version: bundle.version, from_version: JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version };
  atomicJSON(path.join(directory, 'journal.json'), journal);
  try {
    for (const file of bundle.files) writeApplicationFile(root, file.path, file.bytes);
  } catch (error) { rollbackUpdate(root, dataDir); throw error; }
  return journal;
}
export function rollbackUpdate(root, dataDir) {
  const directory = updateDirectory(dataDir), journal = readJSON(path.join(directory, 'journal.json'));
  if (!journal) return false;
  if (!/^[a-f0-9-]{36}$/.test(journal.backup) || !Array.isArray(journal.files)) throw new UpdateError('La sauvegarde de mise à jour est invalide.');
  const backup = path.join(directory, 'backups', journal.backup);
  for (const file of journal.files) {
    const target = safeTarget(root, file.path);
    if (file.existed) writeApplicationFile(root, file.path, fs.readFileSync(path.join(backup, 'files', file.path)));
    else if (fs.existsSync(target)) fs.unlinkSync(target);
  }
  // Restore pre-migration progress as well if a new server failed during startup.
  for (const name of fs.readdirSync(dataDir)) {
    if (name === 'updates') continue;
    const target = path.resolve(dataDir, name), relative = path.relative(path.resolve(dataDir), target);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new UpdateError('Chemin de sauvegarde interdit.');
    fs.rmSync(target, { recursive: true, force: true });
  }
  copyData(path.join(backup, 'data'), dataDir);
  atomicJSON(path.join(directory, 'result.json'), { status: 'rolled_back', version: journal.from_version,
    message: 'La nouvelle version n’a pas pu démarrer. La version précédente et tes progrès ont été restaurés.' });
  fs.unlinkSync(path.join(directory, 'journal.json'));
  if (fs.existsSync(path.join(directory, 'pending.json'))) fs.unlinkSync(path.join(directory, 'pending.json'));
  return true;
}
export function finishUpdate(dataDir, version) {
  const directory = updateDirectory(dataDir);
  atomicJSON(path.join(directory, 'result.json'), { status: 'updated', version, message: 'Mise à jour terminée. Tes progrès ont été conservés.' });
  for (const name of ['journal.json', 'pending.json', 'staged.json']) if (fs.existsSync(path.join(directory, name))) fs.unlinkSync(path.join(directory, name));
}
