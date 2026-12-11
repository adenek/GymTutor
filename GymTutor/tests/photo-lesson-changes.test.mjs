import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TutorApplication, createServer, InputError, ServiceError } from '../server.mjs';

const IMAGE = 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1]).toString('base64');
const matched = () => ({ transcription: 'Résoudre |x - 3| = 2.', summary: 'Valeur absolue.',
  matches: [{ chapter_id: 'm-equations', reason: 'Un cours apparenté.' }], needs_clarification: false, clarification_question: '' });
const missing = (action = 'update') => ({ status: 'missing', change: {
  action, chapter_id: action === 'update' ? 'm-equations' : '', subject: 'math',
  title: action === 'update' ? 'Équations' : 'Valeur absolue', reason: 'La distance à zéro n’est pas encore expliquée.',
  czech: 'Absolutní hodnota', cycle: 'lower', domain: 'Algèbre', summary: 'Comprendre une distance.',
  objectives: ['Interpréter une valeur absolue'], vocabulary: [{ fr: 'distance', cs: 'vzdálenost' }],
  lesson: [{ title: 'Une distance à zéro', body: 'La valeur absolue est une distance, toujours positive ou nulle.' }],
  worked_example: { question: 'Résoudre |y| = 4.', steps: ['Cherche les nombres à distance 4 de zéro.', 'Vérifie les deux signes.'], answer: 'y = 4 ou y = −4' },
} });

function fixture(t, { provider = 'openai', match = matched(), assessment = missing() } = {}) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtutor-lesson-change-'));
  const root = path.join(temporary, 'app'), dataDir = path.join(temporary, 'profile');
  fs.mkdirSync(path.join(root, 'curriculum'), { recursive: true });
  fs.writeFileSync(path.join(root, 'curriculum', 'math.json'), JSON.stringify({ subject: 'math', label: 'Mathématiques', sources: [], chapters: [{
    id: 'm-equations', title: 'Équations', czech: 'Rovnice', domain: 'Algèbre', cycle: 'lower', summary: 'Égalités',
    objectives: ['Isoler x'], vocabulary: [], prerequisites: [],
    lesson: [{ title: 'Conserver une égalité', body: 'ACTUAL_LESSON_CONTENT : fais la même opération des deux côtés.' }],
    exercises: [{ id: 'e1', kind: 'numeric', question: 'PRIVATE_QUESTION', answer: 198765432, hints: [], solution: ['PRIVATE_SOLUTION'] }],
  }] }));
  const calls = [];
  let now = new Date('2026-12-11T12:00:00Z');
  const options = { root, dataDir, env: { AI_PROVIDER: provider, OPENAI_API_KEY: 'fixture', GEMINI_API_KEY: 'fixture' },
    now: () => now, fetchImpl: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      const value = calls.length % 2 ? match : assessment;
      const text = typeof value === 'string' ? value : JSON.stringify(value);
      return Response.json(provider === 'gemini' ? { candidates: [{ content: { parts: [{ text }] } }] } : { choices: [{ message: { content: text } }] });
    } };
  const f = { app: new TutorApplication(options), root, dataDir, calls,
    advance: milliseconds => { now = new Date(now.getTime() + milliseconds); },
    reopen: () => { f.app.close(); f.app = new TutorApplication(options); } };
  t.after(() => {
    f.app.close();
    assert.equal(path.dirname(path.resolve(temporary)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(temporary).startsWith('gymtutor-lesson-change-'));
    fs.rmSync(temporary, { recursive: true, force: true });
  });
  return f;
}
const state = app => JSON.stringify(['attempts', 'understanding_versions', 'generated_exercises', 'photo_lesson_changes', 'app_metadata']
  .map(table => app.db.prepare('SELECT * FROM ' + table + ' ORDER BY rowid').all()));

