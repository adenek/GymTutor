import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import '../static/visuals.js';
import '../static/physics-visuals.js';
const load=name=>JSON.parse(readFileSync(fileURLToPath(new URL(`../curriculum/${name}.json`,import.meta.url)),'utf8'));
const subjects=['math','physics','chemistry','biology','czech-literature'].map(load),chapters=subjects.flatMap(s=>s.chapters);

test('all five subjects have valid, unique chapters and a prerequisite graph without cycles',()=>{
  assert.deepEqual(new Set(subjects.map(s=>s.subject)),new Set(['math','physics','chemistry','biology','czech-literature']));
  const graph=new Map(chapters.map(c=>[c.id,c.prerequisites]));assert.equal(graph.size,chapters.length);
  const visited=new Set();
  function visit(id,parents=new Set()){assert.ok(!parents.has(id),`Cycle at ${id}`);if(visited.has(id))return;assert.ok(graph.has(id),`Missing ${id}`);for(const next of graph.get(id))visit(next,new Set([...parents,id]));visited.add(id);}
  graph.forEach((_,id)=>visit(id));
  for(const subject of subjects){assert.deepEqual(new Set(subject.chapters.map(c=>c.cycle)),new Set(['lower','upper']));assert.ok(subject.sources.length>=2,subject.subject);assert.ok(subject.sources.every(s=>s.label&&s.url.startsWith('https://')));}
});
test('every lesson has a clear introduction, relevant formulas with conditions and one worked example',()=>{
  for(const chapter of chapters){
    assert.ok(chapter.intro,chapter.id);assert.ok(Array.isArray(chapter.formulas),chapter.id);
    if(['math','physics'].includes(subjects.find(s=>s.chapters.includes(chapter)).subject))assert.ok(chapter.formulas.length>=1,chapter.id);
    assert.ok(chapter.takeaway,chapter.id);assert.ok(chapter.lesson.length>=3,chapter.id);
    for(const f of chapter.formulas){assert.ok(f.label&&f.expression&&f.conditions,chapter.id);assert.ok(Array.isArray(f.symbols),chapter.id);for(const s of f.symbols)assert.ok(s.symbol&&s.meaning,chapter.id);}
    const examples=chapter.lesson.filter(part=>part.example);assert.ok(examples.length>=1,chapter.id);
    for(const part of chapter.lesson){assert.ok(part.body&&part.title,chapter.id);if(part.example)assert.ok(part.example.steps.length>=3&&part.example.answer,chapter.id);}
  }
});
test('visuals refer to an actual section and a working mathematical or physical model',()=>{
  for(const chapter of chapters){const visual=chapter.visual;if(!visual)continue;
    assert.ok(chapter.lesson.some(part=>part.title===visual.section),chapter.id);assert.ok(visual.title&&visual.caption,chapter.id);
    if(visual.type==='function'){assert.ok(globalThis.GymVisuals.variants.includes(visual.variant),chapter.id);assert.ok(globalThis.GymVisuals.compute(visual.variant,visual.parameters).formula);}
    else{assert.equal(visual.type,'physics');assert.ok(globalThis.GymPhysicsVisuals.compute(visual.variant,{}));}
  }
});
test('exercise ids and deterministic answers remain well formed',()=>{
  const ids=new Set();
  for(const chapter of chapters){assert.equal(chapter.exercises.length,3);assert.deepEqual(new Set(chapter.exercises.map(e=>e.difficulty)),new Set([1,2,3]),chapter.id);for(const e of chapter.exercises){assert.ok(!ids.has(e.id));ids.add(e.id);assert.ok(e.hints.length&&e.solution.length);assert.ok([1,2,3].includes(e.difficulty));if(e.kind==='numeric'){assert.ok(Number.isFinite(e.answer));assert.ok(e.tolerance>=0);}else{assert.equal(e.kind,'choice');assert.ok(e.choices.includes(e.answer));assert.equal(new Set(e.choices).size,e.choices.length);}}}
});
