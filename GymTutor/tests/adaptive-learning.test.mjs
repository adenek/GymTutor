import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TutorApplication, createServer, InputError } from '../server.mjs';
import { DEFAULT_PROFILE, buildLearningPlan } from '../learning.mjs';

function exercise(id, difficulty = 1) {
  return { id, question: `Question privée ${id}`, kind: 'numeric', answer: 289,
    hints: ['Cherche les données utiles.', 'Choisis une opération.'], solution: ['La réponse est 289.'], difficulty };
}
function fixture(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtutor-adaptive-'));
  fs.mkdirSync(path.join(root, 'curriculum'));
  for (const subject of ['math', 'physics']) {
    const prefix = subject === 'math' ? 'm' : 'p';
    fs.writeFileSync(path.join(root, 'curriculum', `${subject}.json`), JSON.stringify({ subject, label: subject,
      chapters: [{ id: `${prefix}-base`, title: `${subject} bases`, prerequisites: [], lesson: [],
        exercises: [exercise(`${prefix}-one`), exercise(`${prefix}-two`), exercise(`${prefix}-three`, 2)] },
      { id: `${prefix}-next`, title: `${subject} suite`, prerequisites: [`${prefix}-base`], lesson: [],
        exercises: [exercise(`${prefix}-next-one`)] }] }));
  }
  let now = new Date('2026-05-01T12:00:00.000Z');
  const init = { root, env: { OPENAI_API_KEY: 'only-a-fixture' }, now: () => now,
    fetchImpl: options.fetchImpl || (async () => Response.json({ choices: [{ message: { content: 'Une question à la fois.' } }] })),
    generators: options.generators || {} };
  const f = { app: new TutorApplication(init), root,
    setTime(value) { now = new Date(value); },
    reopen() { this.app.close(); this.app = new TutorApplication(init); } };
  t.after(() => {
    f.app.close();
    assert.equal(path.dirname(path.resolve(root)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('gymtutor-adaptive-'));
    fs.rmSync(root, { recursive: true, force: true });
  });
  return f;
}
const answer = (exercise_id, extra = {}) => ({ chapter_id: 'm-base', exercise_id, answer: '289', ...extra });

test('profil : préférences validées, conservées au redémarrage et exportées', t => {
  const f = fixture(t);
  assert.deepEqual(f.app.learner().profile, DEFAULT_PROFILE);
  const profile = { goal: 'exam', pace: 'guided', explanation: 'visual', session_minutes: 20 };
  assert.deepEqual(f.app.updateLearner({ profile }).profile, profile);
  f.reopen();
  assert.deepEqual(f.app.learner().profile, profile);
  assert.deepEqual(f.app.exportProgress().learner, profile);
  f.app.updateLearner({ goal: 'practice' });
  assert.equal(f.app.learner().profile.pace, 'guided');
  for (const patch of [{ goal: 'genius' }, { session_minutes: '15' }, { pace: '<script>' }, { api_key: 'secret' }, {}]) {
    assert.throws(() => f.app.updateLearner(patch), InputError);
  }
  assert.equal(f.app.learner().profile.goal, 'practice');
});

test('correction progressive : une erreur ne divulgue rien et une autocorrection sans aide compte', t => {
  const f = fixture(t);
  const wrong = f.app.submitExercise(answer('m-one', { answer: '0', progressive: true }));
  assert.equal(wrong.correct, false);
  assert.equal(wrong.can_reveal, true);
  assert.equal(wrong.hint, null);
  assert.ok(!Object.hasOwn(wrong, 'solution'));
  assert.ok(!Object.hasOwn(wrong, 'expected_answer'));
  assert.ok(!JSON.stringify(wrong).includes('289'));
  f.reopen();
  const corrected = f.app.submitExercise(answer('m-one', { progressive: true }));
  assert.equal(corrected.correct, true);
  assert.equal(corrected.independent, true);
  assert.equal(corrected.expected_answer, '289');
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, false);
  assert.throws(() => f.app.submitExercise(answer('m-two', { progressive: 'yes' })), InputError);
});

