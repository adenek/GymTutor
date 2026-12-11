/* Local chat plots: expressions are parsed as mathematics, never as JavaScript. */
(function (root) {
  'use strict';
  const MAX_EXPRESSION = 256, MAX_BLOCK = 16000, MAX_CURVES = 4, MAX_PLOTS = 2;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['#174dc9', '#8a269d', '#bd351d', '#08745b'];
  const DASHES = ['', '10 5', '3 5', '12 4 3 4'];
  const FUNCTIONS = Object.freeze({ sin: Math.sin, cos: Math.cos,
    tan: value => Math.abs(Math.cos(value)) < 1e-12 ? NaN : Math.tan(value),
    sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10,
    asin: Math.asin, acos: Math.acos, atan: Math.atan });
  let plotId = 0;

  function compileExpression(expression, variable = 'x') {
    if (typeof expression !== 'string' || !expression.trim() || expression.length > MAX_EXPRESSION) throw new Error('Expression absente ou trop longue.');
    if (!['x', 't'].includes(variable)) throw new Error('Variable inconnue.');
    const source = expression.replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('π', 'pi').replaceAll('**', '^');
    const tokens = []; let position = 0;
    while (position < source.length) {
      const remaining = source.slice(position), space = remaining.match(/^\s+/);
      if (space) { position += space[0].length; continue; }
      const number = remaining.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      const name = remaining.match(/^[a-zA-Z]+/);
      if (number) { const value = Number(number[0]); if (!Number.isFinite(value)) throw new Error('Nombre hors limites.'); tokens.push({ type: 'number', value }); position += number[0].length; }
      else if (name) { tokens.push({ type: 'name', value: name[0].toLowerCase() }); position += name[0].length; }
      else if ('+-*/^()'.includes(source[position])) tokens.push({ type: source[position++] });
      else throw new Error('Utilise les nombres, la variable, les opérations et les fonctions mathématiques autorisées.');
      if (tokens.length > 128) throw new Error('Expression trop complexe.');
    }
    let cursor = 0, depth = 0;
    const peek = type => tokens[cursor]?.type === type;
    const consume = type => { if (!peek(type)) throw new Error('Expression mathématique incomplète.'); return tokens[cursor++]; };
    function primary() {
      if (++depth > 24) throw new Error('Expression trop imbriquée.');
      let node;
      if (peek('number')) { const value = consume('number').value; node = () => value; }
      else if (peek('name')) {
        const name = consume('name').value;
        if (name === variable) node = value => value;
        else if (name === 'pi') node = () => Math.PI;
        else if (name === 'e') node = () => Math.E;
        else if (Object.hasOwn(FUNCTIONS, name)) { consume('('); const argument = sum(); consume(')'); const fn = FUNCTIONS[name]; node = value => fn(argument(value)); }
        else throw new Error(`Fonction ou variable inconnue : ${name}.`);
      } else if (peek('(')) { consume('('); node = sum(); consume(')'); }
      else throw new Error('Expression mathématique incomplète.');
      depth--; return node;
    }
    function power() { const left = primary(); if (!peek('^')) return left; consume('^'); const right = unary(); return value => Math.pow(left(value), right(value)); }
    function unary() {
      if (peek('+') || peek('-')) { const negative = peek('-'); cursor++; if (++depth > 24) throw new Error('Expression trop imbriquée.'); const argument = unary(); depth--; return value => negative ? -argument(value) : argument(value); }
      return power();
    }
    function product() {
      let result = unary();
      while (peek('*') || peek('/')) { const divide = peek('/'); cursor++; const left = result, right = unary(); result = divide ? value => left(value) / right(value) : value => left(value) * right(value); }
      return result;
    }
    function sum() {
      let result = product();
      while (peek('+') || peek('-')) { const subtract = peek('-'); cursor++; const left = result, right = product(); result = subtract ? value => left(value) - right(value) : value => left(value) + right(value); }
      return result;
    }
    const evaluate = sum();
    if (cursor !== tokens.length) throw new Error('Écris les multiplications avec * et vérifie les parenthèses.');
    return value => { const result = evaluate(value); return Number.isFinite(result) ? result : NaN; };
  }

  function range(value, fallback, name) {
    if (value === undefined) return [...fallback];
    if (!Array.isArray(value) || value.length !== 2 || value.some(bound => typeof bound !== 'number' || !Number.isFinite(bound) || Math.abs(bound) > 1e9)
      || value[1] - value[0] < 1e-9) throw new Error(`Intervalle ${name} invalide : deux bornes finies, croissantes et distinctes sont nécessaires.`);
    return [...value];
  }
  function label(value, fallback, maximum = 160) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || value.length > maximum) throw new Error('Une légende est absente ou trop longue.');
    return value;
  }
  function normalizePlot(spec) {
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new Error('Données de graphique invalides.');
    if (!Array.isArray(spec.curves) || !spec.curves.length || spec.curves.length > MAX_CURVES) throw new Error('Prévois entre une et quatre courbes par graphique.');
    const xRange = range(spec.xRange, [-5, 5], 'horizontal'), yRange = range(spec.yRange, [-5, 5], 'vertical');
    const curves = spec.curves.map((curve, index) => {
      if (!curve || typeof curve !== 'object' || Array.isArray(curve)) throw new Error('Courbe invalide.');
      if (curve.expression !== undefined) {
        if (curve.x !== undefined || curve.y !== undefined) throw new Error('Choisis une fonction ou une courbe paramétrique.');
        const evaluate = compileExpression(curve.expression, 'x');
        return { kind: 'function', expression: curve.expression, label: label(curve.label, `y = ${curve.expression}`, 320), domain: xRange,
          evaluate: value => [value, evaluate(value)], color: COLORS[index], dash: DASHES[index] };
      }
      const evaluateX = compileExpression(curve.x, 't'), evaluateY = compileExpression(curve.y, 't');
      return { kind: 'parametric', x: curve.x, y: curve.y, label: label(curve.label, `x = ${curve.x} ; y = ${curve.y}`, 600),
        domain: range(curve.tRange, [0, Math.PI * 2], 'du paramètre'), evaluate: value => [evaluateX(value), evaluateY(value)], color: COLORS[index], dash: DASHES[index] };
    });
    if (spec.points !== undefined && (!Array.isArray(spec.points) || spec.points.length > 24)) throw new Error('Prévois au maximum 24 points.');
    const points = (spec.points || []).map(point => {
      if (!point || typeof point !== 'object' || ['x', 'y'].some(key => typeof point[key] !== 'number' || !Number.isFinite(point[key]) || Math.abs(point[key]) > 1e9)) throw new Error('Coordonnées de point invalides.');
      return { x: point.x, y: point.y, label: label(point.label, '', 80) };
    });
    if (spec.equalScale !== undefined && typeof spec.equalScale !== 'boolean') throw new Error('L’option equalScale doit être un booléen.');
    return { title: label(spec.title, 'Graphique'), caption: label(spec.caption, '', 1200), xLabel: label(spec.xLabel, 'x', 80), yLabel: label(spec.yLabel, 'y', 80), xRange, yRange, curves, points,
      equalScale: spec.equalScale ?? curves.some(curve => curve.kind === 'parametric') };
  }

  // Midpoint checks split poles even when the singularity falls between two samples.
  function sampleCurve(curve, xRange, yRange, count = 720) {
    count = Math.max(32, Math.min(1200, Math.floor(count) || 720));
    const [start, end] = curve.domain, xSpan = xRange[1] - xRange[0], ySpan = yRange[1] - yRange[0];
    const segments = []; let segment = [];
    const valid = point => point.every(value => Number.isFinite(value) && Math.abs(value) <= 1e100);
    const flush = () => { if (segment.length > 1) segments.push(segment); segment = []; };
    let previous = curve.evaluate(start);
    if (valid(previous)) segment.push(previous);
    for (let index = 1; index <= count; index++) {
      const t = start + (end - start) * index / count;
      const current = curve.evaluate(t), middle = curve.evaluate(start + (end - start) * (index - .5) / count);
      let discontinuous = !valid(previous) || !valid(current) || !valid(middle);
      if (!discontinuous) {
        const dx = Math.abs(current[0] - previous[0]) / xSpan, dy = Math.abs(current[1] - previous[1]) / ySpan;
        const pole = [0, 1].some(axis => previous[axis] * current[axis] < 0 &&
          (middle[axis] < Math.min(previous[axis], current[axis]) || middle[axis] > Math.max(previous[axis], current[axis])));
        const bend = Math.max(Math.abs(middle[0] - (previous[0] + current[0]) / 2) / xSpan, Math.abs(middle[1] - (previous[1] + current[1]) / 2) / ySpan);
        discontinuous = pole || (Math.max(dx, dy) > 2 && bend > .05) || bend > 4;
      }
      if (discontinuous) { flush(); if (valid(current)) segment.push(current); }
      else { if (!segment.length) segment.push(previous); segment.push(current); }
      previous = current;
    }
    flush(); return segments;
  }

  function html(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
  function svg(tag, attributes = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function number(value) { if (Math.abs(value) < 1e-12) return '0'; return Number(value.toPrecision(5)).toLocaleString('fr-FR', { maximumSignificantDigits: 5 }); }
  function ticks([min, max]) {
    const rough = (max - min) / 6, magnitude = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].find(factor => factor * magnitude >= rough) * magnitude;
    const values = [];
    for (let index = Math.ceil(min / step); index <= Math.floor(max / step) && values.length < 12; index++) values.push(index * step);
    return values;
  }
  // Liang–Barsky line clipping keeps enormous off-screen values out of SVG paths.
  function clipLine(a, b, xRange, yRange) {
    const dx = b[0] - a[0], dy = b[1] - a[1]; let low = 0, high = 1;
    const ps = [-dx, dx, -dy, dy], qs = [a[0] - xRange[0], xRange[1] - a[0], a[1] - yRange[0], yRange[1] - a[1]];
    for (let index = 0; index < 4; index++) {
      if (ps[index] === 0) { if (qs[index] < 0) return null; continue; }
      const ratio = qs[index] / ps[index];
      if (ps[index] < 0) low = Math.max(low, ratio); else high = Math.min(high, ratio);
      if (low > high) return null;
    }
    return [[a[0] + low * dx, a[1] + low * dy], [a[0] + high * dx, a[1] + high * dy]];
  }
  function renderPlot(spec) {
    const plot = normalizePlot(spec), id = `chat-plot-${++plotId}`, figure = html('figure', 'chat-plot');
    figure.append(html('h4', 'chat-plot-title', plot.title));
    const viewport = html('div', 'chat-plot-viewport');
    viewport.setAttribute('tabindex', '0'); viewport.setAttribute('role', 'region'); viewport.setAttribute('aria-label', `Graphique défilant : ${plot.title}`);
    const canvas = svg('svg', { class: 'chat-plot-canvas', viewBox: '0 0 640 400', role: 'img', 'aria-labelledby': `${id}-title ${id}-desc` });
    const formulas = plot.curves.map(curve => curve.kind === 'function' ? `${curve.label} : y = ${curve.expression}` : `${curve.label} : x = ${curve.x}, y = ${curve.y}, t entre ${number(curve.domain[0])} et ${number(curve.domain[1])}`).join('. ');
    canvas.append(svg('title', { id: `${id}-title` }, plot.title), svg('desc', { id: `${id}-desc` }, `${formulas}. Axe horizontal ${plot.xLabel} de ${number(plot.xRange[0])} à ${number(plot.xRange[1])}. Axe vertical ${plot.yLabel} de ${number(plot.yRange[0])} à ${number(plot.yRange[1])}. ${plot.points.map(point => `${point.label || 'Point'} (${number(point.x)} ; ${number(point.y)})`).join('. ')}. Angles en radians. ${plot.caption}`));
    let left = 68, top = 26, width = 548, height = 318;
    if (plot.equalScale) {
      const scale = Math.min(width / (plot.xRange[1] - plot.xRange[0]), height / (plot.yRange[1] - plot.yRange[0]));
      const fittedWidth = (plot.xRange[1] - plot.xRange[0]) * scale, fittedHeight = (plot.yRange[1] - plot.yRange[0]) * scale;
      left += (width - fittedWidth) / 2; top += (height - fittedHeight) / 2; width = fittedWidth; height = fittedHeight;
    }
    const px = value => left + (value - plot.xRange[0]) / (plot.xRange[1] - plot.xRange[0]) * width;
    const py = value => top + height - (value - plot.yRange[0]) / (plot.yRange[1] - plot.yRange[0]) * height;
    const defs = svg('defs'), clip = svg('clipPath', { id: `${id}-clip` }); clip.append(svg('rect', { x: left, y: top, width, height })); defs.append(clip); canvas.append(defs);
    canvas.append(svg('rect', { x: left, y: top, width, height, fill: '#fff', stroke: '#c4ccd8' }));
    const labels = svg('g', { fill: '#384453', 'font-size': 12, 'font-family': 'system-ui, sans-serif' });
    for (const value of ticks(plot.xRange)) { const x = px(value); canvas.append(svg('line', { x1: x, x2: x, y1: top, y2: top + height, stroke: '#e1e6ed' })); labels.append(svg('text', { x, y: top + height + 21, 'text-anchor': 'middle' }, number(value))); }
    for (const value of ticks(plot.yRange)) { const y = py(value); canvas.append(svg('line', { x1: left, x2: left + width, y1: y, y2: y, stroke: '#e1e6ed' })); labels.append(svg('text', { x: left - 9, y: y + 4, 'text-anchor': 'end' }, number(value))); }
    const zeroX = Math.min(left + width, Math.max(left, px(0))), zeroY = Math.min(top + height, Math.max(top, py(0)));
    canvas.append(svg('line', { x1: left, x2: left + width, y1: zeroY, y2: zeroY, stroke: '#5e6978', 'stroke-width': 1.4 }), svg('line', { x1: zeroX, x2: zeroX, y1: top, y2: top + height, stroke: '#5e6978', 'stroke-width': 1.4 }));
    labels.append(svg('text', { x: left + width / 2, y: 390, 'text-anchor': 'middle', 'font-size': 14 }, plot.xLabel), svg('text', { x: 18, y: top + height / 2, transform: `rotate(-90 18 ${top + height / 2})`, 'text-anchor': 'middle', 'font-size': 14 }, plot.yLabel));
    const lines = svg('g', { 'clip-path': `url(#${id}-clip)` }); let visible = false;
    for (const curve of plot.curves) {
      const paths = [];
      for (const segment of sampleCurve(curve, plot.xRange, plot.yRange)) {
        let last = '';
        for (let index = 1; index < segment.length; index++) {
          const clipped = clipLine(segment[index - 1], segment[index], plot.xRange, plot.yRange);
          if (!clipped) { last = ''; continue; }
          const a = `${px(clipped[0][0]).toFixed(2)},${py(clipped[0][1]).toFixed(2)}`, b = `${px(clipped[1][0]).toFixed(2)},${py(clipped[1][1]).toFixed(2)}`;
          paths.push(`${a === last ? '' : `M${a}`}L${b}`); last = b;
        }
      }
      if (paths.length) visible = true;
      lines.append(svg('path', { d: paths.join(''), fill: 'none', stroke: curve.color, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': curve.dash, 'vector-effect': 'non-scaling-stroke' }));
    }
    for (const point of plot.points) {
      if (point.x < plot.xRange[0] || point.x > plot.xRange[1] || point.y < plot.yRange[0] || point.y > plot.yRange[1]) continue;
      const x = px(point.x), y = py(point.y); lines.append(svg('circle', { cx: x, cy: y, r: 4, fill: '#202936', stroke: '#fff', 'stroke-width': 1.5 }));
      if (point.label) lines.append(svg('text', { x: x + 7, y: y - 9, fill: '#202936', 'font-size': 12, 'font-family': 'system-ui, sans-serif' }, point.label));
    }
    canvas.append(lines, labels); viewport.append(canvas); figure.append(viewport);
    const legend = html('ul', 'chat-plot-legend');
    for (const curve of plot.curves) {
      const item = html('li'), swatch = html('span', 'chat-plot-swatch'); swatch.setAttribute('aria-hidden', 'true'); swatch.setAttribute('style', `border-color:${curve.color};border-top-style:${curve.dash ? 'dashed' : 'solid'}`);
      item.append(swatch, html('span', '', curve.label)); legend.append(item);
    }
    figure.append(legend);
    if (plot.caption) figure.append(html('figcaption', 'chat-plot-caption', plot.caption));
    if (!visible) figure.append(html('p', 'chat-plot-caption', 'Aucune portion de courbe n’est visible dans cette fenêtre. Demande au tuteur d’adapter les bornes.'));
    return figure;
  }

  function parseContent(content) {
    const text = String(content ?? ''), parts = [], pattern = /^[ \t]*```plot[ \t]*\r?\n([\s\S]*?)^[ \t]*```[ \t]*(?=\r?$)/gmi; let end = 0;
    for (const match of text.matchAll(pattern)) { if (match.index > end) parts.push({ type: 'text', text: text.slice(end, match.index) }); parts.push({ type: 'plot', source: match[1], original: match[0] }); end = match.index + match[0].length; }
    if (end < text.length || !parts.length) parts.push({ type: 'text', text: text.slice(end) });
    return parts;
  }
  function renderTutorContent(content, renderText) {
    const wrapper = html('div', 'tutor-content'); let count = 0;
    const textNode = text => typeof renderText === 'function' ? renderText(text) : html('p', '', text);
    for (const part of parseContent(content)) {
      if (part.type === 'text') { if (part.text.trim()) wrapper.append(textNode(part.text)); continue; }
      try {
        if (++count > MAX_PLOTS) throw new Error('Deux graphiques au maximum sont affichés par réponse.');
        if (part.source.length > MAX_BLOCK) throw new Error('Données de graphique trop longues.');
        wrapper.append(renderPlot(JSON.parse(part.source)));
      } catch (error) {
        const fallback = html('div', 'chat-plot-error');
        fallback.append(html('p', '', `Le graphique n’a pas pu être tracé. ${error instanceof SyntaxError ? 'Ses données sont incomplètes ou invalides.' : error.message}`));
        const details = html('details'), summary = html('summary', '', 'Voir les données du graphique'); details.append(summary, html('pre', '', part.original)); fallback.append(details); wrapper.append(fallback);
      }
    }
    return wrapper;
  }
  root.GymChatPlots = { compileExpression, normalizePlot, sampleCurve, renderPlot, parseContent, renderTutorContent };
})(globalThis);