for (const provider of ['openai', 'gemini']) test(`${provider}: vérification réelle, brouillon sans écriture, confirmation idempotente et persistante`, async t => {
  const f = fixture(t, { provider }), before = state(f.app);
  const result = await f.app.photoLessons.analyze({ image: IMAGE });
  assert.equal(state(f.app), before);
  assert.equal(result.lesson_change.action, 'update');
  assert.equal(f.calls.length, 2);
  const assessmentRequest = JSON.stringify(f.calls[1].body);
  assert.match(assessmentRequest, /ACTUAL_LESSON_CONTENT/);
  assert.ok(!/PRIVATE_QUESTION|PRIVATE_SOLUTION|198765432/.test(assessmentRequest));
  assert.throws(() => f.app.photoLessons.decide({ proposal_id: result.lesson_change.id }), InputError);
  assert.throws(() => f.app.photoLessons.decide({ proposal_id: result.lesson_change.id, confirmed: 'yes' }), InputError);
  assert.equal(state(f.app), before);
  const decision = { proposal_id: result.lesson_change.id, confirmed: true };
  assert.deepEqual(f.app.photoLessons.decide(decision), { saved: true, chapter_id: 'm-equations' });
  assert.deepEqual(f.app.photoLessons.decide(decision), { saved: true, chapter_id: 'm-equations' });
  assert.equal(f.app.db.prepare('SELECT COUNT(*) AS n FROM photo_lesson_changes').get().n, 1);
  const chapter = f.app.findChapter('m-equations');
  assert.equal(chapter.lesson.length, 2);
  assert.match(chapter.lesson[0].body, /ACTUAL_LESSON_CONTENT/);
  assert.equal(chapter.exercises[0].answer, 198765432);
  assert.equal(f.app.exportProgress().photo_lesson_changes.length, 1);
  assert.equal(f.app.exportProgress().attempts.length, 0);
  assert.ok(!state(f.app).includes(IMAGE));
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.root, 'curriculum', 'math.json'))).chapters[0].lesson.length, 1);
  f.reopen();
  assert.equal(f.app.findChapter('m-equations').lesson.length, 2);
  assert.equal(f.app.lessonCatalogue().find(item => item.id === 'm-equations').objectives.length, 2);
  const file = path.join(f.root, 'curriculum', 'math.json'), updated = JSON.parse(fs.readFileSync(file));
  updated.chapters[0].lesson[0].body = 'Updated bundled lesson';
  fs.writeFileSync(file, JSON.stringify(updated));
  assert.equal(f.app.findChapter('m-equations').lesson[0].body, 'Updated bundled lesson');
  assert.equal(f.app.findChapter('m-equations').lesson[1].title, 'Une distance à zéro');
});

test('notion absente du catalogue : nouvelle leçon visible après confirmation et aucune réussite ajoutée', async t => {
  const match = matched(); match.matches = []; match.topic = { subject: 'math', title: 'Valeur absolue', reason: 'Distance à zéro' };
  const f = fixture(t, { match, assessment: missing('create') });
  const result = await f.app.photoLessons.analyze({ image: IMAGE });
  assert.equal(result.needs_clarification, false);
  assert.equal(f.app.curriculum().subjects[0].chapters.length, 1);
  const saved = f.app.photoLessons.decide({ proposal_id: result.lesson_change.id, confirmed: true });
  assert.match(saved.chapter_id, /^photo-/);
  const chapter = f.app.findChapter(saved.chapter_id);
  assert.equal(chapter.title, 'Valeur absolue');
  assert.equal(chapter.lesson[0].example.answer, 'y = 4 ou y = −4');
  assert.deepEqual(chapter.exercises, []);
  assert.equal(f.app.progress().chapters[chapter.id].attempts, 0);
  f.app.updateLearner({ goal: 'practice' });
  assert.equal(f.app.learningPlan('math').recommendations.find(item => item.chapter_id === chapter.id).action, 'lesson');
  f.reopen();
  assert.equal(f.app.findChapter(chapter.id).title, 'Valeur absolue');
});

