import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const katex = require('../static/vendor/katex/katex.min.js');
const subjects = ['physics', 'chemistry', 'biology'].map(subject =>
  JSON.parse(readFileSync(new URL(`../curriculum/${subject}.json`, import.meta.url), 'utf8')));
const chapters = new Map(subjects.flatMap(subject => subject.chapters.map(chapter => [chapter.id, chapter])));
const reference = (id, label) => {
  const result = chapters.get(id).formulas.find(formula => formula.label === label);
  assert.ok(result, `${id}/${label}`); return result;
};
const mathml = tex => katex.renderToString(tex, {
  output: 'mathml', displayMode: true, throwOnError: true, strict: 'error', trust: false,
  maxExpand: 1000, maxSize: 20,
});

test('notation scientifique : les 112 références et les 62 blocs du cours sont composés sans erreur', () => {
  const counts = {};
  let blocks = 0;
  for (const subject of subjects) {
    let formulas = 0;
    for (const chapter of subject.chapters) {
      for (const formula of chapter.formulas) {
        assert.ok(formula.expression && formula.conditions && formula.tex, `${chapter.id}/${formula.label}`);
        assert.ok(mathml(formula.tex).includes('<math'), `${chapter.id}/${formula.label}`);
        formulas++;
      }
      for (const part of chapter.lesson.filter(part => part.formula)) {
        assert.ok(part.formula_tex, `${chapter.id}/${part.title}`);
        assert.ok(mathml(part.formula_tex).includes('<math'), `${chapter.id}/${part.title}`);
        blocks++;
      }
    }
    counts[subject.subject] = formulas;
  }
  assert.deepEqual(counts, { physics: 87, chemistry: 20, biology: 5 });
  assert.equal(blocks, 62);
});

test('fractions : le numérateur et le dénominateur ont une vraie barre de fraction', () => {
  const density = mathml(reference('p-mesures', 'Masse volumique').tex);
  assert.match(density, /<mfrac>.*?<mi>m<\/mi>.*?<mi>V<\/mi>/s);
  const molarity = mathml(reference('c-solutions', 'Concentration molaire').tex);
  assert.match(molarity, /<mfrac>.*?<mi>n<\/mi>.*?<mi>V<\/mi>/s);
  const microscope = mathml(reference('b-cellules', 'Lire une barre d’échelle').tex);
  assert.match(microscope, /<mfrac>/);
  assert.match(microscope, /image/);
  assert.match(microscope, /barre/);
});

test('oscillateurs et décroissance : racines, fractions et exposants restent groupés', () => {
  const pendulum = mathml(reference('p-ondes', 'Période d’un pendule simple').tex);
  assert.match(pendulum, /<msqrt>.*?<mfrac>.*?<mi>L<\/mi>.*?<mi>g<\/mi>.*?<\/mfrac>.*?<\/msqrt>/s);
  const radioactive = mathml(reference('p-microscopique', 'Désintégration radioactive').tex);
  assert.match(radioactive, /<msup>.*?<mfrac>.*?<mn>1<\/mn>.*?<mn>2<\/mn>.*?<\/mfrac>.*?<mfrac>.*?<mi>t<\/mi>/s);
  assert.match(radioactive, /<msub>/);
});

test('chimie : les nombres d’atomes sont des indices et les charges sont des exposants', () => {
  const water = mathml(reference('c-reactions', 'Équation équilibrée de référence').tex);
  assert.match(water, /<msub>/);
  assert.match(water, /mathvariant="normal"/);
  assert.ok(!water.includes('<msup>'), 'L’équation neutre ne porte aucune charge ionique.');
  const iron = mathml(reference('c-redox', 'Demi-équation d’oxydation du fer').tex);
  assert.ok((iron.match(/<msup>/g) || []).length >= 3);
  assert.match(iron, /2\+/);
  assert.match(iron, /3\+/);
  assert.ok(!iron.includes('<msub>'), 'Les charges du fer ne deviennent pas des indices atomiques.');
  const neutralization = mathml(reference('c-acides-bases', 'Neutralisation ionique').tex);
  assert.match(neutralization, /<msub>/);
  assert.match(neutralization, /<msup>/);
});

test('bilans : les relations indépendantes ont des lignes séparées et des libellés droits', () => {
  const circuit = mathml(reference('p-courant', 'Résistances équivalentes').tex);
  assert.match(circuit, /<mtable/);
  assert.ok((circuit.match(/<mtr>/g) || []).length >= 2);
  assert.match(circuit, /série/);
  assert.match(circuit, /parallèle/);
  const mitosis = mathml(reference('b-division', 'Réduire puis réunir les lots').tex);
  assert.match(mitosis, /<mtable/);
  assert.match(mitosis, /Gamète/);
  assert.match(mitosis, /Fécondation/);
});

test('modèles : vecteurs, unités et probabilités conservent leur distinction scientifique', () => {
  const newton = reference('p-dynamique', 'Deuxième loi de Newton');
  assert.match(newton.tex, /\\vec F/);
  assert.match(newton.tex, /\\vec a/);
  assert.match(mathml(newton.tex), /<mover/);
  const ph = reference('c-acides-bases', 'pH dans le modèle dilué');
  assert.match(ph.tex, /\\mathrm\{mol\}/);
  assert.match(ph.tex, /\\mathrm L/);
  assert.match(ph.tex, /\\log_\{10\}/);
  const probability = reference('b-genetique', 'Combiner deux gamètes indépendants');
  assert.match(probability.tex, /parent 1/);
  assert.match(probability.tex, /parent 2/);
  assert.match(probability.conditions, /indépend/);
});
