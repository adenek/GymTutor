import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, supportedChemistryChapters } from '../chemistry-exercises.mjs';

const subject = JSON.parse(readFileSync(new URL('../curriculum/chemistry.json', import.meta.url), 'utf8'));
function seeded(seed) {
  let value = seed >>> 0;
  return () => { value += 0x6D2B79F5; let x = value; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function close(actual, expected, relative = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= Math.max(1e-9, Math.abs(expected) * relative), `Attendu ${expected}, obtenu ${actual}`);
}
const values = question => [...question.matchAll(/(?<![A-Za-z₀-₉])\d+(?:,\d+)?/gu)].map(match => Number(match[0].replace(',', '.')));

test('chimie : les onze chapitres ont un générateur à trois difficultés et de vraies variantes', () => {
  assert.equal(subject.subject, 'chemistry');
  assert.equal(subject.chapters.length, 11);
  assert.deepEqual([...supportedChemistryChapters].sort(), subject.chapters.map(chapter => chapter.id).sort());
  for (const id of supportedChemistryChapters) for (const difficulty of [1, 2, 3]) {
    const questions = new Set();
    for (let seed = 1; seed <= 80; seed++) {
      const exercise = generate(id, difficulty, seeded(seed));
      assert.equal(exercise.difficulty, difficulty);
      assert.ok(exercise.question.length > 25);
      assert.ok(exercise.hints.length && exercise.solution.length);
      assert.deepEqual(exercise, generate(id, difficulty, seeded(seed)));
      if (exercise.kind === 'numeric') { assert.ok(Number.isFinite(exercise.answer)); assert.ok(exercise.tolerance > 0); }
      else { assert.equal(exercise.kind, 'choice'); assert.equal(new Set(exercise.choices).size, exercise.choices.length); assert.ok(exercise.choices.includes(exercise.answer)); }
      assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(exercise)));
      questions.add(exercise.question);
    }
    assert.ok(questions.size >= 3, `${id}/${difficulty} doit varier le fond de la question`);
  }
});

const minimumAnswers = {
  'c-atome': [6, 10, 12.9], 'c-reactions': [15, 2, 2], 'c-mole': [0.5, 4.5, 6.022e22],
  'c-solutions': [5, 0.1, 0.1], 'c-acides-bases': [10, 2, 10], 'c-redox': [1, 6, 0.1],
};
for (const [id, expected] of Object.entries(minimumAnswers)) test(`${id} : corrigés numériques de référence`, () => {
  expected.forEach((answer, index) => close(generate(id, index + 1, () => 0).answer, answer));
});

test('réaction : le bilan maximal respecte les deux stocks et laisse un réactif épuisé', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const exercise = generate('c-reactions', 3, seeded(seed));
    const match = exercise.question.match(/de (\d+) mol de H₂ et (\d+) mol de O₂/);
    const h = Number(match[1]), o = Number(match[2]);
    assert.ok(exercise.answer <= h);
    assert.ok(exercise.answer / 2 <= o);
    assert.ok(exercise.answer === h || exercise.answer / 2 === o);
    assert.ok(exercise.question.includes('sans expérience'));
  }
});

test('solutions : conversion mL vers L et conservation de la quantité de soluté', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const concentration = generate('c-solutions', 2, seeded(seed));
    const match = concentration.question.match(/n = (\d+(?:,\d+)?) mol.*V = (\d+) mL/);
    const n = Number(match[1].replace(',', '.')), volume = Number(match[2]);
    close(concentration.answer * volume / 1000, n);
    const dilution = generate('c-solutions', 3, seeded(seed));
    const parts = dilution.question.match(/c₁ = (\d+(?:,\d+)?) mol\/L.*V₁ = (\d+) mL.*V₂ = (\d+) mL/);
    const before = Number(parts[1].replace(',', '.')), initial = Number(parts[2]), final = Number(parts[3]);
    close(dilution.answer * final, before * initial);
    assert.ok(dilution.answer < before);
  }
});

test('acido-basique : rapports logarithmiques et équivalence 1:1', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const comparison = generate('c-acides-bases', 1, seeded(seed));
    const match = comparison.question.match(/pH de (\d+) et (\d+)/);
    close(comparison.answer, (10 ** -Number(match[1])) / (10 ** -Number(match[2])));
    const neutralisation = generate('c-acides-bases', 3, seeded(seed));
    const numbers = values(neutralisation.question.replace('H₃O⁺ + OH⁻ → 2 H₂O,', ''));
    const [acid, volume, base] = numbers;
    close(neutralisation.answer * base, acid * volume);
  }
});

test('entités : NaCl est compté en entités formulaires, jamais en molécules isolées', () => {
  let found = false;
  for (let seed = 1; seed <= 100; seed++) {
    const exercise = generate('c-mole', 3, seeded(seed));
    if (exercise.question.includes('NaCl')) {
      found = true; assert.ok(exercise.question.includes('entités formulaires')); assert.equal(exercise.unit, 'entités formulaires');
      assert.ok(!exercise.question.includes('molécules'));
    }
  }
  assert.ok(found);
});

test('chimie : erreurs d’entrée refusées sans valeurs silencieusement inventées', () => {
  assert.throws(() => generate('inconnu', 1), RangeError);
  for (const difficulty of [0, 4, 1.5, '1']) assert.throws(() => generate('c-atome', difficulty), RangeError);
  assert.throws(() => generate('c-matiere', 1, null), TypeError);
  for (const value of [-0.1, 1, NaN, Infinity]) assert.throws(() => generate('c-solutions', 1, () => value), RangeError);
});
