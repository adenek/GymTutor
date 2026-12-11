import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generate, supportedPhysicsChapters } from '../physics-exercises.mjs';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const nums = text => [...text.matchAll(/[−-]?\d+(?:[,.]\d+)?/gu)]
  .map(match => Number(match[0].replace('−', '-').replace(',', '.')));
function close(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `Attendu ${expected}, obtenu ${actual}, marge ${tolerance}`);
}

test('chaque chapitre du programme physique possède les trois niveaux', async () => {
  const content = JSON.parse(await readFile(new URL('../curriculum/physics.json', import.meta.url), 'utf8'));
  assert.equal(supportedPhysicsChapters.length, 22);
  assert.deepEqual([...supportedPhysicsChapters].sort(), content.chapters.map(ch => ch.id).sort());
  for (const id of supportedPhysicsChapters) {
    for (const difficulty of [1, 2, 3]) {
      const questions = new Set();
      for (let seed = 1; seed <= 40; seed += 1) {
        const exercise = generate(id, difficulty, seeded(seed));
        const context = `${id}, difficulté ${difficulty}, graine ${seed}`;
        assert.equal(exercise.kind, 'numeric', context);
        assert.equal(exercise.difficulty, difficulty, context);
        assert.ok(exercise.question.length > 25, context);
        assert.ok(Number.isFinite(exercise.answer), context);
        assert.ok(exercise.unit.length > 0, context);
        assert.ok(exercise.tolerance > 0, context);
        if (exercise.answer !== 0) assert.ok(exercise.tolerance < Math.abs(exercise.answer) / 1000, context);
        assert.equal(exercise.hints.length, 2, context);
        assert.ok(exercise.hints.every(hint => typeof hint === 'string' && hint.trim().length > 0), context);
        assert.ok(exercise.solution.length >= 1, context);
        assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(exercise)), context);
        assert.deepEqual(exercise, generate(id, difficulty, seeded(seed)), context);
        questions.add(exercise.question);
      }
      assert.ok(questions.size >= 3, `${id}/${difficulty} doit varier ses paramètres`);
    }
  }
});

// Independently worked minimum-parameter examples, including unit conversions.
const minimumAnswers = {
  'p-mesures': [1, 1, 1000],
  'p-mouvement': [2, 50, 1.6],
  'p-forces': [20, 5, 10],
  'p-fluides': [100, 10000, 16],
  'p-energie': [20, 20, 1],
  'p-chaleur': [5, 10500, 35500],
  'p-circuits': [0.1, 0.1, 240],
  'p-son-lumiere': [5, 34, 51],
  'p-terre-univers': [2, 30000000, 30],
  'p-cinematique': [1, 4.5, 9],
  'p-dynamique': [1, 1, 1],
  'p-gravitation': [3.2, 10, 9],
  'p-conservation': [4, 30, 4],
  'p-ondes': [20, 0.5, 50],
  'p-thermodynamique': [253.15, 100, 100],
  'p-materiaux': [0.5, 100, 1000.1],
  'p-electrostatique': [0.001, 5000, 1.2],
  'p-courant': [1, 1, 2],
  'p-induction': [0.01, 0.001, 0.1],
  'p-alternatif': [200, 30, 2],
  'p-optique': [2, 12, 0.18],
  'p-microscopique': [1.3252, 100, 993.9],
};

for (const [id, answers] of Object.entries(minimumAnswers)) {
  test(`${id} : trois corrigés de référence`, () => {
    answers.forEach((answer, index) => close(generate(id, index + 1, () => 0).answer, answer));
  });
}

