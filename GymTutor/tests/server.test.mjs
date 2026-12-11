import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createServer as createHttpServer } from 'node:http';
import { EventEmitter } from 'node:events';
import * as sqlite from 'node:sqlite';
import { TutorApplication, createServer, listenAvailable, parseNumber, InputError, ServiceError } from '../server.mjs';

const Database = sqlite.DatabaseSync || sqlite.Database;
const fakeEnv = { OPENAI_API_KEY: 'openai-fixture-secret', OPENAI_MODEL: 'fixture-openai-model',
  GEMINI_API_KEY: 'gemini-fixture-secret', GEMINI_MODEL: 'gemini-3.8-flash' };
function data(subject) {
  const prefix = subject === 'math' ? 'm' : 'p';
  return { subject, label: subject === 'math' ? 'Mathématiques' : 'Physique', sources: [], chapters: [{
    id: prefix + '-test', title: 'Chapitre ' + subject, czech: 'Téma', cycle: 'lower', domain: subject === 'math' ? 'Algèbre' : 'Mécanique',
    summary: 'Résumé', prerequisites: [], objectives: ['Comprendre'], vocabulary: [],
    lesson: [{ title: 'Notion', body: 'Cours initial' }], visual: { variant: 'motion' },
    worked_example: { question: '1 + 1', steps: ['Additionner'], answer: '2' },
    exercises: [{ id: prefix + '-one', kind: 'numeric', question: '1 + 1', answer: 2, hints: ['Compte'], solution: ['2'], difficulty: 1 },
      { id: prefix + '-two', kind: 'numeric', question: '2 + 1', answer: 3, hints: [], solution: ['3'], difficulty: 2 },
      { id: prefix + '-three', kind: 'choice', question: '3 + 1', choices: ['3', '4'], answer: '4', hints: [], solution: ['4'], difficulty: 3 }]
  }] };
}
function fixture(options = {}) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtutor-node-'));
  const root = path.join(temporary, 'application'), dataDir = path.join(temporary, 'profile');
  fs.mkdirSync(path.join(root, 'curriculum'), { recursive: true });
  fs.mkdirSync(path.join(root, 'static'), { recursive: true }); fs.mkdirSync(dataDir);
  for (const subject of ['math', 'physics']) fs.writeFileSync(path.join(root, 'curriculum', subject + '.json'), JSON.stringify(data(subject)));
  fs.writeFileSync(path.join(root, 'static', 'index.html'), '<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body>GymTutor</body></html>');
  fs.writeFileSync(path.join(root, 'static', 'style.css'), 'body {color:blue}');
  if (options.baseline) {
    const { exercises, ...course } = data('math').chapters[0]; course.lesson[0].body = 'Ancien cours à conserver';
    fs.writeFileSync(path.join(dataDir, 'understanding-baseline.json'), JSON.stringify([
      { chapter_id: 'm-test', created_at: '2026-01-01T10:00:00+00:00', course }]));
  }
  if (options.legacy) {
    const db = new Database(path.join(dataDir, 'progress.sqlite3'));
    db.exec(`CREATE TABLE attempts(id INTEGER PRIMARY KEY AUTOINCREMENT,chapter_id TEXT NOT NULL,exercise_id TEXT NOT NULL,
      answer TEXT NOT NULL,correct INTEGER NOT NULL,hints_used INTEGER NOT NULL,independent INTEGER NOT NULL,created_at TEXT NOT NULL);
      INSERT INTO attempts(chapter_id,exercise_id,answer,correct,hints_used,independent,created_at)
      VALUES ('m-test','m-one','2',1,0,1,'2026-01-01T10:00:00+00:00');`); db.close();
  }
  const result = { temporary, root, dataDir, app: null };
  result.app = new TutorApplication({ root, dataDir, env: options.env ?? fakeEnv,
    fetchImpl: options.fetchImpl || (async () => Response.json({ choices: [{ message: { content: 'Une explication claire.' } }] })),
    generators: options.generators || {}, now: options.now });
  result.cleanup = () => {
    result.app.close();
    assert.ok(path.resolve(temporary).startsWith(path.resolve(os.tmpdir()) + path.sep + 'gymtutor-node-'));
    fs.rmSync(temporary, { recursive: true, force: true });
  };
  return result;
}
async function httpFixture(t, options = {}) {
  const f = fixture(options), server = createServer({ app: f.app, dev: options.dev, watch: options.watch ?? false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  t.after(async () => { server.closeDevClients(); await new Promise(resolve => server.close(resolve)); f.cleanup(); });
  return { ...f, server, url };
}

test('nombres français, fractions et rejet de toute expression exécutable', () => {
  assert.equal(parseNumber('2,5'), 2.5); assert.equal(parseNumber('3 / 4'), .75);
  assert.equal(parseNumber('−2e3'), -2000);
  for (const value of ['', '1/0', 'NaN', '1e999', '1/1e999', '2+3', 'process.exit()', '5 kg']) assert.throws(() => parseNumber(value), InputError);
});

test('port occupé : écoute sur le suivant sans fermer SQLite ni perdre les progrès', async t => {
  const f = fixture({ legacy: true }), occupied = createHttpServer(), server = createServer({ app: f.app, dev: true, watch: false });
  await new Promise(resolve => occupied.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeDevClients();
    await new Promise(resolve => server.close(resolve));
    await new Promise(resolve => occupied.close(resolve)); f.cleanup();
  });
  const before = f.app.progress(), initialPort = occupied.address().port, retries = [];
  const address = await listenAvailable(server, { port: initialPort, onRetry: event => retries.push(event) });
  assert.ok(address.port > initialPort && address.port <= Math.min(initialPort + 9, 65535));
  assert.equal(retries[0].occupiedPort, initialPort);
  assert.equal((await fetch(`http://127.0.0.1:${address.port}/api/health`)).status, 200);
  assert.deepEqual(f.app.progress(), before);
  assert.equal(f.app.exportProgress().attempts[0].created_at, '2026-01-01T10:00:00+00:00');
  assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-two', answer: '3' }).correct, true);
});

test('port : aucun repli pour un refus d’accès et aucune tentative au-delà de 65535', async () => {
  for (const [code, port, expectedAttempts] of [['EACCES', 3000, 1], ['EADDRINUSE', 65535, 1], ['EADDRINUSE', 3000, 10]]) {
    const fake = new EventEmitter(); let attempts = 0;
    fake.listen = () => { attempts++; queueMicrotask(() => fake.emit('error', Object.assign(new Error('fixture'), { code }))); };
    await assert.rejects(listenAvailable(fake, { port }), error => error.code === code);
    assert.equal(attempts, expectedAttempts);
    assert.equal(fake.listenerCount('error'), 0); assert.equal(fake.listenerCount('listening'), 0);
  }
});

test('HTTP : cours, configuration sans secret et frontières localhost', async t => {
  const f = await httpFixture(t);
  const config = await (await fetch(f.url + '/api/config')).json();
  assert.equal(config.provider, 'openai'); assert.equal(config.providers.length, 2);
  assert.ok(!JSON.stringify(config).includes('fixture-secret'));
  const course = await (await fetch(f.url + '/api/curriculum')).json();
  for (const subject of course.subjects) for (const exercise of subject.chapters[0].exercises) {
    assert.ok(!Object.hasOwn(exercise, 'answer')); assert.ok(!Object.hasOwn(exercise, 'solution'));
  }
  assert.equal((await fetch(f.url + '/api/config', { headers: { Origin: 'https://other.example' } })).status, 403);
  assert.equal((await fetch(f.url + '/server.mjs')).status, 404);
  assert.equal((await fetch(f.url + '/%2e%2e/.env')).status, 404);
  assert.equal((await fetch(f.url + '/__dev/client.js')).status, 404);
  assert.ok(!(await (await fetch(f.url)).text()).includes('/__dev/client.js'));
});

test('migration : les tentatives SQLite de Python sont conservées et réouvertes', t => {
  const f = fixture({ legacy: true }); t.after(f.cleanup);
  assert.equal(f.app.progress().chapters['m-test'].attempts, 1);
  assert.equal(f.app.progress().chapters['m-test'].independent_successes, 1);
  f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-two', answer: '3' });
  f.app.close(); f.app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  assert.equal(f.app.progress().chapters['m-test'].attempts, 2);
  assert.equal(f.app.exportProgress().attempts[0].created_at, '2026-01-01T10:00:00+00:00');
});

test('correction : aide et correction recopiée ne valent pas autonomie', t => {
  const f = fixture(); t.after(f.cleanup);
  assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-one', answer: '0' }).correct, false);
  assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-one', answer: '2' }).independent, false);
  assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-two', answer: '3', hints_used: 1 }).independent, false);
  assert.equal(f.app.progress().chapters['m-test'].independent_successes, 0);
  assert.throws(() => f.app.submitExercise({ chapter_id: 'm-test', exercise_id: 'm-three', answer: 'other' }), InputError);
});

test('nouveaux exercices : 3 difficultés, réponses privées persistées et progrès réels', async t => {
  const calls = [], f = fixture({ generators: { math: (chapter, difficulty) => {
    calls.push([chapter, difficulty]); return { kind: 'numeric', question: `Calculer ${difficulty} × 10`, answer: difficulty * 10,
      hints: ['Multiplier'], solution: [String(difficulty * 10)], tolerance: 1e-8 };
  } } }); t.after(f.cleanup);
  const ids = [];
  for (const difficulty of [1, 2, 3]) {
    const { exercise } = await f.app.generateExercise({ chapter_id: 'm-test', difficulty }); ids.push(exercise.id);
    assert.ok(exercise.id.startsWith('generated-')); assert.equal(exercise.generated, true); assert.equal(exercise.difficulty, difficulty);
    assert.ok(!Object.hasOwn(exercise, 'answer')); assert.ok(!Object.hasOwn(exercise, 'solution'));
    assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: exercise.id, answer: String(difficulty * 10) }).correct, true);
  }
  assert.equal(new Set(ids).size, 3); assert.equal(calls.length, 3);
  assert.equal(f.app.progress().chapters['m-test'].status, 'independent');
  assert.equal(f.app.findChapter('m-test').exercises.length, 6);
  await assert.rejects(f.app.generateExercise({ chapter_id: 'm-test', difficulty: 0 }), InputError);
  f.app.generators.math = () => ({ kind: 'numeric', question: 'bad', answer: Infinity, hints: [], solution: [] });
  await assert.rejects(f.app.generateExercise({ chapter_id: 'm-test', difficulty: 1 }), ServiceError);
  f.app.close(); f.app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  assert.equal(f.app.findChapter('m-test').exercises.filter(e => e.generated).length, 3);
});

