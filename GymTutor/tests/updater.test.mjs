import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createServer as createHTTPServer } from 'node:http';
import { AppUpdater, UpdateError, digest, parsePackage, sourceURL, releasePath, newer,
  installStaged, rollbackUpdate, finishUpdate, updateDirectory, acquireAppLock } from '../updater.mjs';
import { buildRelease } from '../tools/build-release.mjs';
import { TutorApplication, createServer } from '../server.mjs';

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const current = JSON.parse(fs.readFileSync(path.join(project, 'package.json'))).version;
const next = current.split('.').map((part, i) => Number(part) + (i === 2 ? 1 : 0)).join('.');
const source = 'https://updates.example/gymtutor-update.json';
function fixture(t) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtutor-update-'));
  const root = path.join(temporary, 'app'), dataDir = path.join(root, 'data'), output = path.join(temporary, 'release');
  const release = buildRelease({ root: project, output });
  const original = JSON.parse(fs.readFileSync(path.join(output, release.manifest.package)));
  for (const file of original.files) {
    const target = path.join(root, file.path); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, Buffer.from(file.content, 'base64'));
  }
  fs.mkdirSync(dataDir); fs.writeFileSync(path.join(root, '.env'), 'OPENAI_API_KEY=keep-this-local-secret\n');
  const bundle = structuredClone(original); bundle.version = next;
  const pkg = bundle.files.find(file => file.path === 'package.json');
  const pkgJSON = JSON.parse(Buffer.from(pkg.content, 'base64')); pkgJSON.version = next;
  replaceFile(bundle, 'package.json', JSON.stringify(pkgJSON));
  const bytes = Buffer.from(JSON.stringify(bundle));
  const manifest = { ...release.manifest, version: next, package: `gymtutor-${next}.json`, sha256: digest(bytes), notes: 'Une nouvelle version.' };
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ url, options });
    return url === source ? Response.json(manifest) : new Response(bytes);
  };
  const cleanup = [];
  t.after(async () => {
    for (const task of cleanup.reverse()) await task();
    const absolute = path.resolve(temporary);
    assert.ok(absolute.startsWith(path.resolve(os.tmpdir()) + path.sep + 'gymtutor-update-'));
    fs.rmSync(absolute, { recursive: true, force: true });
  });
  const manager = options => new AppUpdater({ root, dataDir, source, fetchImpl, enabled: true, ...options });
  return { temporary, root, dataDir, output, original, bundle, bytes, manifest, fetchImpl, requests, manager, cleanup };
}
function replaceFile(bundle, name, text) {
  const file = bundle.files.find(item => item.path === name), bytes = Buffer.from(text);
  file.content = bytes.toString('base64'); file.sha256 = digest(bytes);
}
function seed(f) {
  const app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  const chapter = app.curriculum({ privateData: true }).subjects[0].chapters[0], exercise = chapter.exercises[0];
  app.submitExercise({ chapter_id: chapter.id, exercise_id: exercise.id, answer: String(exercise.answer), progressive: true });
  app.exerciseHint({ chapter_id: chapter.id, exercise_id: exercise.id });
  app.updateLearner({ goal: 'practice' }); app.selectProvider('gemini');
  const snapshot = app.exportProgress(); delete snapshot.exported_at;
  app.close();
  fs.writeFileSync(path.join(f.dataDir, 'personal-notes.txt'), 'Keep my learning notes.');
  return snapshot;
}
function readProgress(f) {
  const app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  const snapshot = app.exportProgress(); delete snapshot.exported_at; app.close(); return snapshot;
}
async function stage(f, manager = f.manager()) { await manager.check(); await manager.stage(next); return manager; }
async function reservePort() {
  const server = createHTTPServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port; await new Promise(resolve => server.close(resolve)); return port;
}
async function waitFor(probe, description, milliseconds = 15000) {
  const deadline = Date.now() + milliseconds;
  while (Date.now() < deadline) {
    try { const result = await probe(); if (result) return result; } catch { /* Wait for local restart. */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Timed out: ' + description);
}

test('release files exclude all learner data and secrets; paths and hashes are validated', t => {
  const f = fixture(t), parsed = parsePackage(f.bytes, next);
  assert.ok(parsed.files.length > 100);
  assert.ok(parsed.files.every(file => !/^data\/|^\.env$|\.sqlite3$|source\.json$/.test(file.path)));
  assert.ok(!f.bytes.includes(Buffer.from('keep-this-local-secret')));
  for (const name of ['../server.mjs', 'data/progress.sqlite3', '.env', '.git/config', 'static/../data/x', 'static\\app.js', '/server.mjs', 'static/CON', 'static/app.js.']) assert.equal(releasePath(name), false, name);
  for (const name of ['../server.mjs', 'data/progress.sqlite3', '.env']) {
    const bundle = structuredClone(f.bundle); bundle.files[0].path = name;
    assert.throws(() => parsePackage(Buffer.from(JSON.stringify(bundle))), UpdateError);
  }
  const corrupt = structuredClone(f.bundle); corrupt.files[0].content = Buffer.from('broken').toString('base64');
  assert.throws(() => parsePackage(Buffer.from(JSON.stringify(corrupt))), /SHA256/);
  const duplicate = structuredClone(f.bundle); duplicate.files.push({ ...duplicate.files[0], path: duplicate.files[0].path.toUpperCase() });
  assert.throws(() => parsePackage(Buffer.from(JSON.stringify(duplicate))), UpdateError);
  assert.throws(() => parsePackage(f.bytes, '9.9.9'), /correspond/);
  assert.equal(newer('2.10.0', '2.9.9'), true); assert.equal(newer('2.0.0', current), false);
});

test('only one launcher may use an installation at once', t => {
  const f = fixture(t), release = acquireAppLock(f.root);
  assert.throws(() => acquireAppLock(f.root), /déjà ouvert/);
  release(); const again = acquireAppLock(f.root); again();
});

test('a custom profile inside static cannot be overwritten by an update', async t => {
  const f = fixture(t), dataDir = path.join(f.root, 'static');
  const manager = f.manager({ dataDir }); await manager.check();
  await assert.rejects(manager.stage(next), /données personnelles/);
  assert.equal(fs.existsSync(path.join(dataDir, 'updates', 'pending.json')), false);
});

test('GitHub source, HTTPS-only redirects, limits, offline and invalid manifests', async t => {
  const f = fixture(t);
  assert.equal(sourceURL('https://github.com/person/repo'), 'https://github.com/person/repo/releases/latest/download/gymtutor-update.json');
  for (const url of ['http://example.test/a', 'file:///tmp/update', 'https://user:password@example.test/a']) assert.throws(() => sourceURL(url), UpdateError);
  const manager = f.manager();
  const available = await manager.check(); assert.equal(available.available.version, next);
  assert.equal(f.requests.length, 1); assert.equal(f.requests[0].options.redirect, 'manual');
  assert.equal(f.requests[0].options.headers.Authorization, undefined);
  manager.setSource('https://github.com/person/repo'); assert.equal(manager.status().available, null);
  assert.equal(f.manager().status().source, sourceURL('https://github.com/person/repo'));
  for (const fetchImpl of [
    async () => { throw new Error('offline'); },
    async () => new Response('', { status: 302, headers: { Location: 'http://example.test/insecure' } }),
    async () => new Response('', { status: 200, headers: { 'Content-Length': String(100 * 1024) } }),
    async () => Response.json({ version: '2.0.9' }),
    async () => new Response('not json'),
  ]) await assert.rejects(f.manager({ fetchImpl }).check(), UpdateError);
});

test('corrupt downloads, stale selections, old versions and unsupported launchers never install', async t => {
  const f = fixture(t);
  const corrupt = f.manager({ fetchImpl: async url => url === source ? Response.json(f.manifest) : new Response('broken') });
  await corrupt.check(); await assert.rejects(corrupt.stage(next), /SHA256/);
  assert.equal(fs.existsSync(path.join(updateDirectory(f.dataDir), 'pending.json')), false);
  await assert.rejects(f.manager().stage(next), /Vérifie/);
  const disabled = f.manager({ enabled: false }); await disabled.check(); await assert.rejects(disabled.stage(next), /run.bat/);
  const old = f.manager({ fetchImpl: async () => Response.json({ ...f.manifest, version: current }) });
  assert.equal((await old.check()).available, null);
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.root, 'package.json'))).version, current);
});

