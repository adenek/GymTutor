import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const katex = require('../static/vendor/katex/katex.min.js');
const curriculum = JSON.parse(readFileSync(new URL('../curriculum/math.json', import.meta.url), 'utf8'));
const chapter = id => curriculum.chapters.find(item => item.id === id);
const formula = (id, label) => chapter(id).formulas.find(item => item.label === label);
const render = tex => katex.renderToString(tex, {
  displayMode: true, output: 'mathml', throwOnError: true, strict: 'error', trust: false,
  maxExpand: 500, maxSize: 20,
});

test('notation : les 102 références et 78 blocs de cours mathématiques sont composés sans erreur', () => {
  const references = curriculum.chapters.flatMap(item => item.formulas);
  const parts = curriculum.chapters.flatMap(item => item.lesson).filter(item => item.formula);
  assert.equal(references.length, 102);
  assert.equal(parts.length, 78);
  for (const item of references) {
    assert.ok(item.tex?.trim() && item.expression && item.conditions, item.label);
    assert.match(render(item.tex), /<math\b/, item.label);
  }
  for (const item of parts) {
    assert.ok(item.formula_tex?.trim() && item.formula_refs.length, item.title);
    assert.match(render(item.formula_tex), /<math\b/, item.title);
  }
});

test('fractions et racines : la mise en page conserve les dénominateurs et les racines groupées', () => {
  const addition = render(formula('m-nombres', 'Additionner des fractions').tex);
  assert.equal((addition.match(/<mfrac>/g) || []).length, 3);
  const roots = render(formula('m-quadratique', 'Racines réelles').tex);
  assert.match(roots, /<mfrac>/);
  assert.match(roots, /<msqrt>/);
  assert.match(roots, /<mn>2<\/mn><mi>a<\/mi>/);
  const rational = render(formula('m-puissances', 'Exposant rationnel').tex);
  assert.match(rational, /<mroot>/);
  assert.match(rational, /<mfrac>/);
  assert.match(render(formula('m-vecteurs', 'Distance à une droite').tex), /<mfrac>[\s\S]*<msqrt>/);
});

test('indices, puissances et vecteurs : les notations typographiques distinguent les objets', () => {
  const slope = render(formula('m-fonctions', 'Pente d’une droite').tex);
  assert.ok((slope.match(/<msub>/g) || []).length >= 4);
  const vector = render(formula('m-vecteurs', 'Coordonnées et norme').tex);
  assert.match(vector, /<mover/);
  assert.match(vector, /<msqrt>/);
  assert.match(vector, /<msubsup>/);
  const variance = render(formula('m-statistiques', 'Variance et écart-type descriptifs').tex);
  assert.match(variance, /<munderover>/);
  assert.match(variance, /<mfrac>/);
  assert.match(variance, /<msub>/);
  assert.match(variance, /<msqrt>/);
});

test('relations multiples : les formules longues ont des lignes distinctes et les cas restent explicites', () => {
  for (const [id, label] of [
    ['m-trigonometrie', 'Rapports dans un triangle rectangle'],
    ['m-solides', 'Surfaces totales'],
    ['m-suites', 'Sommes de termes'],
    ['m-fonctions', 'Sens de variation affine'],
  ]) {
    const result = render(formula(id, label).tex);
    assert.match(result, /<mtable/);
    assert.ok((result.match(/<mtr>/g) || []).length >= 2, `${id}/${label}`);
  }
  const absolute = render(formula('m-fonctions-rationnelles', 'Valeur absolue').tex);
  assert.match(absolute, /<mtable/);
  assert.match(absolute, /≥/);
  assert.match(absolute, /&lt;/);
});

test('probabilités et combinatoire : condition et facteur de comptage restent lisibles', () => {
  const conditional = formula('m-probabilites', 'Probabilité conditionnelle');
  assert.ok(conditional.tex.includes('P(B\\mid A)'));
  assert.match(render(conditional.tex), /<mfrac>/);
  const combination = render(formula('m-combinatoire', 'Combinaisons sans répétition').tex);
  assert.match(combination, /linethickness="0px"/);
  assert.match(combination, /<mi>k<\/mi><mo/);
  assert.ok(formula('m-quadratique', 'Racines réelles').reading.includes('le tout divisé par deux a'));
  assert.equal(chapter('m-nombres').formulas[1].expression, 'a/c + b/c = (a + b)/c');
});