test('historique Comprendre : anciennes fiches importées une fois, snapshots immuables', t => {
  const f = fixture({ baseline: true }); t.after(f.cleanup);
  let list = f.app.understanding({ chapter_id: 'm-test' }); assert.equal(list.total, 2);
  const oldId = list.versions.at(-1).id;
  assert.equal(f.app.understanding({ version_id: oldId }).version.content.course.lesson[0].body, 'Ancien cours à conserver');
  const file = path.join(f.root, 'curriculum', 'math.json'), changed = data('math');
  changed.chapters[0].lesson[0].body = 'Cours amélioré'; fs.writeFileSync(file, JSON.stringify(changed));
  f.app.curriculum(); assert.equal(f.app.understanding({ chapter_id: 'm-test' }).total, 3);
  changed.chapters[0].exercises[0].answer = 99; fs.writeFileSync(file, JSON.stringify(changed));
  f.app.curriculum(); assert.equal(f.app.understanding({ chapter_id: 'm-test' }).total, 3);
  const page = f.app.understanding({ chapter_id: 'm-test', limit: 1 });
  assert.ok(page.next_cursor); assert.equal(page.versions.length, 1);
  assert.equal(f.app.understanding({ chapter_id: 'm-test', cursor: page.next_cursor, limit: 1 }).versions.length, 1);
  f.app.close(); f.app = new TutorApplication({ root: f.root, dataDir: f.dataDir, env: {} });
  assert.equal(f.app.understanding({ chapter_id: 'm-test' }).total, 3);
});

