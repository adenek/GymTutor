import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import '../static/physics-visuals.js';
import '../static/visuals.js';
import '../static/science-visuals.js';
import '../static/foundation-visuals.js';
import '../static/lesson-support.js';

const directory = new URL('../curriculum/', import.meta.url);
const subjects = readdirSync(directory).filter(name => name.endsWith('.json'))
  .map(name => JSON.parse(readFileSync(new URL(name, directory), 'utf8')));
const chapters = subjects.flatMap(subject => subject.chapters);
const support = globalThis.GymLessonSupport;

test('Comprendre : chacun des 82 chapitres possède un vrai fournisseur de visuel local', () => {
  assert.equal(chapters.length, 82);
  const counts = {};
  for (const chapter of chapters) {
    const provider = support.providerName(chapter);
    assert.ok(provider, chapter.id);
    counts[provider] = (counts[provider] || 0) + 1;
  }
  assert.deepEqual(counts, { science: 23, foundation: 35, interactive: 24 });
});

test('Comprendre : exemple complet pour chaque chapitre, sans double affichage du même exemple', () => {
  for (const chapter of chapters) {
    const examples = support.examplesFor(chapter);
    assert.ok(examples.length, chapter.id);
    const signatures = new Set();
    for (const example of examples) {
      assert.ok(example.question && example.answer && example.steps.length >= 3, chapter.id);
      assert.ok(example.steps.every(step => typeof step === 'string' && step.trim()), chapter.id);
      const signature = JSON.stringify([example.question, example.steps, example.answer]);
      assert.equal(signatures.has(signature), false, chapter.id);
      signatures.add(signature);
    }
  }
  const example = { question: 'Comparer les indices', steps: ['Observer', 'Relier', 'Justifier'], answer: 'Une interprétation étayée' };
  assert.equal(support.examplesFor({ worked_example: example, lesson: [{ example: structuredClone(example) }] }).length, 1);
});

test('Comprendre : les schémas des nouvelles matières et des fondations ont des descriptions', () => {
  for (const chapter of chapters.filter(chapter => !chapter.visual)) {
    const provider = support.providerName(chapter) === 'science' ? globalThis.GymScienceVisuals : globalThis.GymFoundationVisuals;
    const diagram = provider.render(chapter.id);
    assert.ok(diagram.title && diagram.caption, chapter.id);
    assert.ok(diagram.description && /<(?:rect|circle|path|line|text|g)\b/.test(diagram.svg), chapter.id);
    if (diagram.svg.startsWith('<svg')) assert.ok(diagram.svg.includes('<title') && diagram.svg.includes('<desc'), chapter.id);
    assert.ok(!/undefined|NaN|Infinity/.test(diagram.svg), chapter.id);
  }
});
