import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../static/science-visuals.js';

const { chapterIds, supports, render, compute, create, describe } = globalThis.GymScienceVisuals;
const near = (actual, expected, tolerance = 1e-12) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`);

test('chaque cours de chimie et biologie dispose d’un vrai schéma légendé, local et déterministe', () => {
  const chapters = ['chemistry', 'biology'].flatMap(subject => JSON.parse(readFileSync(new URL(`../curriculum/${subject}.json`, import.meta.url), 'utf8')).chapters);
  assert.equal(chapters.length, 23);
  assert.deepEqual(new Set(chapterIds), new Set(chapters.map(chapter => chapter.id)));
  for (const chapter of chapters) {
    assert.equal(supports(chapter.id), true);
    const view = render(chapter.id);
    assert.ok(view.title.length > 10, chapter.id);
    assert.ok(view.caption.length > 60, chapter.id);
    assert.ok(view.description.includes(view.caption), chapter.id);
    assert.ok(view.readout.length, chapter.id);
    assert.ok(/<(?:path|line|rect|circle|ellipse)\b/.test(view.svg), chapter.id);
    assert.ok(/<text\b/.test(view.svg), chapter.id);
    assert.ok(!/NaN|Infinity|undefined|<script|<foreignObject|https?:\/\//.test(view.svg), chapter.id);
    assert.deepEqual(render(chapter.id), view, chapter.id);
  }
  assert.equal(supports('invented'), false);
  assert.equal(render('invented'), null);
  assert.equal(create({ id: 'invented' }), null);
  assert.equal(describe('never-created'), '');
});

test('isotopes et ions : noyau, nombre de masse et charge restent cohérents', () => {
  assert.deepEqual(compute('isotope', { Z: 11, neutrons: 12, charge: 1 }), { Z: 11, neutrons: 12, charge: 1, A: 23, electrons: 10 });
  const chloride = compute('isotope', { Z: 17, neutrons: 18, charge: -1 });
  assert.equal(chloride.A, 35); assert.equal(chloride.electrons, 18);
  const isotope = compute('isotope', { Z: 11, neutrons: 13, charge: 1 });
  assert.equal(isotope.Z, 11); assert.equal(isotope.electrons, 10); assert.equal(isotope.A, 24);
  assert.throws(() => compute('isotope', { Z: 1, charge: 2 }), RangeError);
  assert.throws(() => compute('isotope', { neutrons: -1 }), RangeError);
});

test('réaction : quantité maximale et restes conservent séparément les atomes H et O', () => {
  for (let hydrogen = 0; hydrogen <= 8; hydrogen += 0.5) for (let oxygen = 0; oxygen <= 8; oxygen += 0.5) {
    const m = compute('reaction', { hydrogen, oxygen });
    assert.ok(m.hydrogenLeft >= 0 && m.oxygenLeft >= 0);
    near(m.water * 2 + m.hydrogenLeft * 2, hydrogen * 2);
    near(m.water + m.oxygenLeft * 2, oxygen * 2);
    assert.ok(m.hydrogenLeft === 0 || m.oxygenLeft === 0);
  }
  assert.equal(compute('reaction', { hydrogen: 3, oxygen: 1 }).water, 2);
  assert.equal(compute('reaction', { hydrogen: 3, oxygen: 1 }).hydrogenLeft, 1);
  assert.equal(compute('reaction', { hydrogen: 0, oxygen: 0 }).water, 0);
});

test('mole : les grammes, les moles et les entités se relient par les constantes annoncées', () => {
  const m = compute('mole', { mass: 9, molarMass: 18 });
  near(m.amount, 0.5); near(m.entities, 3.01107038e23);
  near(compute('mole', { mass: 36, molarMass: 18 }).entities, 4 * m.entities);
  assert.throws(() => compute('mole', { molarMass: 0 }), RangeError);
});

test('dilution : volume final, unités et quantité de soluté sont conservés', () => {
  for (let factor = 2; factor <= 8; factor++) {
    const m = compute('dilution', { concentration: 0.4, initialVolume: 25, finalVolume: 25 * factor });
    near(m.amount, 0.01);
    near(m.finalConcentration * m.finalVolume / 1000, m.amount);
    near(m.concentration / m.finalConcentration, factor);
    assert.ok(m.finalConcentration < m.concentration);
    assert.ok(render('c-solutions', { factor }).description.includes('c₁V₁ = c₂V₂'));
  }
  assert.throws(() => compute('dilution', { initialVolume: 25, finalVolume: 10 }), RangeError);
  assert.throws(() => render('c-solutions', { factor: 0 }), RangeError);
});

test('dilution : les seize points de soluté restent dans le liquide à tous les facteurs', () => {
  for (let factor = 2; factor <= 8; factor++) {
    const svg = render('c-solutions', { factor }).svg;
    const liquids = [...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="#ddebfd"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]), width: Number(match[3]), height: Number(match[4]) }));
    const points = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]), r: Number(match[3]) }));
    assert.equal(liquids.length, 2);
    assert.equal(points.length, 16);
    for (const liquid of liquids) {
      const contained = points.filter(point => point.x - point.r >= liquid.x && point.x + point.r <= liquid.x + liquid.width);
      assert.equal(contained.length, 8, `Facteur ${factor} : même nombre de points dans chaque récipient`);
      for (const point of contained) {
        assert.ok(point.y - point.r >= liquid.y, `Facteur ${factor} : point au-dessus de la surface`);
        assert.ok(point.y + point.r <= liquid.y + liquid.height, `Facteur ${factor} : point sous le fond du liquide`);
      }
    }
  }
});

test('pH : une unité vaut un facteur dix, avec neutralité et produit ionique annoncés à 25 °C', () => {
  const neutral = compute('ph', { pH: 7 });
  assert.equal(neutral.classification, 'Neutre'); near(neutral.hydronium, 1e-7, 1e-20);
  for (let pH = 2; pH < 12; pH++) {
    const first = compute('ph', { pH }), second = compute('ph', { pH: pH + 1 });
    near(first.hydronium / second.hydronium, 10);
    near(first.hydronium * first.hydroxide, 1e-14, 1e-25);
  }
  assert.match(render('c-acides-bases').caption, /25 °C/);
  assert.throws(() => compute('ph', { pH: NaN }), RangeError);
});

test('division : la phase S double les chromatides, la méiose réduit les lots', () => {
  for (let diploid = 2; diploid <= 24; diploid += 2) {
    const m = compute('division', { diploid });
    assert.equal(m.beforeS.chromosomes, m.afterS.chromosomes);
    assert.equal(m.afterS.chromatids, 2 * m.beforeS.chromatids);
    assert.equal(m.mitosis.chromosomes, diploid);
    assert.equal(m.meiosis.chromosomes, diploid / 2);
    assert.equal(2 * m.mitosis.chromatids, m.afterS.chromatids);
    assert.equal(4 * m.meiosis.chromatids, m.afterS.chromatids);
  }
  assert.throws(() => compute('division', { diploid: 7 }), RangeError);
});

test('croisement : les neuf couples parentaux gardent des probabilités normalisées', () => {
  for (const first of ['AA', 'Aa', 'aa']) for (const second of ['AA', 'Aa', 'aa']) {
    const m = compute('punnett', { first, second });
    near(Object.values(m.probabilities).reduce((total, value) => total + value, 0), 1);
    assert.equal(m.cells.length, 4);
    assert.ok(m.cells.every(value => ['AA', 'Aa', 'aa'].includes(value)));
    assert.deepEqual(m.probabilities, compute('punnett', { first: second, second: first }).probabilities);
  }
  assert.equal(compute('punnett', { first: 'Aa', second: 'Aa' }).recessive, 0.25);
  assert.equal(compute('punnett', { first: 'AA', second: 'aa' }).probabilities.Aa, 1);
  assert.equal(compute('punnett', { first: 'aa', second: 'aa' }).recessive, 1);
  assert.throws(() => compute('punnett', { first: 'AB' }), RangeError);
});

test('les schémas annoncent leurs limites et ne représentent pas un résultat biologique comme garanti', () => {
  assert.match(render('b-genetique').caption, /indépendantes/);
  assert.match(render('b-evolution').caption, /direction obligatoire/);
  assert.match(render('b-animaux').caption, /ne prétend pas résoudre les relations exactes/);
  assert.match(render('b-microorganismes').caption, /sans échelle commune/);
  assert.match(render('c-biochimie').caption, /position de l’équilibre/);
  assert.match(render('c-biochimie').svg, /Coordonnée de réaction/);
  assert.match(render('c-liaisons').caption, /attraction des électrons/);
});

test('toutes les positions des contrôles produisent des schémas et valeurs finies', () => {
  for (const id of chapterIds) {
    const initial = render(id);
    for (const control of initial.controls) {
      const options = control.type === 'select' ? control.options : [control.min, control.value, control.max];
      for (const value of options) {
        const view = render(id, { [control.key]: value });
        assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(view)), `${id} ${control.key}=${value}`);
      }
    }
  }
  assert.throws(() => compute('invented'), RangeError);
});