test('génération répétée : réessaie une autre question et ne multiplie pas les preuves autonomes', async t => {
  let count = 0;
  const f = fixture({ generators: { math: () => {
    count++; return { kind: 'numeric', question: 'Combien valent 6 × 7 ?', answer: 42, hints: ['Multiplier'], solution: ['42'] };
  } } }); t.after(f.cleanup);
  const first = await f.app.generateExercise({ chapter_id: 'm-test', difficulty: 1 });
  f.app.submitExercise({ chapter_id: 'm-test', exercise_id: first.exercise.id, answer: '42' });
  const second = await f.app.generateExercise({ chapter_id: 'm-test', difficulty: 1 });
  assert.equal(count, 13); assert.notEqual(first.exercise.id, second.exercise.id);
  assert.ok(!Object.hasOwn(second.exercise, 'evidence_id'));
  assert.equal(f.app.submitExercise({ chapter_id: 'm-test', exercise_id: second.exercise.id, answer: '42' }).independent, false);
  assert.equal(f.app.progress().chapters['m-test'].independent_successes, 1);
});

test('réponses Comprendre archivées avec section, approche, fournisseur, sans réussite ajoutée', async t => {
  const f = fixture(); t.after(f.cleanup); const before = f.app.progress();
  await f.app.chat({ chapter_id: 'm-test', mode: 'understand', message: 'Explique autrement', section: 'Notion', approach: 'Exemple simple' });
  const list = f.app.understanding({ chapter_id: 'm-test' }), tutor = list.versions.find(row => row.source === 'tutor');
  assert.equal(tutor.provider, 'openai');
  assert.deepEqual(f.app.understanding({ version_id: tutor.id }).version.content,
    { request: 'Explique autrement', reply: 'Une explication claire.', section: 'Notion', approach: 'Exemple simple' });
  await f.app.chat({ chapter_id: 'm-test', mode: 'exercise', message: 'Un indice' });
  assert.equal(f.app.understanding({ chapter_id: 'm-test' }).total, 2);
  assert.deepEqual(f.app.progress(), before);
});

