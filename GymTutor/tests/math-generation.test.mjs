import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generate, chapterIds } from '../math-exercises.mjs';

function seeded(seed) {
  return function random() {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const decimal = value => Number(value.replace(',', '.'));
function close(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
}
function setContains(text, value) {
  if (text === 'ℝ') return true;
  return text.split(' ∪ ').some(part => {
    const match = part.match(/^([\[\]])(−∞|-?\d+) ; (\+∞|-?\d+)([\[\]])$/);
    assert.ok(match, `Intervalle inconnu : ${part}`);
    const lower = match[2] === '−∞' ? -Infinity : Number(match[2]);
    const upper = match[3] === '+∞' ? Infinity : Number(match[3]);
    return (match[1] === '[' ? value >= lower : value > lower)
      && (match[4] === ']' ? value <= upper : value < upper);
  });
}

test('chaque chapitre du programme possède les trois difficultés', async () => {
  const curriculum = JSON.parse(await readFile(new URL('../curriculum/math.json', import.meta.url), 'utf8'));
  assert.deepEqual([...chapterIds].sort(), curriculum.chapters.map(c => c.id).sort());
  assert.equal(chapterIds.length, 25);
});

for (const id of chapterIds) {
  for (let difficulty = 1; difficulty <= 3; difficulty++) {
    test(`${id}, niveau ${difficulty} : contrat et données renouvelées`, () => {
      const questions = new Set();
      for (let seed = 1; seed <= 30; seed++) {
        const exercise = generate(id, difficulty, seeded(seed));
        questions.add(exercise.question);
        assert.equal(exercise.difficulty, difficulty);
        assert.ok(exercise.question.length > 10);
        assert.ok(exercise.hints.length >= 2 && exercise.hints.every(h => typeof h === 'string' && h.length));
        assert.ok(exercise.solution.length && exercise.solution.every(s => typeof s === 'string' && s.length));
        assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(exercise)));
        assert.ok(!Object.hasOwn(exercise, 'id'), 'Le serveur attribue l’identifiant.');
        if (exercise.kind === 'numeric') {
          assert.ok(Number.isFinite(exercise.answer));
          assert.ok(exercise.tolerance > 0 && exercise.tolerance <= 1e-5);
        } else {
          assert.equal(exercise.kind, 'choice');
          assert.ok(exercise.choices.includes(exercise.answer));
          assert.equal(new Set(exercise.choices).size, exercise.choices.length);
          assert.ok(exercise.choices.length >= 3);
        }
      }
      assert.ok(questions.size > 1, 'Les données de la question doivent varier.');
    });
  }
}

test('un RNG fourni rend la génération reproductible', () => {
  for (const id of chapterIds) for (let level = 1; level <= 3; level++) {
    assert.deepEqual(generate(id, level, seeded(321)), generate(id, level, seeded(321)));
  }
});

test('les entrées invalides sont refusées clairement', () => {
  for (const level of [0, 4, 1.5, '1', null]) assert.throws(() => generate('m-nombres', level), RangeError);
  for (const id of ['inconnu', '__proto__', 'constructor']) assert.throws(() => generate(id, 1), RangeError);
  assert.throws(() => generate('m-nombres', 1, 42), TypeError);
  for (const value of [-0.1, 1, NaN]) assert.throws(() => generate('m-nombres', 1, () => value), RangeError);
});

test('différence puis division de fractions : recalcul depuis les données de l’énoncé', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const e = generate('m-nombres', 3, seeded(seed));
    const [, a, b, c, d, f, g] = e.question.match(/\((\d+)\/(\d+) − (\d+)\/(\d+)\) ÷ \((\d+)\/(\d+)\)/).map(Number);
    close(e.answer, (a / b - c / d) / (f / g));
  }
});

test('prix initial : contrôle inverse des deux variations', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const e = generate('m-proportions', 3, seeded(seed));
    const match = e.question.match(/hausse de (\d+) % puis une baisse de (\d+) %, un prix vaut ([\d,]+) Kč/);
    const p = Number(match[1]), q = Number(match[2]), final = decimal(match[3]);
    close(e.answer * (1 + p / 100) * (1 - q / 100), final);
  }
});

