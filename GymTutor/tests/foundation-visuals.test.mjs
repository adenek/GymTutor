import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../static/foundation-visuals.js';
const api=globalThis.GymFoundationVisuals;
const load=subject=>JSON.parse(readFileSync(new URL(`../curriculum/${subject}.json`,import.meta.url),'utf8'));
const expected=['math','physics','czech-literature'].flatMap(subject=>load(subject).chapters.filter(c=>!c.visual).map(c=>c.id));

test('schémas : chaque chapitre de fondation et littérature manquant est couvert',()=>{
  assert.equal(expected.length,35);
  assert.deepEqual(new Set(api.chapterIds),new Set(expected));
  for(const id of expected){assert.equal(api.supports(id),true);assert.ok(api.describe(id).length>100,id);}
  assert.equal(api.supports('invented'),false);assert.equal(api.describe('invented'),'');
});

test('tous les schémas produisent un SVG légendé sans valeurs indéfinies',()=>{
  for(const id of expected){const visual=api.render(id);assert.ok(visual.title&&visual.caption&&visual.description,id);assert.match(visual.svg,/<svg[^>]+role="img"/);assert.match(visual.svg,/<title/);assert.match(visual.svg,/<desc/);assert.match(visual.svg,/<text/);assert.ok(!/NaN|undefined|Infinity/.test(visual.svg),id);assert.ok(visual.svg.length>1000,id);}
  assert.equal(api.render('invented'),null);
});

test('modèles : remises, triangles et rapports de volumes indépendamment vérifiés',()=>{
  assert.deepEqual(api.calculate('discount'),{saving:120,paid:680});
  const triangle=api.calculate('triangle');assert.equal(triangle.c,10);assert.equal(triangle.area,24);
  assert.deepEqual(api.calculate('volume'),{prism:120,pyramid:40});
  assert.deepEqual(api.calculate('distance3d'),{distance:7,squared:49});
  for(const side of [1,3,10]){const t=api.calculate('triangle',{a:side,b:side*2});assert.ok(Math.abs(t.c**2-5*side**2)<1e-10);}
});

test('statistiques : moyenne, médiane et variance de population correspondent aux données',()=>{
  assert.deepEqual(api.calculate('statistics',{values:[2,3,3,8]}),{mean:4,median:3,variance:5.5,sd:Math.sqrt(5.5)});
  const reference=api.calculate('statistics');assert.equal(reference.mean,3);assert.equal(reference.variance,8/3);assert.equal(reference.sd,Math.sqrt(8/3));
  assert.equal(api.calculate('statistics',{values:[-4]}).variance,0);
  assert.equal(api.calculate('combinations',{n:8,k:3}).count,56);
  assert.equal(api.calculate('combinations',{n:8,k:0}).count,1);
});

test('physique : direction centripète et bilans numériques cohérents',()=>{
  assert.deepEqual(api.calculate('circular'),{acceleration:9,force:18});
  assert.ok(Math.abs(api.calculate('expansion').deltaL-.0012)<1e-15);
  const capacitor=api.calculate('capacitor');assert.ok(Math.abs(capacitor.charge-240e-6)<1e-15);assert.ok(Math.abs(capacitor.energy-.00144)<1e-15);
  const circuit=api.calculate('circuit');assert.equal(circuit.current,2);assert.equal(circuit.externalDrop+circuit.internalDrop,12);
  assert.deepEqual(api.calculate('transformer'),{output:46,ratio:.2});
});

test('modèles : entrées non définies et domaines impossibles sont refusés',()=>{
  for(const [kind,parameters] of [['triangle',{a:0}],['volume',{height:-1}],['statistics',{values:[]}],['statistics',{values:[Infinity]}],['circular',{radius:0}],['capacitor',{capacity:0}],['circuit',{resistance:0,internal:0}],['transformer',{primary:0}],['discount',{percent:101}],['combinations',{n:2,k:3}],['invented',{}]])assert.throws(()=>api.calculate(kind,parameters),RangeError);
});

test('littérature : les limites empêchent les assimilations trompeuses',()=>{
  assert.match(api.describe('l-lire'),/ne prouve pas une autobiographie/);
  assert.match(api.describe('l-genres'),/ne sont pas des cases étanches/);
  assert.match(api.describe('l-modernites'),/langue allemande/);
  assert.match(api.describe('l-samizdat'),/après 1989 ne se réduit/);
  assert.match(api.describe('l-poesie'),/inventé pour le cours/);
});