test('successful installation preserves the SQLite database byte for byte, settings, notes and API keys', async t => {
  const f = fixture(t), before = seed(f);
  const database = fs.readFileSync(path.join(f.dataDir, 'progress.sqlite3'));
  const settings = fs.readFileSync(path.join(f.dataDir, 'settings.json'));
  const env = fs.readFileSync(path.join(f.root, '.env'));
  await stage(f); const journal = installStaged(f.root, f.dataDir);
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.root, 'package.json'))).version, next);
  assert.deepEqual(fs.readFileSync(path.join(f.dataDir, 'progress.sqlite3')), database);
  assert.deepEqual(fs.readFileSync(path.join(f.dataDir, 'settings.json')), settings);
  assert.deepEqual(fs.readFileSync(path.join(f.root, '.env')), env);
  assert.equal(fs.readFileSync(path.join(f.dataDir, 'personal-notes.txt'), 'utf8'), 'Keep my learning notes.');
  assert.deepEqual(readProgress(f), before);
  assert.deepEqual(fs.readFileSync(path.join(updateDirectory(f.dataDir), 'backups', journal.backup, 'data', 'progress.sqlite3')), database);
  finishUpdate(f.dataDir, next); assert.equal(rollbackUpdate(f.root, f.dataDir), false);
});

