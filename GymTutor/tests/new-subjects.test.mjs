import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TutorApplication, createServer, InputError } from '../server.mjs';

const additions = ['chemistry', 'biology', 'czech-literature'];
function fixture(t) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gymtutor-five-subjects-'));
  const requests = [];
  const app = new TutorApplication({ dataDir, env: { OPENAI_API_KEY: 'simulated-provider-only', GEMINI_API_KEY: '' },
    fetchImpl: async (_url, options) => {
      requests.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: 'Quel indice justifie ta réponse ?' } }] });
    } });
  t.after(() => {
    app.close();
    assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(tmpdir()));
    assert.ok(path.basename(dataDir).startsWith('gymtutor-five-subjects-'));
    rmSync(dataDir, { recursive: true, force: true });
  });
  return { app, requests };
}

test('nouvelles matières : cours, parcours, corrections et export restent séparés', t => {
  const { app } = fixture(t);
  for (const subject of additions) {
    const catalogue = app.curriculum().subjects.find(item => item.subject === subject);
    assert.ok(catalogue && catalogue.chapters.length >= 10, subject);
    const plan = app.learningPlan(subject);
    assert.ok(plan.recommendations.length);
    assert.ok(plan.recommendations.every(item => item.subject === subject));
    assert.ok(plan.recommendations.every(item => catalogue.chapters.some(chapter => chapter.id === item.chapter_id)));
    const chapter = app.findChapter(catalogue.chapters[0].id);
    const exercise = chapter.exercises[0];
    const result = app.submitExercise({ chapter_id: chapter.id, exercise_id: exercise.id,
      answer: String(exercise.answer), progressive: true });
    assert.equal(result.correct, true, subject);
    assert.equal(result.independent, true, subject);
    const context = app.learningContext(`general-${subject}`);
    assert.equal(context.recent_work.length, 1);
    assert.equal(context.recent_work[0].chapter_id, chapter.id);
  }
  assert.equal(app.exportProgress().attempts.length, 3);
  for (const subject of ['math', 'physics']) {
    assert.equal(app.learningContext(`general-${subject}`).recent_work.length, 0);
  }
  assert.throws(() => app.learningPlan('invented-subject'), InputError);
});

test('tuteur : discussion générale et explication par chapitre disponibles dans les cinq matières', async t => {
  const { app, requests } = fixture(t);
  const subjects = app.curriculum().subjects;
  for (const { subject, label, chapters } of subjects) {
    const context = app.chatContext(`general-${subject}`);
    assert.equal(context.course.subject, subject);
    assert.equal(context.course.label, label);
    assert.equal(context.course.available_chapters.length, chapters.length);
    assert.equal(await app.chat({ chapter_id: `general-${subject}`, mode: 'understand', message: 'Aide-moi à comprendre cette matière.' }),
      'Quel indice justifie ta réponse ?');
    assert.ok(requests.at(-1).messages[0].content.includes(`"subject":"${subject}"`));
    assert.equal(app.chatContext(chapters[0].id).course.subject, subject);
  }
  const prompt = requests.at(-1).messages[0].content;
  assert.ok(prompt.includes('distingue auteur, narrateur et personnage'));
  assert.ok(prompt.includes('N’invente jamais de citation'));
  assert.equal(app.exportProgress().attempts.length, 0);
});

test('HTTP : les nouveaux parcours sont utilisables et les réponses restent privées', async t => {
  const { app } = fixture(t);
  const server = createServer({ app, watch: false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeDevClients(); server.close(resolve); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const subject of additions) {
    const response = await fetch(`${base}/api/learning-plan?subject=${subject}`);
    assert.equal(response.status, 200, subject);
    const plan = await response.json();
    assert.ok(plan.recommendations.every(item => item.subject === subject));
  }
  const catalogue = await (await fetch(`${base}/api/curriculum`)).json();
  assert.equal(catalogue.subjects.length, 5);
  for (const subject of catalogue.subjects) for (const chapter of subject.chapters) for (const exercise of chapter.exercises) {
    assert.equal(Object.hasOwn(exercise, 'answer'), false);
    assert.equal(Object.hasOwn(exercise, 'solution'), false);
  }
});
