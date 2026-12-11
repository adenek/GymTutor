import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
globalThis.katex = require('../static/vendor/katex/katex.min.js');
await import('../static/formula-renderer.js');
await import('../static/formula-memo.js');
const renderer = globalThis.GymFormulaRenderer;
const memo = globalThis.GymFormulaMemo;
const directory = new URL('../curriculum/', import.meta.url);
const formulas = readdirSync(directory).filter(name => name.endsWith('.json'))
  .flatMap(name => JSON.parse(readFileSync(new URL(name, directory), 'utf8')).chapters)
  .flatMap(chapter => chapter.formulas.map(formula => ({ ...formula, chapterId: chapter.id })));

function normalized(tex) {
  return tex.trim().replace(/^\\begin\{(aligned|gathered)\}/, '').replace(/\\end\{(aligned|gathered)\}$/, '')
    .replace(/\\tfrac\b/g, '\\frac').replaceAll('&', '').replaceAll('\\\\', '').replace(/\s/g, '');
}
class Element {
  constructor(tag) { this.tag = tag; this.className = ''; this.children = []; this.attributes = {}; this.dataset = {}; this.textContent = ''; }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes[name] = value; }
}
function nodes(element) { return [element, ...element.children.flatMap(nodes)]; }
function withDocument(callback) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new Element(tag) };
  try { return callback(); } finally { globalThis.document = previous; }
}

test('mémo : les 214 références gardent toutes leurs relations et se composent ligne par ligne', () => {
  assert.equal(formulas.length, 214);
  let multiple = 0;
  for (const formula of formulas) {
    const rows = memo.lines(formula);
    assert.ok(rows.length, `${formula.chapterId}/${formula.label}`);
    if (rows.length > 1) multiple++;
    assert.equal(normalized(rows.join('')), normalized(formula.tex), `${formula.chapterId}/${formula.label}`);
    for (const tex of rows) {
      const result = renderer.prepare({ expression: formula.expression, tex }, { displayMode: false });
      assert.equal(result.rendered, true, `${formula.chapterId}/${formula.label}: ${tex}`);
      assert.ok(result.html.includes('katex-mathml'));
    }
  }
  assert.ok(multiple >= 30);
});

test('mémo : seuls les alignements extérieurs sont divisés, les environnements et accolades internes sont préservés', () => {
  const tex = String.raw`\begin{aligned} f(x)&=\begin{cases}\frac{1}{x}&x>0\\0&x\le0\end{cases}\\ g(x)&=\frac{a}{b}\end{aligned}`;
  assert.deepEqual(memo.lines({ tex }), [
    String.raw`f(x)=\begin{cases}\tfrac{1}{x}&x>0\\0&x\le0\end{cases}`,
    String.raw`g(x)=\tfrac{a}{b}`,
  ]);
  const grouped = String.raw`\begin{gathered}\substack{a\\b}+\text{A \& B}\\\{c\}=\frac{1}{2}\end{gathered}`;
  assert.deepEqual(memo.lines({ tex: grouped }), [String.raw`\substack{a\\b}+\text{A \& B}`, String.raw`\{c\}=\tfrac{1}{2}`]);
  assert.deepEqual(memo.lines({ tex: String.raw`\left(\frac{a}{b}\right)^2` }), [String.raw`\left(\tfrac{a}{b}\right)^2`]);
  assert.deepEqual(memo.lines({ tex: String.raw`\begin{cases}a&x>0\\b&x\le0\end{cases}` }), [String.raw`\begin{cases}a&x>0\\b&x\le0\end{cases}`]);
});

test('mémo : une extraction ambiguë conserve la notation entière pour le rendu de secours', () => {
  for (const tex of [
    String.raw`\begin{aligned}a&=1\\b&=2\end{gathered}`,
    String.raw`\begin{aligned}a&=1\\b&=2`,
    String.raw`\begin{aligned}a&=1\end{aligned}+c`,
    String.raw`\begin{aligned}a&=\begin{cases}1&x>0\end{aligned}`,
    String.raw`\begin{aligned}a&=1\\[2pt]b&=2\end{aligned}`,
    String.raw`\begin{aligned}a&={1\\b&=2\end{aligned}`,
    String.raw`\begin{aligned}a&=1 % }\end{aligned}`,
  ]) assert.deepEqual(memo.lines({ tex }), [tex]);
  assert.deepEqual(memo.lines({}), []);
});

test('mémo : le rendu des 214 références omet la phrase de lecture et compose chaque ligne sans réduire le texte en image', () => {
  withDocument(() => {
    for (const formula of formulas) {
      const element = memo.create({ ...formula, reading: 'Phrase de lecture à conserver uniquement dans le détail.' });
      assert.equal(element.className, 'formula-memo-equation');
      assert.equal(element.children.length, memo.lines(formula).length, `${formula.chapterId}/${formula.label}`);
      assert.ok(element.children.every(line => line.className === 'formula-memo-line'));
      assert.ok(nodes(element).every(node => !node.className.includes('formula-reading')));
      for (const line of element.children) {
        const typeset = line.children[0];
        assert.equal(typeset.dataset.typeset, 'true', `${formula.chapterId}/${formula.label}`);
        assert.ok(typeset.className.includes('human-formula-inline'));
      }
    }
  });
});

test('mémo : le secours passe la notation originale au moteur et conserve le texte si le moteur ne peut pas composer', () => {
  withDocument(() => {
    const formula = { expression: 'a = 1 puis b = 2', tex: String.raw`\begin{aligned}a&=1\\[2pt]b&=2\end{aligned}`, reading: 'Explication' };
    const element = memo.create(formula);
    assert.equal(element.children.length, 1);
    assert.equal(element.children[0].children[0].dataset.typeset, 'true');
    const engine = globalThis.katex; globalThis.katex = undefined;
    try {
      const fallback = memo.create(formula);
      const typeset = fallback.children[0].children[0];
      assert.equal(typeset.dataset.typeset, 'false');
      assert.equal(typeset.children[0].textContent, formula.expression);
      assert.ok(nodes(fallback).every(node => !node.className.includes('formula-reading')));
    } finally { globalThis.katex = engine; }
  });
});
