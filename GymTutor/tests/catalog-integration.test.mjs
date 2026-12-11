import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {TutorApplication} from '../server.mjs';

test('les cinq matières génèrent leurs trois niveaux, sans corrigé public, et se retrouvent après redémarrage',async()=>{
  const dataDir=mkdtempSync(path.join(tmpdir(),'gymtutor-catalog-test-'));
  let app;
  try{
    app=new TutorApplication({dataDir,env:{OPENAI_API_KEY:'',GEMINI_API_KEY:''}});
    const subjects=app.curriculum().subjects;
    assert.deepEqual(new Set(subjects.map(s=>s.subject)),new Set(['math','physics','chemistry','biology','czech-literature']));
    const chapters=subjects.flatMap(s=>s.chapters);assert.equal(subjects.find(s=>s.subject==='math').chapters.length,25);assert.equal(subjects.find(s=>s.subject==='physics').chapters.length,22);
    for(const subject of subjects)assert.ok(subject.chapters.length>=10,subject.subject);
    const ids=new Set();
    for(const chapter of chapters)for(const difficulty of [1,2,3]){
      const {exercise}=await app.generateExercise({chapter_id:chapter.id,difficulty});
      assert.equal(exercise.difficulty,difficulty);assert.ok(exercise.generated,chapter.id);
      assert.ok(exercise.question&&exercise.hints.length,chapter.id);assert.ok(!ids.has(exercise.id));ids.add(exercise.id);
      assert.equal(Object.hasOwn(exercise,'answer'),false);assert.equal(Object.hasOwn(exercise,'solution'),false);
    }
    assert.equal(ids.size,chapters.length*3);app.close();app=null;
    app=new TutorApplication({dataDir,env:{OPENAI_API_KEY:'',GEMINI_API_KEY:''}});
    const reopened=app.curriculum().subjects.flatMap(s=>s.chapters);
    for(const chapter of reopened){assert.equal(chapter.exercises.length,6,chapter.id);assert.equal(chapter.exercises.filter(e=>e.generated).length,3,chapter.id);}
    assert.equal(app.db.prepare('SELECT COUNT(*) AS n FROM attempts').get().n,0);
  }finally{app?.close();rmSync(dataDir,{recursive:true,force:true});}
});
