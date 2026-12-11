/* Compact formula lines keep every relation while leaving explanations to the reference. */
(function (root) {
  'use strict';

  function extract(formula) {
    const original = typeof formula?.tex === 'string' ? formula.tex : '';
    const tex = original.trim();
    const fallback = () => ({ rows: original ? [original] : [], safe: false });
    if (!tex) return fallback();
    const outer = tex.match(/^\\begin\{(aligned|gathered)\}/);
    if (!outer) return { rows: [tex.replace(/\\frac\b/g, '\\tfrac')], safe: true };

    const environments = [outer[1]], rows = [];
    let braces = 0, current = '';
    for (let index = outer[0].length; index < tex.length;) {
      const character = tex[index];
      if (character === '\\') {
        if (tex[index + 1] === '\\') {
          if (!braces && environments.length === 1) {
            // Optional row spacing and starred breaks are kept in the full original rendering.
            if (/^[\s]*[\[*]/.test(tex.slice(index + 2))) return fallback();
            if (!current.trim()) return fallback();
            rows.push(current.trim()); current = '';
          } else current += '\\\\';
          index += 2; continue;
        }
        const environment = tex.slice(index).match(/^\\(begin|end)\{([A-Za-z*]+)\}/);
        if (environment) {
          const [, command, name] = environment;
          if (command === 'begin') environments.push(name);
          else {
            if (environments.at(-1) !== name) return fallback();
            environments.pop();
            if (!environments.length) {
              if (braces || tex.slice(index + environment[0].length).trim() || !current.trim()) return fallback();
              rows.push(current.trim());
              return { rows: rows.map(row => row.replace(/\\frac\b/g, '\\tfrac')), safe: true };
            }
          }
          current += environment[0]; index += environment[0].length; continue;
        }
        // Consume a whole command so escaped braces, ampersands and percent signs stay literal.
        const command = tex.slice(index).match(/^\\(?:[A-Za-z]+|[^])/);
        if (!command) return fallback();
        current += command[0]; index += command[0].length; continue;
      }
      if (character === '%') return fallback(); // Do not interpret structural tokens inside TeX comments.
      if (character === '{') braces++;
      else if (character === '}' && --braces < 0) return fallback();
      if (!(character === '&' && !braces && environments.length === 1)) current += character;
      index++;
    }
    return fallback();
  }

  function lines(formula) { return extract(formula).rows; }
  function create(formula = {}) {
    const wrapper = document.createElement('span'); wrapper.className = 'formula-memo-equation';
    const renderer = root.GymFormulaRenderer, result = extract(formula);
    const rows = result.safe && result.rows.length && result.rows.every(tex => renderer?.prepare({ tex }, { displayMode: false }).rendered)
      ? result.rows : [formula.tex];
    for (const tex of rows) {
      const line = document.createElement('span'); line.className = 'formula-memo-line';
      if (renderer) line.append(renderer.create({ expression: formula.expression, tex }, { displayMode: false }));
      else line.textContent = formula.expression || 'Formule indisponible';
      wrapper.append(line);
    }
    return wrapper;
  }
  root.GymFormulaMemo = { lines, create };
})(globalThis);