test('les bilans physiques restent cohérents pour des paramètres variés', () => {
  for (let seed = 50; seed < 100; seed += 1) {
    let exercise = generate('p-mouvement', 3, seeded(seed));
    let [d1, t1, pause, d2, t2] = nums(exercise.question);
    // Reconstruct the total path from the rounded average velocity.
    close(exercise.answer * (t1 + pause + t2), d1 + d2, 0.0051 * (t1 + pause + t2));

    exercise = generate('p-dynamique', 3, seeded(seed));
    let [m1, v1, m2, v2] = nums(exercise.question);
    close(exercise.answer * (m1 + m2), m1 * v1 + m2 * v2, 0.0051 * (m1 + m2));

    exercise = generate('p-gravitation', 2, seeded(seed));
    let [force, factor] = nums(exercise.question);
    close(exercise.answer * factor * factor, force);

    exercise = generate('p-conservation', 3, seeded(seed));
    let [mass, height, dissipated, gravity] = nums(exercise.question);
    close(0.5 * mass * exercise.answer ** 2 + dissipated, mass * gravity * height);

    exercise = generate('p-thermodynamique', 3, seeded(seed));
    let [heat, pressure, volume1, volume2] = nums(exercise.question);
    close(exercise.answer + pressure * (volume2 - volume1) / 1000, heat);

    exercise = generate('p-electrostatique', 3, seeded(seed));
    let [microF, voltage, multiplier] = nums(exercise.question);
    const initialStored = microF / 1e6 * voltage ** 2 / 2;
    const finalStored = microF / 1e6 * (voltage * multiplier) ** 2 / 2;
    close(exercise.answer / 1000 + initialStored, finalStored);

    exercise = generate('p-induction', 3, seeded(seed));
    let [turns, areaCm2, field1, field2, duration] = nums(exercise.question);
    close(exercise.answer * duration, turns * (field2 - field1) * areaCm2 / 10000, 0.00051 * duration);

    exercise = generate('p-energie', 3, seeded(seed));
    let [powerKW, minutes, price] = nums(exercise.question);
    close(exercise.answer / price, powerKW * minutes / 60);

    exercise = generate('p-alternatif', 3, seeded(seed));
    let [primaryU, primaryI, primaryTurns, secondaryTurns] = nums(exercise.question);
    const secondaryU = primaryU * secondaryTurns / primaryTurns;
    close(exercise.answer * secondaryU, primaryU * primaryI);

    exercise = generate('p-optique', 2, seeded(seed));
    let [focal, objectDistance] = nums(exercise.question);
    const residual = Math.abs(1 / focal - 1 / objectDistance - 1 / exercise.answer);
    assert.ok(residual <= 0.0051 / (exercise.answer - 0.0051) ** 2 + 1e-12);

    exercise = generate('p-microscopique', 3, seeded(seed));
    const upper = Number(exercise.question.match(/E haut = (\d+)/u)[1]);
    const lower = Number(exercise.question.match(/E bas = (\d+)/u)[1]);
    const energyJ = (upper - lower) * 1e-19;
    // E × wavelength = h × c, allowing only the requested 0.1 nm rounding.
    close(energyJ * exercise.answer * 1e-9, 6.626e-34 * 3e8, energyJ * 0.051e-9);
  }
});

test('les petites forces ne peuvent pas être validées par une réponse zéro', () => {
  const exercise = generate('p-electrostatique', 1, () => 0);
  assert.equal(exercise.answer, 0.001);
  assert.ok(exercise.tolerance < 0.000001);
  assert.ok(Math.abs(exercise.answer) > exercise.tolerance);
});

function draws(values) {
  let index = 0;
  return () => {
    assert.ok(index < values.length, 'Le scénario fixe doit fournir tous les tirages.');
    return values[index++];
  };
}

test('photon : 496,95 nm est arrondi à 497,0 nm et accepté', () => {
  const exercise = generate('p-microscopique', 3, draws([0, 0.4]));
  assert.match(exercise.question, /E haut = 5 × 10⁻¹⁹ J à E bas = 1 × 10⁻¹⁹ J/u);
  assert.match(exercise.question, /1 chiffre après la virgule/u);
  // hc / ΔE = 496,95 nm, so the nearest tenth is 497,0 nm.
  assert.equal(exercise.answer, 497);
  assert.ok(Math.abs(497 - exercise.answer) <= exercise.tolerance);
  assert.match(exercise.solution.at(-1), /497 nm/u);
});

