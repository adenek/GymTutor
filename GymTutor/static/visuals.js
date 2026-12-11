/* Local, deterministic learning graphs. No network, formula evaluation or dependencies. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.GymVisuals = api;
})(globalThis, function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const BLUE = '#194ebd', GREEN = '#107764', ORANGE = '#b86a20';
  const states = new Map();
  try { const saved=JSON.parse(root.sessionStorage?.getItem('gymtutor-graphs-v2')||'[]');saved.forEach(([key,value])=>states.set(key,value)); } catch { /* Optional browser session. */ }
  let serial = 0;
  const variants = ['linear', 'quadratic', 'families', 'exponential', 'trigonometry', 'sequence', 'system', 'conics'];
  function number(value) {
    if (!Number.isFinite(value)) return 'non défini';
    if (Math.abs(value) < 1e-10) value = 0;
    return Number(value.toPrecision(5)).toLocaleString('fr-FR', { maximumFractionDigits: 5 });
  }
  function defaults(variant) {
    return ({
      linear: { a: 1, b: 0, x: 1 }, quadratic: { a: 1, h: 0, k: 0, x: 1 },
      families: { family: 'square', x: 1 }, exponential: { family: 'exp', base: 2, x: 1 },
      trigonometry: { family: 'sin', A: 1, omega: 1, x: Math.PI / 2 },
      sequence: { kind: 'arithmetic', initial: 2, difference: 1, ratio: 1.5, x: 3 },
      system: { a: 1, b: 0, x: 1 }, conics: { shape: 'circle', a: 2, b: 1 },
    })[variant];
  }
  function evaluate(variant, parameters, x) {
    const p = { ...defaults(variant), ...parameters };
    if (!Number.isFinite(x)) return NaN;
    switch (variant) {
      case 'linear': case 'system': return p.a * x + p.b;
      case 'quadratic': return p.a * (x - p.h) ** 2 + p.k;
      case 'families':
        return ({ square: () => x * x, cube: () => x ** 3, sqrt: () => x >= 0 ? Math.sqrt(x) : NaN,
          inverse: () => x !== 0 ? 1 / x : NaN, absolute: () => Math.abs(x) }[p.family] || (() => NaN))();
      case 'exponential':
        if (!(p.base > 0) || p.base === 1) return NaN;
        return p.family === 'log' ? (x > 0 ? Math.log(x) / Math.log(p.base) : NaN) : p.base ** x;
      case 'trigonometry':
        if (p.family === 'tan' && Math.abs(Math.cos(p.omega * x)) < 1e-10) return NaN;
        return p.A * ({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[p.family] || (() => NaN))(p.omega * x);
      case 'sequence':
        if (!Number.isInteger(x) || x < 0) return NaN;
        return p.kind === 'geometric' ? p.initial * p.ratio ** x : p.initial + x * p.difference;
      default: return NaN;
    }
  }
  function crossesPole(variant, p, a, b) {
    if (variant === 'families' && p.family === 'inverse') return a <= 0 && b >= 0;
    if (variant === 'trigonometry' && p.family === 'tan')
      return Math.floor((p.omega * a + Math.PI / 2) / Math.PI) !== Math.floor((p.omega * b + Math.PI / 2) / Math.PI);
    return false;
  }
  function sampleCurve(variant, parameters, min, max, count = 401) {
    const p = { ...defaults(variant), ...parameters }; const segments = []; let current = [];
    for (let i = 0; i < count; i++) {
      const x = min + (max - min) * i / (count - 1); const y = evaluate(variant, p, x);
      const previous = min + (max - min) * (i - 1) / (count - 1);
      if (!Number.isFinite(y) || Math.abs(y) > 1e8 || (i && crossesPole(variant, p, previous, x))) {
        if (current.length > 1) segments.push(current); current = [];
      }
      if (Number.isFinite(y) && Math.abs(y) <= 1e8) current.push([x, y]);
    }
    if (current.length > 1) segments.push(current);
    return segments;
  }
  function compute(variant, parameters = {}) {
    const p = { ...defaults(variant), ...parameters }; let formula = '', domain = 'ℝ', insight = '';
    const y = evaluate(variant, p, p.x); const result = { x: p.x, y };
    if (variant === 'linear') {
      formula = `f(x) = ${number(p.a)}x ${p.b < 0 ? '−' : '+'} ${number(Math.abs(p.b))}`;
      insight = p.a === 0 ? 'a = 0 : la fonction est constante.' : `Quand x augmente de 1, f(x) ${p.a > 0 ? 'augmente' : 'diminue'} de ${number(Math.abs(p.a))}.`;
    } else if (variant === 'quadratic') {
      formula = `f(x) = ${number(p.a)}(x − (${number(p.h)}))² + (${number(p.k)})`;
      result.vertex = p.a !== 0 ? [p.h, p.k] : null;
      const squared = p.a === 0 ? NaN : -p.k / p.a;
      result.roots = p.a === 0 ? (p.k === 0 ? 'all' : []) : squared < 0 ? [] : squared === 0 ? [p.h] : [p.h - Math.sqrt(squared), p.h + Math.sqrt(squared)];
      insight = p.a === 0 ? `a = 0 : fonction constante, sans parabole.${p.k === 0 ? ' Tous les réels sont des zéros.' : ' Aucun zéro.'}` : `Sommet S(${number(p.h)} ; ${number(p.k)}). ${p.a > 0 ? 'Minimum' : 'Maximum'} : ${number(p.k)}. ` + (result.roots.length ? `Zéro${result.roots.length > 1 ? 's' : ''} : ${result.roots.map(number).join(' et ')}.` : 'La courbe ne coupe pas l’axe horizontal.');
    } else if (variant === 'families') {
      const info = { square: ['x²', 'ℝ'], cube: ['x³', 'ℝ'], sqrt: ['√x', '[0 ; +∞['], inverse: ['1/x', 'ℝ privé de 0'], absolute: ['|x|', 'ℝ'] }[p.family];
      formula = `f(x) = ${info[0]}`; domain = info[1];
      insight = p.family === 'inverse' ? 'Les deux branches sont séparées : x = 0 est interdit.' : p.family === 'sqrt' ? 'Aucun point réel pour x < 0.' : p.family === 'absolute' ? 'Les images sont toujours positives ou nulles.' : 'Chaque abscisse autorisée possède une seule image.';
    } else if (variant === 'exponential') {
      const base = Math.abs(p.base - Math.E) < 1e-8 ? 'e' : number(p.base);
      formula = p.family === 'log' ? `f(x) = log en base ${base} de x` : `f(x) = ${base}^x`;
      domain = p.family === 'log' ? ']0 ; +∞[' : 'ℝ';
      insight = p.family === 'log' ? 'Le logarithme annule l’exponentiation : logₐ(aˣ) = x.' : 'Pour x = 0, l’image vaut toujours 1.';
      if (p.base < 1) insight += ' Avec une base entre 0 et 1, la fonction est décroissante.';
    } else if (variant === 'trigonometry') {
      formula = `f(x) = ${number(p.A)} × ${p.family}(${number(p.omega)}x)`;
      domain = p.family === 'tan' ? 'ℝ sauf (π/2 + kπ)/ω, k entier' : 'ℝ';
      result.period = (p.family === 'tan' ? Math.PI : 2 * Math.PI) / p.omega;
      insight = `Période : ${number(result.period)} rad. ` + (p.family === 'tan' ? 'Les branches ne se rejoignent pas aux valeurs interdites.' : `Les images restent entre −${number(p.A)} et ${number(p.A)}.`);
    } else if (variant === 'sequence') {
      domain = 'n entier, n ≥ 0'; result.term = y;
      formula = p.kind === 'geometric' ? `uₙ = ${number(p.initial)} × (${number(p.ratio)})ⁿ` : `uₙ = ${number(p.initial)} + n × (${number(p.difference)})`;
      insight = 'Les points sont séparés : une suite n’est définie qu’aux indices entiers. Le premier terme affiché est u₀.';
    } else if (variant === 'system') {
      formula = `y = ${number(p.a)}x + (${number(p.b)}) et y = −x + 2`;
      result.intersection = p.a === -1 ? null : [(2 - p.b) / (p.a + 1), 2 - (2 - p.b) / (p.a + 1)];
      result.solutionType = p.a !== -1 ? 'one' : p.b === 2 ? 'infinite' : 'none';
      insight = result.intersection ? `Solution commune : (${number(result.intersection[0])} ; ${number(result.intersection[1])}).` : p.b === 2 ? 'Droites confondues : une infinité de solutions.' : 'Droites parallèles distinctes : aucune solution.';
    } else if (variant === 'conics') {
      domain = '';
      formula = p.shape === 'circle' ? `x² + y² = ${number(p.a ** 2)}` : p.shape === 'ellipse' ? `x²/${number(p.a ** 2)} + y²/${number(p.b ** 2)} = 1` : `x²/${number(p.a ** 2)} − y²/${number(p.b ** 2)} = 1`;
      result.focalDistance = p.shape === 'circle' ? 0 : Math.sqrt(p.shape === 'ellipse' ? Math.abs(p.a ** 2 - p.b ** 2) : p.a ** 2 + p.b ** 2);
      insight = p.shape === 'circle' ? `Centre O, rayon ${number(p.a)}. Même échelle sur les deux axes.` : p.shape === 'ellipse' ? `Demi-axes : ${number(p.a)} et ${number(p.b)}. c = ${number(result.focalDistance)}.` : `Deux branches, sommets (−${number(p.a)} ; 0) et (${number(p.a)} ; 0).`;
    }
    return { ...result, formula, domain, insight };
  }
  function html(tag, className, text) { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; }
  function svg(tag, attrs = {}, text) { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text !== undefined) e.textContent = text; return e; }
  function tickStep(span, count = 6) {
    const raw = span / count, magnitude = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].find(n => n * magnitude >= raw) * magnitude;
  }
  function ticks(min, max, count = 6) { const step = tickStep(max - min, count), values = []; for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-5; t += step) values.push(Math.abs(t) < 1e-9 ? 0 : t); return values; }
  function piLabel(value) {
    const half = Math.round(value / (Math.PI / 2));
    if (Math.abs(value - half * Math.PI / 2) > 1e-5) return number(value);
    if (half === 0) return '0';
    const sign = half < 0 ? '−' : '', abs = Math.abs(half);
    return sign + (abs % 2 === 0 ? `${abs / 2 === 1 ? '' : abs / 2}π` : `${abs === 1 ? '' : abs}π/2`);
  }
  function create(spec, options = {}) {
    if (spec.type === 'physics') return root.GymPhysicsVisuals?.create(spec, options) || null;
    if (spec.type !== 'function' || !variants.includes(spec.variant)) return null;
    const key = options.key || spec.variant, variant = spec.variant;
    if (!states.has(key) || states.get(key).variant !== variant) states.set(key, { variant, params: { ...defaults(variant), ...spec.parameters }, title: spec.title });
    const saved = states.get(key); let p = saved.params; const id = `learning-graph-${++serial}`;
    const box = html('figure', 'learning-visual'); const heading = html('div', 'visual-heading');
    heading.append(html('h4', '', spec.title || 'Voir et comprendre'));
    const reset = html('button', 'text-button', 'Réinitialiser'); reset.type = 'button';
    reset.addEventListener('click', () => { p = { ...defaults(variant), ...spec.parameters }; saved.params = p; renderControls(); draw(); }); heading.append(reset);
    const equation = html('div', 'visual-equation'); const canvas = html('div', 'visual-canvas'); const controls = html('div', 'visual-controls');
    const readout = html('div', 'visual-readout'); readout.setAttribute('aria-live', 'polite');
    const valueTable = html('div', 'visual-value-table'); const insight = html('p', 'visual-insight');
    box.append(heading, equation, canvas, controls, readout, valueTable, insight);
    if (spec.caption) box.append(html('figcaption', 'visual-caption', spec.caption));
    const outputs = [];
    function control(label, name, min, max, step) {
      const wrapper = html('label', 'visual-control'); wrapper.htmlFor = `${id}-${name}`;
      const line = html('span', 'visual-control-label'); const output = html('output', '', number(p[name])); output.htmlFor = wrapper.htmlFor;
      line.append(html('span', '', label), output);
      const input = html('input'); input.type = 'range'; input.id = wrapper.htmlFor; input.name = name;
      Object.assign(input, { min, max, step, value: p[name] });
      input.addEventListener('input', () => { p[name] = Number(input.value); draw(); }); wrapper.append(line, input); controls.append(wrapper); outputs.push({ output, name, input });
    }
    function select(label, name, choices) {
      const wrapper = html('label', 'visual-control'); wrapper.htmlFor = `${id}-${name}`; wrapper.append(html('span', 'visual-control-label', label));
      const input = html('select'); input.id = wrapper.htmlFor;
      choices.forEach(([value, text]) => { const option = html('option', '', text); option.value = value; option.selected = String(value) === String(p[name]); input.append(option); });
      input.addEventListener('change', () => {
        p[name] = name === 'base' ? Number(input.value) : input.value; renderControls(); draw();
        controls.querySelector(`[id="${id}-${name}"]`)?.focus();
      }); wrapper.append(input); controls.append(wrapper);
    }
    function renderControls() {
      controls.replaceChildren(); outputs.length = 0;
      if (variant === 'linear' || variant === 'system') { control('Pente a', 'a', -3, 3, .25); control('Ordonnée à l’origine b', 'b', -4, 4, .5); }
      if (variant === 'quadratic') { control('Coefficient a', 'a', -2, 2, .25); control('Abscisse du sommet h', 'h', -3, 3, .5); control('Ordonnée du sommet k', 'k', -3, 3, .5); }
      if (variant === 'families') select('Fonction', 'family', [['square', 'Carré : x²'], ['cube', 'Cube : x³'], ['sqrt', 'Racine : √x'], ['inverse', 'Inverse : 1/x'], ['absolute', 'Valeur absolue : |x|']]);
      if (variant === 'exponential') { select('Fonction', 'family', [['exp', 'Exponentielle'], ['log', 'Logarithme']]); select('Base a', 'base', [[.5, '1/2'], [2, '2'], [Math.E, 'e'], [10, '10']]); }
      if (variant === 'trigonometry') { select('Fonction', 'family', [['sin', 'Sinus'], ['cos', 'Cosinus'], ['tan', 'Tangente']]); control('Coefficient A', 'A', .5, 2, .25); control('Coefficient ω', 'omega', .5, 2, .25); }
      if (variant === 'sequence') {
        select('Suite', 'kind', [['arithmetic', 'Arithmétique'], ['geometric', 'Géométrique']]); control('Premier terme u₀', 'initial', -3, 5, 1);
        if (p.kind === 'arithmetic') control('Différence r', 'difference', -2, 3, .5); else control('Raison q', 'ratio', -.5, 1.8, .1);
      }
      if (variant === 'conics') {
        select('Courbe', 'shape', [['circle', 'Cercle'], ['ellipse', 'Ellipse'], ['hyperbola', 'Hyperbole']]); control(p.shape === 'circle' ? 'Rayon r' : 'Demi-axe a', 'a', .5, 3.5, .5);
        if (p.shape !== 'circle') control('Demi-axe b', 'b', .5, 3, .5);
      } else control(variant === 'sequence' ? 'Indice n' : variant === 'trigonometry' ? 'Abscisse x (rad)' : 'Abscisse x', 'x', variant === 'sequence' ? 0 : variant === 'trigonometry' ? -Math.PI * 2 : -5, variant === 'sequence' ? 10 : variant === 'trigonometry' ? Math.PI * 2 : 5, variant === 'sequence' ? 1 : .1);
    }
    function draw() {
      try { root.sessionStorage?.setItem('gymtutor-graphs-v2',JSON.stringify([...states])); } catch { /* Graphs also work without browser storage. */ }
      const result = compute(variant, p); equation.textContent = result.formula; insight.textContent = result.insight;
      outputs.forEach(item => { item.output.textContent = number(p[item.name]); item.input.value = p[item.name]; });
      readout.replaceChildren();
      if (variant !== 'conics') readout.append(html('strong', '', variant === 'sequence' ? `u${p.x} = ${number(result.y)}` : `x = ${number(p.x)}    ·    f(x) = ${number(result.y)}`));
      if (result.domain) readout.append(html('span', '', `Domaine : ${result.domain}`));
      const width = Math.max(280, Math.round(canvas.getBoundingClientRect().width || 560)), height = 300;
      const left = 46, right = width - 18, top = 22, bottom = height - 40;
      let xMin = -6, xMax = 6, yMin = -5, yMax = 6;
      if (variant === 'trigonometry') { xMin = -2 * Math.PI; xMax = 2 * Math.PI; yMin = -2.5; yMax = 2.5; }
      if (variant === 'sequence') {
        xMin = -.5; xMax = 10.5; const terms = Array.from({ length: 11 }, (_, n) => evaluate(variant, p, n));
        yMin = Math.min(0, ...terms); yMax = Math.max(0, ...terms); const padding = Math.max(1, (yMax - yMin) * .13); yMin -= padding; yMax += padding;
      }
      if (variant === 'conics') { const halfX=Math.max(5,3.8*(right-left)/(bottom-top));xMin=-halfX;xMax=halfX;const halfY=halfX*(bottom-top)/(right-left);yMin=-halfY;yMax=halfY; }
      const X = x => left + (x - xMin) / (xMax - xMin) * (right - left), Y = y => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);
      const chart = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': `${spec.title}. ${result.formula}. ${result.insight}`, class: 'learning-chart' });
      const defs = svg('defs'); const clip = svg('clipPath', { id: `${id}-clip` }); clip.append(svg('rect', { x: left, y: top, width: right - left, height: bottom - top })); defs.append(clip); chart.append(defs);
      const xValues = variant === 'trigonometry' ? (width < 430 ? [-2*Math.PI,-Math.PI,0,Math.PI,2*Math.PI] : [-2*Math.PI,-1.5*Math.PI,-Math.PI,-.5*Math.PI,0,.5*Math.PI,Math.PI,1.5*Math.PI,2*Math.PI]) : variant === 'sequence' ? [0,2,4,6,8,10] : ticks(xMin, xMax, width < 430 ? 4 : 6);
      const yValues = ticks(yMin, yMax, 5);
      xValues.forEach(x => { chart.append(svg('line', { x1:X(x), y1:top, x2:X(x), y2:bottom, stroke:'#e2e8f1' }), svg('text', { x:X(x), y:height-15, 'text-anchor':'middle', fill:'#62748c', 'font-size':13 }, variant === 'trigonometry' ? piLabel(x) : number(x))); });
      yValues.forEach(y => { chart.append(svg('line', { x1:left, y1:Y(y), x2:right, y2:Y(y), stroke:'#e2e8f1' }), svg('text', { x:left-9, y:Y(y)+4, 'text-anchor':'end', fill:'#62748c', 'font-size':13 }, number(y))); });
      const zeroX = Math.max(left, Math.min(right, X(0))), zeroY = Math.max(top, Math.min(bottom, Y(0)));
      chart.append(svg('line', { x1:left, y1:zeroY, x2:right, y2:zeroY, stroke:'#8a9bb4', 'stroke-width':1.5 }), svg('line', { x1:zeroX, y1:top, x2:zeroX, y2:bottom, stroke:'#8a9bb4', 'stroke-width':1.5 }), svg('text', { x:right, y:height-1, 'text-anchor':'end', fill:'#425872', 'font-size':14 }, variant === 'sequence' ? 'n' : variant === 'trigonometry' ? 'x (rad)' : 'x'), svg('text', { x:7,y:16,fill:'#425872','font-size':14 }, variant === 'sequence' ? 'uₙ' : 'y'));
      const drawing = svg('g', { 'clip-path':`url(#${id}-clip)` });
      function paths(segments, color = BLUE, dashed = false) { segments.forEach(points => { const d = points.map(([x,y],i) => `${i ? 'L':'M'}${X(x).toFixed(2)},${Y(y).toFixed(2)}`).join(' '); drawing.append(svg('path', { d, fill:'none', stroke:color, 'stroke-width':2.75, ...(dashed ? {'stroke-dasharray':'6 4'} : {}) })); }); }
      function dot(x, y, color = BLUE, label = '') {
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < xMin || x > xMax || y < yMin || y > yMax) return;
        drawing.append(svg('circle', { cx:X(x), cy:Y(y), r:5, fill:color, stroke:'#fff','stroke-width':2 }));
        if (label) drawing.append(svg('text', { x:Math.min(right-20,X(x)+9),y:Math.max(top+16,Y(y)-9),fill:color,'font-size':15,'font-weight':600 },label));
      }
      if (variant === 'conics') {
        if (p.shape === 'circle' || p.shape === 'ellipse') {
          const a = p.a, b = p.shape === 'circle' ? p.a : p.b;
          paths([Array.from({length:241}, (_,i) => [a*Math.cos(i*Math.PI/120),b*Math.sin(i*Math.PI/120)])]);
          drawing.append(svg('line',{x1:X(0),y1:Y(0),x2:X(a),y2:Y(0),stroke:ORANGE,'stroke-width':3})); dot(0,0,GREEN,'O'); dot(a,0,ORANGE,p.shape === 'circle' ? 'r' : 'a');
          if (p.shape === 'ellipse') { dot(0,b,ORANGE,'b'); const c=result.focalDistance; dot(a>=b ? c:0,a>=b ? 0:c,GREEN,'F'); dot(a>=b ? -c:0,a>=b ? 0:-c,GREEN); }
        } else {
          [-1,1].forEach(sign => paths([Array.from({length:241},(_,i)=>{const t=-2.4+i*.02;return[sign*p.a*Math.cosh(t),p.b*Math.sinh(t)];})]));
          paths([[[xMin,p.b/p.a*xMin],[xMax,p.b/p.a*xMax]],[[xMin,-p.b/p.a*xMin],[xMax,-p.b/p.a*xMax]]], '#9aaac0',true); dot(-p.a,0,ORANGE); dot(p.a,0,ORANGE);
        }
      } else if (variant === 'sequence') {
        for (let n=0;n<=10;n++) { const y=evaluate(variant,p,n); drawing.append(svg('line',{x1:X(n),y1:Y(0),x2:X(n),y2:Y(y),stroke:'#bdcfee','stroke-width':2})); dot(n,y,n===p.x?ORANGE:BLUE); }
      } else {
        paths(sampleCurve(variant,p,xMin,xMax));
        if (variant === 'system') { paths([[[xMin,-xMin+2],[xMax,-xMax+2]]],GREEN); if(result.intersection)dot(...result.intersection,ORANGE,'S'); }
        if (variant === 'quadratic' && result.vertex) { dot(...result.vertex,GREEN,'S'); if(Array.isArray(result.roots))result.roots.forEach(x=>dot(x,0,ORANGE)); }
        if (Number.isFinite(result.y) && p.x>=xMin&&p.x<=xMax&&result.y>=yMin&&result.y<=yMax) {
          drawing.append(svg('path',{d:`M${zeroX},${Y(result.y)}H${X(p.x)}V${zeroY}`,fill:'none',stroke:BLUE,'stroke-width':1.5,'stroke-dasharray':'4 4'})); dot(p.x,result.y,BLUE,'A');
        }
      }
      chart.append(drawing); canvas.replaceChildren(chart);
      valueTable.replaceChildren();
      if (variant !== 'conics') {
        const table = html('table'); table.setAttribute('aria-label', variant==='sequence'?'Valeurs de la suite':'Valeurs et points de la courbe');
        const xRow=html('tr'), yRow=html('tr'); const xHead=html('th','',variant==='sequence'?'n':'x'), yHead=html('th','','f(x)'); if(variant==='sequence')yHead.textContent='uₙ'; xHead.scope='row';yHead.scope='row';xRow.append(xHead);yRow.append(yHead);
        const xs=variant==='sequence'?[0,1,2,3,4]:variant==='trigonometry'?[-Math.PI,-Math.PI/2,0,Math.PI/2,Math.PI]:[-2,-1,0,1,2];
        xs.forEach(x=>{const td=html('td'), pick=html('button','visual-table-point',variant==='trigonometry'?piLabel(x):number(x)); pick.type='button';pick.setAttribute('aria-label',`Placer le point pour ${variant==='sequence'?'n':'x'} = ${number(x)}`);pick.addEventListener('click',()=>{p.x=x;draw();});td.append(pick);xRow.append(td);const value=evaluate(variant,p,x);yRow.append(html('td','',Number.isFinite(value)?number(value):'—'));});
        const tbody=html('tbody');tbody.append(xRow,yRow);table.append(tbody);valueTable.append(table);
      }
    }
    renderControls(); draw();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(draw);
    if (typeof ResizeObserver === 'function') {
      let previousWidth = 0; const observer = new ResizeObserver(entries => { const width = Math.round(entries[0].contentRect.width); if (width && width !== previousWidth) { previousWidth = width; draw(); } if (!box.isConnected) observer.disconnect(); });
      if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(box.isConnected)observer.observe(canvas);});
    }
    return box;
  }
  function describe(key) {
    const saved=states.get(key);
    if(!saved)return root.GymPhysicsVisuals?.describe(key)||'';
    const result=compute(saved.variant,saved.params);
    return `${saved.title}. ${result.formula}. ${result.domain ? `Domaine : ${result.domain}. `:''}${saved.variant!=='conics'?`Point sélectionné : x=${number(result.x)}, y=${number(result.y)}. `:''}${result.insight}`;
  }
  return {create,describe,evaluate,compute,sampleCurve,defaults,variants};
});
