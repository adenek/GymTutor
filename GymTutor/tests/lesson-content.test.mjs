import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const subjects = ['math', 'physics', 'chemistry', 'biology', 'czech-literature']
  .map(subject => JSON.parse(readFileSync(new URL(`../curriculum/${subject}.json`, import.meta.url), 'utf8')));
const chapters = new Map(subjects.flatMap(subject => subject.chapters.map(chapter => [chapter.id, chapter])));
const chapter = id => chapters.get(id);
const formula = (id, label) => chapter(id).formulas.find(item => item.label === label);
const decimal = value => Number(value.replace(',', '.'));

test('Comprendre : chaque bloc de formule renvoie à des références définies, nommées et conditionnées', () => {
  assert.equal(chapters.size, 82);
  let linked = 0;
  for (const current of chapters.values()) {
    const labels = new Set(current.formulas.map(item => item.label));
    assert.equal(labels.size, current.formulas.length, current.id);
    for (const item of current.formulas) {
      assert.ok(item.expression.trim() && item.conditions.trim(), `${current.id}/${item.label}`);
      assert.ok(item.symbols.length && item.symbols.every(symbol => symbol.symbol && symbol.meaning), `${current.id}/${item.label}`);
    }
    for (const part of current.lesson) {
      if (part.formula) {
        linked++;
        assert.ok(part.formula_refs?.length, `${current.id}/${part.title} : référence manquante`);
      }
      for (const label of part.formula_refs || []) assert.ok(labels.has(label), `${current.id}/${part.title}/${label}`);
    }
  }
  assert.ok(linked >= 140);
});

test('Comprendre : les relations auparavant absentes restent accessibles dans le formulaire', () => {
  const required = {
    'm-puissances': ['Notation scientifique'], 'm-expressions': ['Simplifier un facteur commun'],
    'm-solides': ['Base circulaire', 'Convertir un volume'],
    'm-fonctions': ['Domaine et valeurs du carré', 'Sens de variation affine'],
    'm-exp-log': ['Fonction exponentielle'], 'm-quadratique': ['Signe du trinôme'],
    'm-trigonometrie': ['Relier tangente, sinus et cosinus', 'Périodes usuelles', 'Point du cercle unité'],
    'm-vecteurs': ['Équation cartésienne d’une droite'], 'm-combinatoire': ['Principe multiplicatif'],
    'm-statistiques': ['Étendue'], 'p-mouvement': ['Vitesse orientée sur un axe'],
    'p-fluides': ['Pression totale à une profondeur'], 'p-gravitation': ['Résultante pour un cercle uniforme'],
    'p-conservation': ['Définir l’énergie mécanique', 'Bilan de l’énergie mécanique'],
    'p-ondes': ['Longueur d’onde fondamentale d’une corde'],
    'p-thermodynamique': ['Quantité fixe et transformation isotherme'],
    'p-microscopique': ['Photon : énergie et longueur d’onde'],
    'c-atome': ['Charge et nombre d’électrons', 'Moyenne isotopique'],
    'c-reactions': ['Équation équilibrée de référence', 'Réactif limitant et produit formé'],
    'c-solutions': ['Fraction et pourcentage massiques', 'Concentration massique'],
    'c-acides-bases': ['Comparer deux pH', 'Équivalence pour la neutralisation 1:1'],
    'c-redox': ['Demi-équation d’oxydation du fer', 'Quantité d’électrons échangés'],
    'b-cellules': ['Lire une barre d’échelle'], 'b-division': ['Réduire puis réunir les lots'],
    'b-genetique': ['Combiner deux gamètes indépendants'],
  };
  for (const [id, labels] of Object.entries(required)) for (const label of labels) assert.ok(formula(id, label), `${id}/${label}`);
  assert.match(formula('c-atome', 'Charge et nombre d’électrons').conditions, /pas une charge exprimée en coulombs/);
  assert.match(formula('c-acides-bases', 'Équivalence pour la neutralisation 1:1').conditions, /Uniquement/);
  assert.match(formula('b-genetique', 'Combiner deux gamètes indépendants').conditions, /pas une répartition garantie/);
  assert.ok(chapter('m-solides').formulas.length > 5, 'Le formulaire ne doit pas perdre une relation pour respecter un plafond arbitraire.');
});