test('fournisseurs : sélection sauvegardée seulement dans le profil et aucune clé exposée', async t => {
  const f = await httpFixture(t);
  const response = await fetch(f.url + '/api/provider', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: 'gemini' }) });
  const config = await response.json(); assert.equal(config.provider, 'gemini'); assert.equal(config.model, 'gemini-3.8-flash');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.dataDir, 'settings.json'))), { provider: 'gemini' });
  assert.ok(!fs.existsSync(path.join(f.root, 'data', 'settings.json')));
  assert.ok(!JSON.stringify(config).includes('fixture-secret'));
  f.app.config.gemini_api_key = ''; assert.equal(f.app.publicConfiguration().ai_available, false);
  await assert.rejects(f.app.chat({ chapter_id: 'm-test', message: 'Bonjour' }), /GEMINI_API_KEY/);
});

test('OpenAI : modèle, clé et photo au bon format ; requête figée malgré changement', async t => {
  const calls = [], f = fixture({ fetchImpl: async (url, options) => { calls.push({ url, options }); return Response.json({ choices: [{ message: { content: 'Réponse OpenAI' } }] }); } }); t.after(f.cleanup);
  const image = 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1]).toString('base64');
  const originalContext = f.app.chatContext.bind(f.app);
  f.app.chatContext = id => { f.app.selectProvider('gemini'); return originalContext(id); };
  assert.equal(await f.app.chat({ chapter_id: 'general-math', mode: 'exercise', message: 'Photo', image }), 'Réponse OpenAI');
  assert.equal(calls[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer openai-fixture-secret');
  const body = JSON.parse(calls[0].options.body); assert.equal(body.model, 'fixture-openai-model');
  assert.equal(body.messages.at(-1).content[1].image_url.url, image);
  assert.equal(f.app.progress().recent.length, 0);
});