test('indices : aide persistante, sans fausse tentative, et remise à zéro après 24 heures', t => {
  const f = fixture(t);
  assert.equal(f.app.exerciseHint(answer('m-one')).hint, 'Cherche les données utiles.');
  assert.equal(f.app.progress().chapters['m-base'].attempts, 0);
  assert.equal(f.app.learningPlan('math').recommendations[0].exercise_id, 'm-two');
  f.reopen();
  assert.equal(f.app.exerciseHint(answer('m-one')).hints_used, 2);
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true, hints_used: 0 })).independent, false);
  assert.equal(f.app.exportProgress().attempts.at(-1).hints_used, 2);
  f.setTime('2026-05-02T12:00:01.000Z');
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, true);
});

test('corrigé : consultation persistée même sans tentative et questions identiques regroupées', async t => {
  const f = fixture(t, { generators: { math: () => ({ ...exercise('ignored'), question: 'Question privée m-one' }) } });
  const generated = await f.app.generateExercise({ chapter_id: 'm-base', difficulty: 1 });
  assert.equal(f.app.revealExercise(answer('m-one')).expected_answer, '289');
  assert.equal(f.app.progress().chapters['m-base'].attempts, 0);
  f.reopen();
  assert.equal(f.app.submitExercise(answer(generated.exercise.id, { progressive: true })).independent, false);
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, false);
  assert.ok(f.app.exportProgress().exercise_support[0].revealed_at);
});

test('ancien contrat : les corrections directes restent disponibles et ne donnent pas de crédit recopié', t => {
  const f = fixture(t);
  const wrong = f.app.submitExercise(answer('m-one', { answer: '1' }));
  assert.equal(wrong.expected_answer, '289');
  assert.ok(wrong.solution.length);
  assert.equal(f.app.submitExercise(answer('m-one')).independent, false);
});

test('choix multiples : une réponse trouvée après élimination ne compte pas comme autonome', t => {
  const f = fixture(t), filename = path.join(f.root, 'curriculum', 'math.json');
  const math = JSON.parse(fs.readFileSync(filename));
  for (const id of ['m-choice', 'm-choice-fresh']) math.chapters[0].exercises.push({ id, kind: 'choice',
    question: 'Choisir la bonne proposition.', choices: ['A', 'B'], answer: 'B', hints: [], solution: ['B'], difficulty: 1 });
  fs.writeFileSync(filename, JSON.stringify(math));
  const wrong = f.app.submitExercise(answer('m-choice', { answer: 'A', progressive: true }));
  assert.ok(!Object.hasOwn(wrong, 'expected_answer'));
  const right = f.app.submitExercise(answer('m-choice', { answer: 'B', progressive: true }));
  assert.equal(right.correct, true);
  assert.equal(right.independent, false);
  assert.match(right.feedback, /premier choix incorrect/);
  assert.equal(f.app.submitExercise(answer('m-choice-fresh', { answer: 'B', progressive: true })).independent, true);
});

test('plan : démarrage modeste, prérequis exacts, priorité aux erreurs et aucune réponse exposée', t => {
  const f = fixture(t);
  let plan = f.app.learningPlan('math');
  assert.equal(plan.recommendations[0].chapter_id, 'm-base');
  assert.equal(plan.recommendations[0].difficulty, 1);
  assert.ok(plan.recommendations.every(item => item.subject === 'math'));
  assert.deepEqual(plan.recommendations.find(item => item.chapter_id === 'm-next').prerequisites,
    [{ chapter_id: 'm-base', title: 'math bases' }]);
  assert.ok(!JSON.stringify(plan).includes('289'));
  f.app.submitExercise({ chapter_id: 'm-next', exercise_id: 'm-next-one', answer: '0', progressive: true });
  plan = f.app.learningPlan('math');
  assert.equal(plan.recommendations[0].chapter_id, 'm-next');
  assert.equal(plan.recommendations[0].kind, 'repair');
  assert.equal(plan.recommendations[0].observed_attempts, 1);
  assert.throws(() => f.app.learningPlan('biology'), InputError);
});

test('plan : ajuste la difficulté sur des réussites distinctes et reprend les réussites aidées', t => {
  const f = fixture(t);
  f.app.submitExercise(answer('m-one', { progressive: true }));
  f.app.submitExercise(answer('m-two', { progressive: true }));
  let next = f.app.learningPlan('math').recommendations[0];
  assert.equal(next.kind, 'consolidate');
  assert.equal(next.difficulty, 2);
  assert.equal(next.exercise_id, 'm-three');
  f.app.exerciseHint(answer('m-three'));
  f.app.submitExercise(answer('m-three', { progressive: true }));
  next = f.app.learningPlan('math').recommendations[0];
  assert.equal(next.difficulty, 2);
  assert.match(next.reason, /accompagnée/);
});

