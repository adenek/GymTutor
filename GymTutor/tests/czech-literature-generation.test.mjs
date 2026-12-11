import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, chapterIds } from '../czech-literature-exercises.mjs';

const subject = JSON.parse(readFileSync(new URL('../curriculum/czech-literature.json', import.meta.url), 'utf8'));
function seeded(seed) {
  return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; };
}

test('littérature : douze chapitres réels, trois niveaux et sources institutionnelles', () => {
  assert.equal(subject.subject, 'czech-literature');
  assert.equal(subject.label, 'Littérature tchèque');
  assert.equal(chapterIds.length, 12);
  assert.deepEqual(new Set(chapterIds), new Set(subject.chapters.map(chapter => chapter.id)));
  assert.deepEqual(new Set(subject.chapters.map(chapter => chapter.cycle)), new Set(['lower', 'upper']));
  assert.ok(subject.sources.some(source => new URL(source.url).hostname === 'khe.ucl.cas.cz'));
  assert.ok(subject.sources.some(source => new URL(source.url).hostname === 'prohlednout.rvp.cz'));
  for (const chapter of subject.chapters) {
    assert.equal(chapter.exercises.length, 3);
    assert.deepEqual(chapter.exercises.map(exercise => exercise.difficulty), [1, 2, 3]);
    assert.ok(chapter.intro && chapter.takeaway && chapter.lesson.length >= 3, chapter.id);
    assert.deepEqual(chapter.formulas, [], 'La littérature ne doit pas recevoir de formules artificielles.');
    assert.ok(chapter.lesson.some(part => part.example?.steps.length >= 3), chapter.id);
    assert.ok(chapter.vocabulary.every(word => word.fr && word.cs));
  }
});

for (const id of chapterIds) for (const difficulty of [1, 2, 3]) {
  test(`${id}, niveau ${difficulty} : alternatives utiles, choix cohérents et hasard reproductible`, () => {
    const questions = new Set();
    for (let seed = 1; seed <= 30; seed++) {
      const result = generate(id, difficulty, seeded(seed * 87631));
      assert.equal(result.kind, 'choice');
      assert.equal(result.difficulty, difficulty);
      assert.ok(result.question.length > 20);
      assert.equal(result.choices.length, 3);
      assert.equal(new Set(result.choices).size, 3);
      assert.ok(result.choices.includes(result.answer));
      assert.ok(result.hints.length >= 2 && result.hints.every(hint => typeof hint === 'string' && hint.length));
      assert.ok(result.solution.length && result.solution.every(step => typeof step === 'string' && step.length));
      assert.equal(Object.hasOwn(result, 'id'), false);
      assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(result)));
      questions.add(result.question);
    }
    assert.equal(questions.size, 2, 'La banque finie conserve les vrais doublons, sans rephrases cosmétiques.');
    assert.deepEqual(generate(id, difficulty, seeded(77)), generate(id, difficulty, seeded(77)));
  });
}

test('repères vérifiés : auteurs, œuvres et distinction langue / lieu', () => {
  const first = id => generate(id, 1, () => 0);
  const second = id => generate(id, 1, () => .999);
  assert.equal(first('l-humanisme-baroque').answer, 'Jan Amos Komenský');
  assert.equal(first('l-romantisme').answer, 'Karel Hynek Mácha');
  assert.match(first('l-romantisme').question, /Máj.*1836/);
  assert.equal(second('l-romantisme').answer, 'Kytice');
  assert.equal(first('l-realisme').answer, 'Božena Němcová');
  assert.match(first('l-realisme').question, /Babička.*1855/);
  assert.equal(second('l-realisme').answer, 'Jan Neruda');
  assert.equal(first('l-moyen-age').answer, 'En latin');
  assert.match(first('l-modernites').answer, /pragois de langue allemande/);
  assert.equal(first('l-entre-deux-guerres').answer, 'Karel Čapek');
  assert.equal(second('l-entre-deux-guerres').answer, 'Karel Čapek');
  assert.equal(first('l-memoire').answer, 'Bohumil Hrabal');
});

test('lecture : les corrigés portent sur les indices et limitent les inférences', () => {
  const hands = generate('l-lire', 2, () => 0);
  assert.match(hands.question, /Ruce se mu třásly/);
  assert.equal(hands.answer, 'Ses mains tremblent');
  assert.match(hands.solution.join(' '), /sans préciser.*émotion exacte/);
  assert.equal(generate('l-poesie', 2, () => 0).answer, 'La personnification (personifikace)');
  assert.equal(generate('l-poesie', 2, () => .999).answer, 'Jako');
  assert.match(generate('l-lire', 3, () => .999).answer, /indices précis/);
  assert.match(generate('l-realisme', 2, () => 0).answer, /jugement collectif sans rencontre/);
  assert.match(generate('l-memoire', 3, () => 0).answer, /sans suffire à tout invalider/);
  assert.match(generate('l-samizdat', 3, () => .999).answer, /indices propres à l’œuvre/);
});

test('les voix contemporaines ne sont pas assimilées au samizdat', () => {
  const contemporary = subject.chapters.find(chapter => chapter.id === 'l-samizdat');
  assert.match(contemporary.intro, /ne sont pas la même catégorie/);
  assert.match(contemporary.lesson.at(-1).body, /Radka Denemarková.*Kateřina Tučková/);
  assert.match(contemporary.lesson.at(-1).body, /ne se résume pas au samizdat/);
});

test('entrée invalide : chapitre, niveau et hasard refusés explicitement', () => {
  for (const id of ['', '__proto__', 'm-nombres', null]) assert.throws(() => generate(id, 1), RangeError);
  for (const level of [0, 4, 1.5, '1', null]) assert.throws(() => generate('l-lire', level), RangeError);
  assert.throws(() => generate('l-lire', 1, null), TypeError);
  for (const random of [-.1, 1, NaN, Infinity]) assert.throws(() => generate('l-lire', 1, () => random), RangeError);
});