test('rollback after interrupted install or failed migration restores the previous version and exact progress', async t => {
  const f = fixture(t), before = seed(f);
  await stage(f); installStaged(f.root, f.dataDir);
  // Simulate a migration that lost attempts, plus a file added by the failing version.
  const app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  app.db.exec('DELETE FROM attempts'); app.close();
  fs.writeFileSync(path.join(f.dataDir, 'failed-migration.tmp'), 'not part of old profile');
  assert.equal(rollbackUpdate(f.root, f.dataDir), true);
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.root, 'package.json'))).version, current);
  assert.deepEqual(readProgress(f), before);
  assert.equal(fs.existsSync(path.join(f.dataDir, 'failed-migration.tmp')), false);
  assert.equal(fs.existsSync(path.join(f.dataDir, 'personal-notes.txt')), true);
});

test('HTTP updater keeps localhost protections and prevents concurrent mutations during install', async t => {
  const f = fixture(t); seed(f);
  const app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} }); let restart = false;
  const server = createServer({ app, updateOptions: { source, fetchImpl: f.fetchImpl }, onUpdateReady: () => { restart = true; } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  f.cleanup.push(async () => { await new Promise(resolve => server.close(resolve)); app.close(); });
  const url = 'http://127.0.0.1:' + server.address().port;
  const post = (endpoint, payload = {}, headers = {}) => fetch(url + '/api/update/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(payload) });
  assert.equal((await post('check', {}, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('source', { url: 'http://example.test' })).status, 503);
  assert.equal((await post('check', {}, { 'Content-Type': 'text/plain' })).status, 400);
  assert.equal((await post('check')).status, 200);
  assert.equal((await post('install', { version: next })).status, 202);
  await waitFor(() => restart, 'restart callback');
  assert.equal((await fetch(url + '/api/update/status')).status, 200);
  assert.equal((await fetch(url + '/api/learner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 503);
});

for (const fails of [false, true]) test(`launcher restarts ${fails ? 'the previous version after startup failure' : 'the installed version'} without resetting progress`, async t => {
  const f = fixture(t), before = seed(f);
  const bundle = structuredClone(f.bundle);
  if (fails) replaceFile(bundle, 'server.mjs', 'throw new Error("simulated startup failure");');
  const bytes = Buffer.from(JSON.stringify(bundle));
  fs.writeFileSync(path.join(f.temporary, 'manifest.json'), JSON.stringify({ ...f.manifest, sha256: digest(bytes) }));
  fs.writeFileSync(path.join(f.temporary, 'package.json'), bytes);
  // Only the fixture's network is replaced; the real server, API and launcher do the update.
  const serverFile = path.join(f.root, 'server.mjs');
  const networkFixture = `import { readFileSync as fixtureRead } from 'node:fs';
    globalThis.fetch = async url => new Response(fixtureRead(${JSON.stringify(f.temporary)} + (String(url).endsWith('gymtutor-update.json') ? '/manifest.json' : '/package.json')));\n`;
  fs.writeFileSync(serverFile, networkFixture + fs.readFileSync(serverFile, 'utf8'));
  const port = await reservePort(); let logs = '';
  const child = spawn(process.execPath, [path.join(f.root, 'launcher.mjs'), '--no-browser', '--port', String(port)], { cwd: f.root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', data => { logs += data; }); child.stderr.on('data', data => { logs += data; });
  f.cleanup.push(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise(resolve => { if (child.exitCode !== null) resolve(); else child.once('exit', resolve); });
    await waitFor(async () => {
      try { await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(300) }); return false; } catch { return true; }
    }, 'server stopped after launcher exit');
  });
  const baseURL = `http://127.0.0.1:${port}`;
  await waitFor(async () => (await fetch(baseURL + '/api/health', { signal: AbortSignal.timeout(1000) })).ok, 'initial server startup');
  const post = (endpoint, payload) => fetch(baseURL + '/api/update/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal((await post('source', { url: source })).status, 200);
  assert.equal((await post('check', {})).status, 200);
  assert.equal((await post('install', { version: next })).status, 202);
  const expectedVersion = fails ? current : next;
  const status = await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${port}/api/update/status`, { signal: AbortSignal.timeout(1000) });
    const result = await response.json();
    return result.version === expectedVersion && result.last_result?.status === (fails ? 'rolled_back' : 'updated') && result;
  }, 'launcher restart; ' + logs);
  assert.equal(status.enabled, true);
  const exported = await (await fetch(`http://127.0.0.1:${port}/api/export`)).json(); delete exported.exported_at;
  // SQLite rows use null-prototype objects in-process; HTTP serializes plain objects.
  assert.deepEqual(exported, JSON.parse(JSON.stringify(before)));
  assert.equal(fs.readFileSync(path.join(f.root, '.env'), 'utf8'), 'OPENAI_API_KEY=keep-this-local-secret\n');
});