test('refus explicite : aucune écriture et aucun enregistrement ultérieur de la même proposition', async t => {
  const f = fixture(t), before = state(f.app), result = await f.app.photoLessons.analyze({ image: IMAGE });
  assert.deepEqual(f.app.photoLessons.decide({ proposal_id: result.lesson_change.id, confirmed: false }), { saved: false });
  assert.equal(state(f.app), before);
  assert.throws(() => f.app.photoLessons.decide({ proposal_id: result.lesson_change.id, confirmed: true }), InputError);
});

test('notion déjà couverte : aucune proposition ni écriture', async t => {
  const f = fixture(t, { assessment: { status: 'covered' } }), before = state(f.app);
  const result = await f.app.photoLessons.analyze({ image: IMAGE });
  assert.equal(result.lesson_change, undefined); assert.equal(f.calls.length, 2); assert.equal(state(f.app), before);
});

test('photo floue ou vérification ambiguë : demander une précision sans proposer un cours', async t => {
  const match = matched(); match.needs_clarification = true; match.clarification_question = 'Quel signe ?';
  const f = fixture(t, { match });
  assert.equal((await f.app.photoLessons.analyze({ image: IMAGE })).lesson_change, undefined);
  assert.equal(f.calls.length, 1);
  match.needs_clarification = false;
  const g = fixture(t, { match, assessment: { status: 'unclear', question: 'Quelle question veux-tu étudier ?' } });
  const result = await g.app.photoLessons.analyze({ image: IMAGE });
  assert.equal(result.needs_clarification, true); assert.equal(result.lesson_change, undefined);
});

test('propositions périmées, redémarrage et cours modifié : nouvelle analyse obligatoire', async t => {
  for (const reason of ['time', 'restart', 'change']) {
    const f = fixture(t), result = await f.app.photoLessons.analyze({ image: IMAGE });
    if (reason === 'time') f.advance(31 * 60 * 1000);
    if (reason === 'restart') f.reopen();
    if (reason === 'change') {
      const file = path.join(f.root, 'curriculum', 'math.json'), changed = JSON.parse(fs.readFileSync(file));
      changed.chapters[0].lesson[0].body = 'Un autre cours'; fs.writeFileSync(file, JSON.stringify(changed));
    }
    assert.throws(() => f.app.photoLessons.decide({ proposal_id: result.lesson_change.id, confirmed: true }), InputError);
    assert.equal(f.app.photoLessons.changes().length, 0);
  }
});

test('brouillon mal formé ou cible inventée : erreur contrôlée sans écriture', async t => {
  for (const assessment of ['invalid json', { status: 'missing', change: {} },
    { ...missing(), change: { ...missing().change, chapter_id: 'invented' } }]) {
    const f = fixture(t, { assessment }), before = state(f.app);
    await assert.rejects(f.app.photoLessons.analyze({ image: IMAGE }), ServiceError);
    assert.equal(state(f.app), before);
  }
});

test('les inéquations du brouillon restent du texte mathématique lisible', async t => {
  const assessment = missing(); assessment.change.lesson[0].body = 'Pour x<b et y>0, vérifie les signes.';
  const f = fixture(t, { assessment });
  const result = await f.app.photoLessons.analyze({ image: IMAGE });
  assert.equal(result.lesson_change.lesson[0].body, assessment.change.lesson[0].body);
});

test('HTTP : analyser puis refuser ou confirmer via un identifiant émis par le serveur', async t => {
  const f = fixture(t), server = createServer({ app: f.app, watch: false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const analysis = await post('/api/lesson-match', { image: IMAGE });
  assert.equal(analysis.status, 200);
  const result = await analysis.json();
  assert.equal((await post('/api/lesson-change', { proposal_id: result.lesson_change.id })).status, 400);
  const saved = await post('/api/lesson-change', { proposal_id: result.lesson_change.id, confirmed: true, content: 'Ignored client text' });
  assert.equal(saved.status, 200);
  assert.equal(f.app.findChapter('m-equations').lesson[1].body, missing().change.lesson[0].body);
});
