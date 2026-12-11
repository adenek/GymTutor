import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, supportedBiologyChapters } from '../biology-exercises.mjs';

const curriculum = JSON.parse(readFileSync(new URL('../curriculum/biology.json', import.meta.url), 'utf8'));
const variant = (id, level, index) => generate(id, level, () => (index + 0.1) / 3);

test('biologie : programme cohérent, douze chapitres et trois questions initiales par chapitre', () => {
  assert.equal(curriculum.subject, 'biology');
  assert.equal(curriculum.label, 'Biologie');
  assert.equal(curriculum.chapters.length, 12);
  assert.deepEqual([...supportedBiologyChapters].sort(), curriculum.chapters.map(chapter => chapter.id).sort());
  const graph = new Map(curriculum.chapters.map(chapter => [chapter.id, chapter.prerequisites]));
  const visit = (id, ancestors = new Set()) => {
    assert.ok(graph.has(id), `Prérequis absent : ${id}`);
    assert.ok(!ancestors.has(id), `Cycle de prérequis : ${id}`);
    for (const next of graph.get(id)) visit(next, new Set([...ancestors, id]));
  };
  for (const chapter of curriculum.chapters) {
    visit(chapter.id);
    assert.equal(chapter.exercises.length, 3);
    assert.deepEqual(chapter.exercises.map(item => item.difficulty), [1, 2, 3]);
    assert.ok(chapter.intro && chapter.takeaway && chapter.czech);
    assert.ok(chapter.lesson.length >= 3);
    assert.ok(chapter.lesson.some(part => part.example?.steps.length >= 3 && part.example.answer));
    assert.ok(chapter.vocabulary.length >= 3);
    assert.ok(chapter.vocabulary.every(item => item.fr && item.cs));
    assert.ok(Array.isArray(chapter.formulas));
  }
  assert.deepEqual(new Set(curriculum.chapters.map(chapter => chapter.cycle)), new Set(['lower', 'upper']));
});

test('biologie : 108 questions réellement distinctes, choix uniques et explications locales déterministes', () => {
  const allQuestions = new Set();
  for (const id of supportedBiologyChapters) {
    for (const level of [1, 2, 3]) {
      const questions = new Set();
      for (let index = 0; index < 3; index++) {
        const exercise = variant(id, level, index);
        assert.equal(exercise.kind, 'choice');
        assert.equal(exercise.difficulty, level);
        assert.equal(new Set(exercise.choices).size, exercise.choices.length);
        assert.equal(exercise.choices.filter(item => item === exercise.answer).length, 1);
        assert.ok(exercise.hints.length >= 1 && exercise.hints.every(item => item.trim()));
        assert.ok(exercise.solution.length >= 1 && exercise.solution.every(item => item.trim()));
        assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(exercise)));
        assert.deepEqual(exercise, variant(id, level, index));
        questions.add(exercise.question); allQuestions.add(exercise.question);
      }
      assert.equal(questions.size, 3, `${id}/${level} doit proposer trois situations différentes`);
    }
  }
  assert.equal(allQuestions.size, 108);
});

test('biologie : pièges classiques de structure, respiration, hérédité et évolution corrigés explicitement', () => {
  // These facts protect common misconceptions, independent of option ordering.
  assert.match(variant('b-cellules', 1, 2).answer, /ADN.*cytoplasme/);
  assert.match(variant('b-cellules', 2, 2).answer, /toutes les cellules végétales ne sont pas photosynthétiques/);
  assert.match(variant('b-plantes', 2, 0).answer, /continuer à respirer/);
  assert.match(variant('b-plantes', 3, 1).answer, /photosynthèse peut dépasser la respiration sans la supprimer/);
  assert.match(variant('b-animaux', 1, 2).answer, /mammifères/);
  assert.match(variant('b-microorganismes', 2, 0).answer, /ne possède pas cette cible bactérienne/);
  assert.match(variant('b-microorganismes', 3, 0).answer, /sélectionner des variants résistants/);
  assert.match(variant('b-ecologie', 2, 1).answer, /recyclage des éléments/);
  assert.match(variant('b-evolution', 2, 0).answer, /dérive génétique/);
  assert.match(variant('b-evolution', 3, 2).answer, /plus proches parentes/);
  assert.match(variant('b-reproduction', 3, 1).answer, /variations héréditaires/);
});

test('biologie : chromosomes et croisement mendélien respectent leurs modèles et limites', () => {
  assert.match(variant('b-division', 2, 0).answer, /Non.*deux chromatides/);
  assert.match(variant('b-division', 2, 1).answer, /chromosomes homologues/);
  const division = curriculum.chapters.find(chapter => chapter.id === 'b-division').worked_example;
  const diploid = Number(division.question.match(/2n = (\d+)/)[1]);
  assert.equal(Number(division.answer.match(/^\d+/)[0]), diploid / 2);
  const gametes = ['A', 'a'];
  const outcomes = gametes.flatMap(first => gametes.map(second => first + second));
  const probability = outcomes.filter(item => item === 'aa').length / outcomes.length;
  assert.equal(probability, 0.25);
  const heredity = curriculum.chapters.find(chapter => chapter.id === 'b-genetique').worked_example;
  assert.match(heredity.answer, /1\/4.*25 %/);
  assert.match(heredity.steps.join(' '), /ne garantit pas/);
  assert.match(variant('b-genetique', 3, 0).answer, /même probabilité de 1\/4/);
  assert.match(variant('b-genetique', 3, 1).answer, /somatique.*pas automatiquement/);
  assert.match(variant('b-genetique', 3, 2).answer, /liaison génétique/);
});

test('biologie : contrôles des expériences et boucles de régulation sans diagnostic abusif', () => {
  assert.match(variant('b-microorganismes', 3, 1).answer, /isoler l’effet de la température/);
  assert.match(variant('b-corps', 3, 1).answer, /variation associée à l’effort/);
  assert.match(variant('b-metabolisme', 3, 0).answer, /température.*enzyme.*substrat.*durée/);
  assert.match(variant('b-regulation', 2, 0).answer, /rétrocontrôle négatif/);
  assert.match(variant('b-regulation', 3, 2).answer, /réception du message.*perturbée/);
});

test('biologie : entrées invalides refusées et banque non modifiée par le consommateur', () => {
  assert.throws(() => generate('b-absent', 1), RangeError);
  for (const level of [0, 4, '1', NaN]) assert.throws(() => generate('b-cellules', level), RangeError);
  assert.throws(() => generate('b-cellules', 1, null), TypeError);
  for (const value of [-0.1, 1, Infinity, NaN]) assert.throws(() => generate('b-cellules', 1, () => value), RangeError);
  const changed = variant('b-cellules', 1, 0); changed.choices.length = 0; changed.hints.push('Ne doit pas être conservé.');
  assert.equal(variant('b-cellules', 1, 0).choices.length, 3);
  assert.equal(variant('b-cellules', 1, 0).hints.length, 2);
});
