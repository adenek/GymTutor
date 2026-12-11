import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import '../static/section-diagrams.js';
import '../static/section-diagrams-humanities.js';
import '../static/section-diagrams-science.js';
import '../static/section-diagrams-physics-foundations.js';
import '../static/section-diagrams-physics-advanced.js';
import '../static/section-diagrams-chemistry.js';

const directory = new URL('../curriculum/', import.meta.url);
const chapters = readdirSync(directory).filter(name => name.endsWith('.json'))
  .flatMap(name => JSON.parse(readFileSync(new URL(name, directory), 'utf8')).chapters);
const byId = new Map(chapters.map(chapter => [chapter.id, chapter]));
const diagrams = globalThis.GymSectionDiagrams;

function sectionViews(id, index) {
  const chapter = byId.get(id);
  return diagrams.render(id, chapter.lesson[index].title);
}

test('schémas intégrés : les 82 modèles sont rattachés à une section réelle du cours', () => {
  assert.equal(chapters.length, 82);
  for (const chapter of chapters) {
    const section = diagrams.modelSectionFor(chapter);
    assert.ok(chapter.lesson.some(part => part.title === section), `${chapter.id} : ${section}`);
    if (chapter.visual) assert.equal(section, chapter.visual.section, chapter.id);
  }
});

test('schémas intégrés : les ajouts ne deviennent pas orphelins après une modification du programme', () => {
  for (const id of diagrams.chapterIds) assert.ok(byId.has(id), id);
  let count = 0;
  for (const chapter of chapters) {
    const all = diagrams.definitionsFor(chapter);
    const gathered = [];
    for (const part of chapter.lesson) {
      const definitions = diagrams.definitionsFor(chapter, part);
      const titles = definitions.map(definition => definition.title);
      assert.equal(new Set(titles).size, titles.length, `${chapter.id}/${part.title} : doublon`);
      gathered.push(...definitions);
    }
    assert.equal(gathered.length, all.length, `${chapter.id} : schéma sans section`);
    for (const definition of all) {
      count++;
      assert.ok(chapter.lesson.some(part => part.title === definition.section), `${chapter.id}/${definition.section}`);
    }
  }
  assert.ok(count >= 16, 'Les difficultés visuelles identifiées doivent posséder leur schéma.');
});

test('physique et chimie : chaque étape théorique possède un schéma auprès de son explication', () => {
  const science = chapters.filter(chapter => /^(p|c)-/.test(chapter.id));
  assert.equal(science.length, 33);
  for (const chapter of science) {
    for (const part of chapter.lesson.filter(part => !part.example)) {
      const additions = diagrams.definitionsFor(chapter, part);
      const hasModel = diagrams.modelSectionFor(chapter) === part.title;
      assert.ok(hasModel || additions.length, `${chapter.id}/${part.title} : étape sans schéma`);
      assert.ok(additions.length <= 1, `${chapter.id}/${part.title} : illustrations redondantes`);
    }
  }
});

test('les modules de schémas sont chargés par la page après leur registre', () => {
  const html = readFileSync(new URL('../static/index.html', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)].map(match => match[1]);
  const registry = scripts.indexOf('/static/section-diagrams.js');
  for (const name of ['science', 'humanities', 'physics-foundations', 'physics-advanced', 'chemistry']) {
    const position = scripts.indexOf(`/static/section-diagrams-${name}.js`);
    assert.ok(position > registry, name);
    assert.ok(position < scripts.indexOf('/static/app.js'), name);
  }
});

test('schémas intégrés : chaque dessin possède une alternative textuelle et reste entièrement local', () => {
  for (const chapter of chapters) for (const part of chapter.lesson) {
    const views = diagrams.render(chapter.id, part.title);
    assert.equal(views.length, diagrams.definitionsFor(chapter, part).length, `${chapter.id}/${part.title}`);
    for (const view of views) {
      assert.ok(view.title.trim() && view.caption.trim() && view.description.trim(), chapter.id);
      assert.match(view.svg, /<svg\b/);
      assert.match(view.svg, /<title\b/);
      assert.match(view.svg, /<desc\b/);
      assert.match(view.svg, /<(?:rect|circle|path|line)\b/);
      assert.match(view.svg, /<text\b/);
      assert.doesNotMatch(view.svg, /\b(?:NaN|Infinity|undefined)\b|<script\b|<foreignObject\b|<(?:image|use)\b/i);
      const bounds = view.svg.match(/viewBox="([^"]+)"/);
      assert.ok(bounds, chapter.id);
      const [x, y, width, height] = bounds[1].split(/\s+/).map(Number);
      assert.ok([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0, chapter.id);
    }
  }
  assert.deepEqual(diagrams.render('missing-chapter', 'missing-section'), []);
});

