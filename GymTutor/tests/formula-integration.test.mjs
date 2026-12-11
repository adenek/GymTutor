import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TutorApplication, createServer } from '../server.mjs';

const require = createRequire(import.meta.url);
globalThis.katex = require('../static/vendor/katex/katex.min.js');
await import('../static/formula-renderer.js');
const renderer = globalThis.GymFormulaRenderer;
const directory = new URL('../curriculum/', import.meta.url);
const chapters = readdirSync(directory).filter(name => name.endsWith('.json'))
  .flatMap(name => JSON.parse(readFileSync(new URL(name, directory), 'utf8')).chapters);

test('formules : chaque référence et chaque équation de cours possède une notation réellement rendue', () => {
  let references = 0, equations = 0;
  for (const chapter of chapters) {
    for (const formula of chapter.formulas) {
      references++;
      assert.equal(renderer.validate(formula.tex), true, chapter.id + '/' + formula.label);
      const result = renderer.prepare(formula);
      assert.equal(result.rendered, true, chapter.id + '/' + formula.label);
      assert.ok(result.html.includes('katex-mathml'), chapter.id);
      assert.equal(result.expression, formula.expression);
    }
    for (const part of chapter.lesson.filter(part => part.formula)) {
      equations++;
      assert.equal(renderer.validate(part.formula_tex), true, chapter.id + '/' + part.title);
    }
  }
  assert.equal(references, 214);
  assert.equal(equations, 140);
});

test('HTTP : moteur et fontes mathématiques servis localement avec le bon type', async t => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gymtutor-notation-http-'));
  const app = new TutorApplication({ dataDir, env: { OPENAI_API_KEY: '', GEMINI_API_KEY: '' } });
  const server = createServer({ app, watch: false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeDevClients();
    await new Promise(resolve => server.close(resolve)); app.close();
    assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(tmpdir()));
    assert.ok(path.basename(dataDir).startsWith('gymtutor-notation-http-'));
    rmSync(dataDir, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const index = await (await fetch(base)).text();
  assert.ok(index.includes('/static/vendor/katex/katex.min.js'));
  assert.ok(index.includes('/static/formula-renderer.js'));
  const css = await (await fetch(base + '/static/vendor/katex/katex.min.css')).text();
  assert.ok(!/https?:\/\//.test(css));
  for (const [extension, mime] of [['woff2', 'font/woff2'], ['woff', 'font/woff'], ['ttf', 'font/ttf']]) {
    const response = await fetch(base + '/static/vendor/katex/fonts/KaTeX_Main-Regular.' + extension);
    assert.equal(response.status, 200, extension);
    assert.equal(response.headers.get('content-type'), mime);
    assert.ok((await response.arrayBuffer()).byteLength > 1000);
  }
});