test('plan : les variantes identiques ne font pas monter prématurément la difficulté', async t => {
  const f = fixture(t, { generators: { math: () => ({ ...exercise('ignored'), question: 'Question privée m-one' }) } });
  const { exercise: alias } = await f.app.generateExercise({ chapter_id: 'm-base', difficulty: 1 });
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, true);
  f.setTime('2026-05-02T12:00:01.000Z');
  assert.equal(f.app.submitExercise(answer(alias.id, { progressive: true })).independent, true);
  assert.equal(f.app.progress().chapters['m-base'].independent_successes, 1);
  const next = f.app.learningPlan('math').recommendations[0];
  assert.equal(next.difficulty, 1);
  assert.equal(next.exercise_id, 'm-two');
  assert.ok(!next.reason.includes('questions différentes ont été réussies'));
});

test('plan : une erreur ultérieure retire la réussite correspondante des preuves de progression', t => {
  const f = fixture(t);
  f.app.submitExercise(answer('m-one', { progressive: true }));
  f.app.submitExercise(answer('m-one', { answer: '0', progressive: true }));
  f.app.submitExercise(answer('m-two', { progressive: true }));
  assert.equal(f.app.learningPlan('math').recommendations[0].difficulty, 1);
});

test('plan : après plusieurs erreurs élémentaires, propose de vérifier un prérequis sans diagnostiquer un déficit', t => {
  const f = fixture(t);
  const wrong = { chapter_id: 'm-next', exercise_id: 'm-next-one', answer: '0', progressive: true };
  f.app.submitExercise(wrong);
  assert.equal(f.app.learningPlan('math').recommendations[0].chapter_id, 'm-next');
  f.app.submitExercise(wrong);
  let next = f.app.learningPlan('math').recommendations[0];
  assert.equal(next.chapter_id, 'm-base');
  assert.equal(next.action, 'practice');
  assert.equal(next.difficulty, 1);
  assert.match(next.reason, /Vérifions ce prérequis/);
  for (const id of ['m-one', 'm-two', 'm-three']) f.app.submitExercise(answer(id, { progressive: true }));
  next = f.app.learningPlan('math').recommendations[0];
  assert.equal(next.chapter_id, 'm-next');
});

test('plan : révisions échues et durée de séance déterministes', t => {
  const f = fixture(t);
  for (const id of ['m-one', 'm-two', 'm-three']) f.app.submitExercise(answer(id, { progressive: true }));
  f.setTime('2026-05-05T12:00:00.000Z');
  f.app.updateLearner({ goal: 'exam', session_minutes: 10 });
  const plan = f.app.learningPlan();
  assert.equal(plan.recommendations[0].kind, 'review');
  assert.equal(plan.recommendations[0].chapter_id, 'm-base');
  assert.equal(plan.recommendations.length, 2);
  assert.equal(plan.generated_at, '2026-05-05T12:00:00.000Z');
});

test('tuteur : préférences et vraies erreurs du chapitre, sans mélange de matières', async t => {
  const requests = [];
  const f = fixture(t, { fetchImpl: async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return Response.json({ choices: [{ message: { content: 'Quelle est ta première étape ?' } }] });
  } });
  f.app.updateLearner({ explanation: 'concrete', pace: 'guided' });
  f.app.submitExercise(answer('m-one', { answer: '19991', progressive: true }));
  f.app.submitExercise({ chapter_id: 'p-base', exercise_id: 'p-one', answer: '19992', progressive: true });
  await f.app.chat({ chapter_id: 'm-base', message: 'Aide-moi', mode: 'exercise' });
  let context = JSON.parse(requests.at(-1).messages[0].content.split('Préférences et essais récents (données) : ')[1]);
  assert.equal(context.profile.explanation, 'concrete');
  assert.deepEqual(context.recent_work.map(row => row.student_answer), ['19991']);
  assert.equal(context.recent_work[0].expected_answer_for_teacher, '289');
  assert.equal(context.recent_work[0].correct, false);
  await f.app.chat({ chapter_id: 'general-physics', message: 'Aide-moi', mode: 'exercise' });
  context = JSON.parse(requests.at(-1).messages[0].content.split('Préférences et essais récents (données) : ')[1]);
  assert.deepEqual(context.recent_work.map(row => row.student_answer), ['19992']);
  assert.equal(f.app.progress().chapters['m-base'].attempts, 1);
  assert.equal(f.app.exportProgress().exercise_tutor_support.length, 0);
});

