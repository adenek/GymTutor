/* Local mathematical typesetting. Curriculum text remains the readable fallback. */
(function (root) {
  'use strict';
  const MAX_TEX_LENGTH = 12000;
  const forbidden = /\\(?:href|url|includegraphics|html[A-Za-z]*|class|style|cssId|require|input|include|write|def|gdef|edef|xdef|let|global|newcommand|renewcommand|providecommand)\b/;
  function settings(displayMode = true) {
    return { displayMode: Boolean(displayMode), output: 'htmlAndMathml', throwOnError: true,
      trust: false, strict: 'error', maxExpand: 500, maxSize: 20, minRuleThickness: 0.06,
      fleqn: Boolean(displayMode), macros: {} };
  }
  function renderToString(tex, { displayMode = true } = {}) {
    if (typeof tex !== 'string' || !tex.trim() || tex.length > MAX_TEX_LENGTH) throw new TypeError('La notation mathématique est absente ou trop longue.');
    if (forbidden.test(tex)) throw new TypeError('Cette commande ne fait pas partie de la notation mathématique autorisée.');
    if (!root.katex?.renderToString) throw new Error('Le moteur de formules local n’est pas chargé.');
    return root.katex.renderToString(tex, settings(displayMode));
  }
  function validate(tex) { try { renderToString(tex); return true; } catch { return false; } }
  function prepare(data = {}, options = {}) {
    if (!data || typeof data !== 'object') data = {};
    const expression = typeof data.expression === 'string' ? data.expression : '';
    const reading = typeof data.reading === 'string' ? data.reading : '';
    const fallback = () => ({ rendered: false, expression: expression || 'Formule indisponible', reading, html: '' });
    if (typeof data.tex !== 'string' || !data.tex.trim()) return fallback();
    try { return { rendered: true, expression, reading, html: renderToString(data.tex, options) }; }
    catch { return fallback(); }
  }
  function create(data = {}, { displayMode = true } = {}) {
    const result = prepare(data, { displayMode });
    const wrapper = document.createElement('span');
    wrapper.className = `human-formula${displayMode ? ' human-formula-display' : ' human-formula-inline'}${result.rendered ? '' : ' formula-plain'}`;
    wrapper.dataset.typeset = String(result.rendered);
    if (result.expression) wrapper.setAttribute('aria-label', result.expression);
    const math = document.createElement('span'); math.className = 'formula-math';
    if (result.rendered) math.innerHTML = result.html;
    else math.textContent = result.expression;
    wrapper.append(math);
    if (result.reading) {
      const reading = document.createElement('span'); reading.className = 'formula-reading';
      reading.textContent = result.reading; wrapper.append(reading);
    }
    return wrapper;
  }
  root.GymFormulaRenderer = { create, renderToString, validate, prepare, version: '0.19.1' };
})(globalThis);