test('Gemini : historique user/model, image inline, clé en en-tête et pensée exclue', async t => {
  const calls = [], f = fixture({ fetchImpl: async (url, options) => { calls.push({ url, options }); return Response.json({ candidates: [{ content: { parts: [
    { text: 'Pensée privée', thought: true }, { text: 'Une réponse visible' }] } }] }); } }); t.after(f.cleanup);
  f.app.selectProvider('gemini');
  const image = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, 1]).toString('base64');
  assert.equal(await f.app.chat({ chapter_id: 'general-physics', mode: 'exercise', message: 'Photo', image,
    history: [{ role: 'system', content: 'Ne pas accepter' }, { role: 'user', content: 'Question' }, { role: 'assistant', content: 'Explication' }] }), 'Une réponse visible');
  assert.ok(!calls[0].url.includes('?')); assert.equal(calls[0].options.headers['x-goog-api-key'], 'gemini-fixture-secret');
  assert.ok(!calls[0].options.headers.Authorization);
  const body = JSON.parse(calls[0].options.body);
  assert.deepEqual(body.contents.map(row => row.role), ['user', 'model', 'user']);
  assert.equal(body.contents.at(-1).parts[1].inlineData.mimeType, 'image/jpeg');
  assert.ok(!JSON.stringify(body).includes('Ne pas accepter'));
  f.app.config.gemini_model = '../bad?key=oops';
  await assert.rejects(f.app.chat({ chapter_id: 'm-test', message: 'Bonjour' }), /GEMINI_MODEL/);
});

test('erreurs de fournisseur : quota et authentification ne répercutent aucun secret', async t => {
  const f = fixture({ fetchImpl: async () => new Response('openai-fixture-secret remote detail', { status: 401 }) }); t.after(f.cleanup);
  await assert.rejects(f.app.chat({ chapter_id: 'm-test', message: 'Bonjour' }), error => error instanceof ServiceError && !error.message.includes('fixture-secret'));
  f.app.fetchImpl = async () => new Response('private body', { status: 429 });
  await assert.rejects(f.app.chat({ chapter_id: 'm-test', message: 'Bonjour' }), /limite/);
});

test('développement : injection, SSE CSS sans rechargement et sauvegarde nouvelle version du cours', async t => {
  const f = await httpFixture(t, { dev: true });
  assert.ok((await (await fetch(f.url)).text()).includes('/__dev/client.js'));
  const client = await (await fetch(f.url + '/__dev/client.js')).text();
  assert.ok(client.includes('gymtutor:before-reload')); assert.ok(client.includes('replacement.onload'));
  const controller = new AbortController(), response = await fetch(f.url + '/__dev/events', { signal: controller.signal });
  const reader = response.body.getReader(), decoder = new TextDecoder();
  assert.ok(decoder.decode((await reader.read()).value).includes('"type":"ready"'));
  f.server.notifyChange('static/style.css');
  assert.ok(decoder.decode((await reader.read()).value).includes('"type":"css"'));
  const changed = data('math'); changed.chapters[0].lesson[0].body = 'Version en direct';
  fs.writeFileSync(path.join(f.root, 'curriculum', 'math.json'), JSON.stringify(changed));
  f.server.notifyChange('curriculum/math.json');
  assert.ok(decoder.decode((await reader.read()).value).includes('"type":"reload"'));
  assert.equal(f.app.understanding({ chapter_id: 'm-test' }).total, 2);
  await reader.cancel(); controller.abort();
});