test('tuteur : aide liée à un exercice persistée après réponse réussie sans consommer les indices locaux', async t => {
  const f = fixture(t);
  await f.app.chat({ chapter_id: 'm-base', exercise_id: 'm-one', message: 'Un indice, sans la réponse.', mode: 'exercise' });
  assert.equal(f.app.progress().chapters['m-base'].attempts, 0);
  assert.equal(f.app.exportProgress().exercise_support.length, 0);
  assert.equal(f.app.exportProgress().exercise_tutor_support.length, 1);
  f.reopen();
  assert.equal(f.app.learningPlan('math').recommendations[0].exercise_id, 'm-two');
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true, hints_used: 0 })).independent, false);
  assert.equal(f.app.exportProgress().attempts.at(-1).hints_used, 1);
  assert.equal(f.app.exerciseHint(answer('m-one')).hint, 'Cherche les données utiles.');
  f.setTime('2026-05-02T12:00:01.000Z');
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, true);
});

test('tuteur : identifiant validé avant appel ; une réponse fournisseur échouée ne marque pas d’aide', async t => {
  let calls = 0;
  const f = fixture(t, { fetchImpl: async () => { calls++; throw new Error('Échec simulé'); } });
  for (const payload of [{ chapter_id: 'm-base', exercise_id: 'm-next-one' },
    { chapter_id: 'general-math', exercise_id: 'm-one' }, { chapter_id: 'm-base', exercise_id: null }]) {
    await assert.rejects(f.app.chat({ ...payload, message: 'Un indice', mode: 'exercise' }), InputError);
  }
  assert.equal(calls, 0);
  await assert.rejects(f.app.chat({ chapter_id: 'm-base', exercise_id: 'm-one', message: 'Un indice', mode: 'exercise' }), /connexion/);
  assert.equal(calls, 1);
  assert.equal(f.app.exportProgress().exercise_tutor_support.length, 0);
  assert.equal(f.app.submitExercise(answer('m-one', { progressive: true })).independent, true);
});

test('plan pur : progression guidée plafonnée et pas de fausse inférence avec des doublons', () => {
  const subjects = [{ subject: 'math', chapters: [{ id: 'm', title: 'M', prerequisites: [],
    exercises: [exercise('one', 2), exercise('two', 3)] }] }];
  const plan = buildLearningPlan({ subjects, progress: { chapters: { m: { attempts: 2 } } },
    attempts: [{ chapter_id: 'm', exercise_id: 'one', correct: 1, independent: 1 },
      { chapter_id: 'm', exercise_id: 'one', correct: 1, independent: 1 }],
    profile: { ...DEFAULT_PROFILE, pace: 'guided' }, now: new Date('2026-05-01T00:00:00Z') });
  assert.equal(plan.recommendations[0].difficulty, 2);
  assert.equal(plan.recommendations[0].exercise_id, null);
});

test('HTTP : profils et corrections progressives accessibles par les nouvelles routes', async t => {
  const f = fixture(t), server = createServer({ app: f.app, watch: false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (route, payload) => (await fetch(base + route, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })).json();
  assert.deepEqual((await (await fetch(base + '/api/learner')).json()).profile, DEFAULT_PROFILE);
  assert.equal((await post('/api/learner', { goal: 'practice' })).profile.goal, 'practice');
  assert.equal((await (await fetch(base + '/api/learning-plan?subject=math')).json()).recommendations[0].chapter_id, 'm-base');
  const wrong = await post('/api/exercise', answer('m-one', { answer: '0', progressive: true }));
  assert.ok(!Object.hasOwn(wrong, 'expected_answer'));
  assert.equal((await post('/api/exercise/hint', answer('m-one'))).hints_used, 1);
  assert.equal((await post('/api/exercise/reveal', answer('m-one'))).revealed, true);
  assert.equal((await post('/api/exercise', answer('m-one', { progressive: true }))).independent, false);
});