test('solutions : la composition précède la dilution et conserve la masse totale', () => {
  const chapter = byId.get('c-solutions');
  const views = sectionViews('c-solutions', 0);
  assert.ok(views.length);
  const content = views.map(view => `${view.title} ${view.caption} ${view.svg}`).join(' ');
  assert.match(content, /soluté/i);
  assert.match(content, /solvant/i);
  assert.match(content, /solution/i);
  for (const mass of [10, 100, 10 + 100]) assert.match(content, new RegExp(`\\b${mass}\\s*g\\b`));
  assert.equal(diagrams.modelSectionFor(chapter), chapter.lesson[2].title);
});

test('réaction : les atomes dessinés sont conservés séparément de part et d’autre de la flèche', () => {
  const [view] = sectionViews('c-reactions', 1);
  const counts = { before: { H: 0, O: 0 }, after: { H: 0, O: 0 } };
  for (const [, attributes, element] of view.svg.matchAll(/<text\b([^>]*)>(H|O)<\/text>/g)) {
    const x = Number(attributes.match(/\bx="([^"]+)"/)[1]);
    counts[x < 320 ? 'before' : 'after'][element]++;
  }
  assert.deepEqual(counts.before, { H: 4, O: 2 });
  assert.deepEqual(counts.after, counts.before);
});

test('microscopie : la cellule et la barre d’échelle représentent bien le rapport de longueurs annoncé', () => {
  const [view] = sectionViews('b-cellules', 0);
  const cell = [...view.svg.matchAll(/<rect\b([^>]*)>/g)].map(([, attributes]) => attributes)
    .find(attributes => /\brx="50"/.test(attributes));
  const cellWidth = Number(cell.match(/\bwidth="([^"]+)"/)[1]);
  const scale = [...view.svg.matchAll(/<line\b([^>]*)>/g)].map(([, attributes]) => attributes)
    .find(attributes => /\bstroke-width="6"/.test(attributes));
  const scaleWidth = Math.abs(Number(scale.match(/\bx2="([^"]+)"/)[1]) - Number(scale.match(/\bx1="([^"]+)"/)[1]));
  assert.equal(cellWidth / scaleWidth * 5, 25);
  assert.match(view.svg, /5 µm/);
  assert.match(view.caption, /25 µm/);
});

test('réfraction : les rayons dessinés respectent les indices et les angles à la normale annoncés', () => {
  const [view] = sectionViews('p-optique', 1);
  const lines = [...view.svg.matchAll(/<line\b([^>]*)>/g)].map(([, attributes]) =>
    Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]+)"/g)].map(([, key, value]) => [key, value])));
  const incident = lines.find(line => line.x2 === '320' && line.y2 === '174' && line['stroke-width'] === '4');
  const refracted = lines.find(line => line.x1 === '320' && line.y1 === '174' && line['stroke-width'] === '4');
  const angleToNormal = line => Math.atan2(Math.abs(Number(line.x2) - Number(line.x1)), Math.abs(Number(line.y2) - Number(line.y1)));
  const i = angleToNormal(incident), r = angleToNormal(refracted);
  assert.ok(Math.abs(i * 180 / Math.PI - 45) < 0.1);
  assert.ok(Math.abs(r * 180 / Math.PI - 32) < 0.1);
  assert.ok(r < i);
  assert.ok(Math.abs(Math.sin(i) - 1.33 * Math.sin(r)) < 0.003);
});

test('demi-vies : les hauteurs des quatre barres représentent des quantités successivement divisées par deux', () => {
  const [view] = sectionViews('p-microscopique', 2);
  const heights = [...view.svg.matchAll(/<rect\b([^>]*)>/g)].map(([, attributes]) =>
    Number(attributes.match(/\bheight="([^"]+)"/)[1]));
  assert.equal(heights.length, 4);
  for (let index = 1; index < heights.length; index++) assert.equal(heights[index], heights[index - 1] / 2);
  assert.match(view.caption, /moyennes/);
  assert.match(view.caption, /pas d’un calendrier individuel/);
});