test('induction : 0,0375 V est arrondi à 0,038 V et accepté', () => {
  const exercise = generate('p-induction', 3, draws([0, 0.15, 0, 0, 0.7]));
  assert.deepEqual(nums(exercise.question).slice(0, 5), [50, 30, 0.1, 0.2, 0.4]);
  assert.match(exercise.question, /3 chiffres après la virgule/u);
  // 50 × (0,1 T) × (30/10 000 m²) / 0,4 s = 0,0375 V exactly.
  assert.equal(exercise.answer, 0.038);
  assert.ok(Math.abs(0.038 - exercise.answer) <= exercise.tolerance);
  assert.match(exercise.solution.at(-1), /0,038 V/u);
});

test('tous les arrondis des modèles induction et photon suivent le calcul rationnel exact', () => {
  // Positive rational rounding computed with integers, independently of IEEE 754.
  const halfUp = (numerator, denominator) => Number((2n * numerator + denominator) / (2n * denominator));
  for (let ni = 0; ni < 8; ni += 1) {
    for (let si = 0; si < 9; si += 1) {
      for (let bi = 0; bi < 4; bi += 1) {
        for (let ti = 0; ti < 5; ti += 1) {
          const exercise = generate('p-induction', 3,
            draws([(ni + 0.5) / 8, (si + 0.5) / 9, 0, (bi + 0.5) / 4, (ti + 0.5) / 5]));
          const turns = 50 * (ni + 1), areaCm2 = 10 * (si + 2);
          // U × 1000 = N × (ΔB in tenths) × (S in cm²) / (10 × time in tenths).
          const numerator = BigInt(turns * (bi + 1) * areaCm2);
          const denominator = BigInt(10 * (ti + 1));
          const expected = halfUp(numerator, denominator) / 1000;
          assert.equal(exercise.answer, expected, `N=${turns}, S=${areaCm2}, ΔB=${bi + 1}/10, Δt=${ti + 1}/10`);
        }
      }
    }
  }
  for (let delta = 2; delta <= 7; delta += 1) {
    const exercise = generate('p-microscopique', 3, draws([0, (delta - 2 + 0.5) / 6]));
    // λ × 10 in nm = 19878 / ΔE coefficient.
    const expected = halfUp(19878n, BigInt(delta)) / 10;
    assert.equal(exercise.answer, expected);
  }
});

test('une vitesse négative est arrondie symétriquement au centième', () => {
  const exercise = generate('p-dynamique', 3, draws([0.5, 0.9, 0, 0.7]));
  assert.deepEqual(nums(exercise.question).slice(0, 4), [3, 2, 5, -3]);
  // (3 × 2 + 5 × −3)/(3 + 5) = −1,125 m/s.
  assert.equal(exercise.answer, -1.13);
  assert.match(exercise.solution.at(-1), /-1,13 m\/s/u);
});

test('le flux sans normale orientée est demandé en valeur absolue', () => {
  const exercise = generate('p-induction', 2, () => 0);
  assert.match(exercise.question, /valeur absolue du flux/u);
  assert.ok(exercise.answer > 0);
});

test('les entrées invalides échouent explicitement', () => {
  for (const difficulty of [0, 4, -1, 1.5, '2', null]) {
    assert.throws(() => generate('p-mesures', difficulty), RangeError);
  }
  for (const id of ['inconnu', '__proto__', 'constructor', 'toString']) {
    assert.throws(() => generate(id, 1), RangeError);
  }
  for (const value of [-0.1, 1, Infinity, NaN]) {
    assert.throws(() => generate('p-mesures', 1, () => value), RangeError);
  }
  assert.throws(() => generate('p-mesures', 1, {}), TypeError);
});