test('ensembles de solutions : vérification numérique indépendante des signes', () => {
  for (let seed = 1; seed <= 30; seed++) {
    for (const level of [2, 3]) {
      const e = generate('m-inequations', level, seeded(seed));
      const roots = [...e.question.matchAll(/x − \((-?\d+)\)/g)].map(m => Number(m[1]));
      const [r, s] = roots;
      for (let step = -80; step <= 80; step++) {
        const x = step / 4;
        const valid = level === 2 ? (x - r) * (x - s) <= 0 : x !== s && (x - r) / (x - s) >= 0;
        assert.equal(setContains(e.answer, x), valid, `${e.question}, x=${x}`);
      }
    }
    const e = generate('m-quadratique', 3, seeded(seed));
    const match = e.question.match(/Résoudre (-?\d+)x² ([+−]) (\d+)x ([+−]) (\d+) ≥ 0/);
    const a = Number(match[1]), b = Number(match[3]) * (match[2] === '−' ? -1 : 1), c = Number(match[5]) * (match[4] === '−' ? -1 : 1);
    for (let step = -80; step <= 80; step++) {
      const x = step / 4;
      assert.equal(setContains(e.answer, x), a * x * x + b * x + c >= 0, `${e.question}, x=${x}`);
    }
  }
});

test('domaines : la racine et le dénominateur imposent simultanément leurs conditions', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const e = generate('m-fonctions', 3, seeded(seed));
    const match = e.question.match(/√\((-?\d+) − x\)\/\(x − \((-?\d+)\)\)/);
    const p = Number(match[1]), q = Number(match[2]);
    for (let step = -60; step <= 60; step++) {
      const x = step / 4;
      assert.equal(setContains(e.answer, x), p - x >= 0 && x !== q);
    }
  }
});

test('racines et logarithmes : chaque réponse vérifie les domaines et l’équation initiale', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const radical = generate('m-equations-domaines', 2, seeded(seed));
    const constant = Number(radical.question.match(/√\(x \+ (\d+)\)/)[1]);
    assert.ok(radical.answer >= 0);
    close(Math.sqrt(radical.answer + constant), radical.answer);
    const logarithm = generate('m-exp-log', 3, seeded(seed));
    const base = Number(logarithm.question.match(/base (\d+)/)[1]);
    const [p, q] = [...logarithm.question.matchAll(/x − \((-?\d+)\)/g)].map(m => Number(m[1]));
    assert.ok(logarithm.answer > p && logarithm.answer > q);
    close((Math.log(logarithm.answer - p) + Math.log(logarithm.answer - q)) / Math.log(base), 1);
  }
});

test('finance : l’arrondi au centime suit un calcul entier exact', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const e = generate('m-suites', 3, seeded(seed));
    const match = e.question.match(/capital de (\d+) Kč rapporte (\d+) %.*après (\d+) ans/);
    const [capital, rate, years] = match.slice(1).map(Number);
    let numerator = BigInt(capital) * 100n, denominator = 1n;
    for (let n = 0; n < years; n++) { numerator *= BigInt(100 + rate); denominator *= 100n; }
    const quotient = numerator / denominator, remainder = numerator % denominator;
    const cents = quotient + (2n * remainder >= denominator ? 1n : 0n);
    assert.equal(e.answer, Number(cents) / 100);
  }
});

test('statistiques : variance et quartiles recalculés à partir de la série', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const variance = generate('m-statistiques', 2, seeded(seed));
    const values = variance.question.match(/population (-?\d+) ; (-?\d+) ; (-?\d+),/).slice(1).map(Number);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    close(variance.answer, values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / values.length);
    const quartiles = generate('m-statistiques', 3, seeded(seed));
    const data = quartiles.question.match(/Série triée : ([\d ;]+)\./)[1].split(' ; ').map(Number);
    const q1 = (data[1] + data[2]) / 2, q3 = (data[6] + data[7]) / 2;
    close(quartiles.answer, q3 - q1);
  }
});