test('Comprendre : un exemple complet et identique au cours est disponible dans chaque chapitre', () => {
  for (const current of chapters.values()) {
    const example = current.worked_example;
    assert.ok(example.question?.trim() && example.answer?.trim(), current.id);
    assert.ok(example.steps.length >= 3 && example.steps.every(step => typeof step === 'string' && step.trim()), current.id);
    assert.ok(current.lesson.some(part => JSON.stringify(part.example) === JSON.stringify(example)), current.id);
  }
  for (const current of subjects.find(subject => subject.subject === 'czech-literature').chapters) {
    assert.equal(current.formulas.length, 0, `${current.id} : pas de formule artificielle pour interpréter un texte`);
  }
});

test('exemples résolus : vérifications numériques indépendantes en maths, physique, chimie et biologie', () => {
  const triangle = chapter('m-trigonometrie').worked_example;
  const sides = [...triangle.question.matchAll(/\d+/g)].map(match => Number(match[0]));
  const third = Math.sqrt(sides[0] ** 2 + sides[1] ** 2 - 2 * sides[0] * sides[1] * Math.cos(sides[2] * Math.PI / 180));
  assert.ok(Math.abs(third - Number(triangle.answer.match(/\d+/)[0])) < 1e-10);
  const thermal = chapter('p-thermodynamique').worked_example;
  const inputs = [...thermal.question.matchAll(/(\d+) J/g)].map(match => Number(match[1]));
  assert.equal(inputs[0] - inputs[1], Number(thermal.answer.match(/[+−-]?\d+/)[0]));
  const dilution = chapter('c-solutions').worked_example;
  const concentration = decimal(dilution.question.match(/(\d+,\d+) mol\/L/)[1]);
  const volumes = [...dilution.question.matchAll(/(\d+) mL/g)].map(match => Number(match[1]));
  assert.equal(concentration * volumes[0] / volumes[1], decimal(dilution.answer.match(/(\d+,\d+) mol\/L/)[1]));
  const division = chapter('b-division').worked_example;
  const diploid = Number(division.question.match(/2n = (\d+)/)[1]);
  assert.equal(diploid / 2, Number(division.answer.match(/\d+/)[0]));
  const genetics = chapter('b-genetique').worked_example;
  const probability = 0.5 * 0.5;
  assert.ok(genetics.answer.includes(`${probability * 100} %`));
});

function atomCounts(side) {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  const normalized = side.replace(/[₀-₉]/g, digit => String(digits.indexOf(digit)));
  const counts = {};
  for (const term of normalized.split('+').map(term => term.trim())) {
    if (!/^\d*\s*(?:[A-Z][a-z]?\d*)+$/.test(term)) continue; // L’énergie n’est pas un atome.
    const [, coefficient = '1', species] = term.match(/^(\d+)?\s*((?:[A-Z][a-z]?\d*)+)$/);
    for (const [, element, amount = '1'] of species.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
      counts[element] = (counts[element] || 0) + Number(coefficient) * Number(amount || 1);
    }
  }
  return counts;
}

test('biologie : les deux bilans globaux du glucose conservent C, H et O sans imposer un rendement en ATP', () => {
  for (const item of chapter('b-metabolisme').formulas) {
    const [left, right] = item.expression.split('→');
    assert.deepEqual(atomCounts(left), atomCounts(right), item.label);
    assert.match(item.conditions, /simplifié|global/);
  }
  assert.match(formula('b-metabolisme', 'Bilan simplifié de respiration aérobie').conditions, /aucun nombre fixe d’ATP/);
});
