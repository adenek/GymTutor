import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
globalThis.katex = require('../static/vendor/katex/katex.min.js');
await import('../static/formula-renderer.js');
const api = globalThis.GymFormulaRenderer;

test('notation : fractions, racines, indices et puissances produisent du vrai MathML accessible', () => {
  const markup = api.renderToString(String.raw`x_{1} = \frac{-b + \sqrt{b^{2}-4ac}}{2a}`);
  for (const tag of ['mfrac', 'msqrt', 'msub', 'msup', 'math', 'semantics']) assert.match(markup, new RegExp(`<${tag}\\b`));
  assert.match(markup, /class="katex-html" aria-hidden="true"/);
  assert.match(markup, /class="katex-mathml"/);
  assert.ok(!markup.includes('katex-error'));
  assert.equal(api.version, '0.19.1');
});

test('notation : les relations multiples restent sur des lignes alignées, sans réduire le corps', () => {
  const markup = api.renderToString(String.raw`\begin{aligned} E_{\mathrm c} &= \frac{1}{2}mv^2 \\ E_{\mathrm p} &= mgh \end{aligned}`);
  assert.match(markup, /<mtable\b/);
  assert.ok((markup.match(/<mtr>/g) || []).length >= 2);
  assert.ok(!markup.includes('katex-error'));
});

test('notation : la version inline conserve les mêmes opérations sans bloc de présentation', () => {
  const markup = api.renderToString(String.raw`\frac{3}{4}`, { displayMode: false });
  assert.match(markup, /<mfrac>/);
  assert.ok(!markup.includes('katex-display'));
});

test('notation : les erreurs et le moteur absent conservent la formule lisible originale', () => {
  const original = 'x = (−b + √Δ)/(2a)';
  for (const tex of [String.raw`\frac{a}{`, String.raw`\undefinedCommand{x}`, '', undefined]) {
    const prepared = api.prepare({ expression: original, tex });
    assert.equal(prepared.rendered, false);
    assert.equal(prepared.expression, original);
    assert.equal(prepared.html, '');
  }
  const engine = globalThis.katex; globalThis.katex = undefined;
  try { assert.equal(api.prepare({ expression: original, tex: 'x=1' }).expression, original); }
  finally { globalThis.katex = engine; }
  assert.equal(api.validate(String.raw`\frac{3}{4}`), true);
  assert.equal(api.validate(String.raw`\frac{`), false);
  assert.equal(api.prepare({ tex: String.raw`\frac{` }).expression, 'Formule indisponible');
});

test('notation : liens, images, HTML et définitions de macros ne déclenchent aucun contenu externe', () => {
  for (const tex of [String.raw`\href{https://example.test}{x}`, String.raw`\url{https://example.test}`,
    String.raw`\includegraphics{https://example.test/a.png}`, String.raw`\htmlStyle{color:red}{x}`,
    String.raw`\gdef\x{\x}\x`, String.raw`\input{file}`]) {
    assert.equal(api.validate(tex), false, tex);
    assert.equal(api.prepare({ expression: 'Formule originale', tex }).html, '');
  }
  const markup = api.renderToString(String.raw`\text{<script>alert(1)</script>}`);
  assert.ok(!markup.includes('<script'));
  assert.ok(!markup.includes('<img'));
  assert.ok(!markup.includes('href="http'));
  assert.equal(api.validate('x'.repeat(12001)), false);
});

test('notation hors ligne : toutes les fontes référencées et la licence sont présentes localement', () => {
  const directory = fileURLToPath(new URL('../static/vendor/katex/', import.meta.url));
  const css = readFileSync(path.join(directory, 'katex.min.css'), 'utf8');
  const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map(match => match[1].replace(/["']/g, ''));
  assert.ok(urls.length >= 20);
  for (const relative of urls) {
    assert.ok(!/^(?:https?:|\/\/|data:)/.test(relative), relative);
    assert.ok(existsSync(path.resolve(directory, relative)), relative);
  }
  assert.match(readFileSync(path.join(directory, 'LICENSE'), 'utf8'), /MIT License/);
  assert.equal(globalThis.katex.version, '0.19.1');
});
