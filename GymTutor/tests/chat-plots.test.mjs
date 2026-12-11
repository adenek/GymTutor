import test from 'node:test';
import assert from 'node:assert/strict';
import '../static/chat-plots.js';

const api = globalThis.GymChatPlots;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);
function functionPlot(expression, extra = {}) { return api.normalizePlot({ curves: [{ expression }], ...extra }); }

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.className = ''; this.textContent = ''; }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
}
function nodes(element) { return [element, ...element.children.flatMap(nodes)]; }
function withDocument(callback) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new Element(tag), createElementNS: (namespace, tag) => new Element(tag) };
  try { return callback(); } finally { globalThis.document = previous; }
}
function block(spec) { return '```plot\n' + JSON.stringify(spec) + '\n```'; }

test('chat plots: parser respects arithmetic precedence, negative exponents and right-associative powers', () => {
  close(api.compileExpression('-x^2 + 3*x - 1')(2), 1);
  close(api.compileExpression('2^3^2')(0), 512);
  close(api.compileExpression('x^-2')(2), .25);
  close(api.compileExpression('(-x)^2')(2), 4);
  close(api.compileExpression('.5 + 2e-2 + 1E2')(0), 100.52);
  close(api.compileExpression('−2×x ÷ 4')(3), -1.5);
});

test('chat plots: constants and advertised real functions use radians, ln and decimal log', () => {
  for (const [expression, value] of [['sin(pi/2)', 1], ['cos(π)', -1], ['tan(pi/4)', 1], ['sqrt(9)', 3], ['abs(-3)', 3],
    ['exp(ln(5))', 5], ['ln(e)', 1], ['log(100)', 2], ['asin(1)', Math.PI / 2], ['acos(0)', Math.PI / 2], ['atan(1)', Math.PI / 4]]) {
    close(api.compileExpression(expression)(0), value);
  }
  close(api.compileExpression('3*cos(t)', 't')(0), 3);
});

test('chat plots: undefined real values remain gaps', () => {
  for (const [expression, value] of [['1/x', 0], ['sqrt(x)', -1], ['ln(x)', 0], ['tan(x)', Math.PI / 2], ['exp(x)', 1000], ['(-1)^.5', 0]]) {
    assert.ok(Number.isNaN(api.compileExpression(expression)(value)), expression);
  }
});

test('chat plots: expressions cannot execute code, access properties, call arbitrary names or exhaust the parser', () => {
  for (const expression of ['globalThis.alert(1)', 'constructor(1)', 'x.constructor', 'sin.constructor(1)', 'fetch(x)',
    'x;alert(1)', '<svg onload=alert(1)>', '[1][0]', 'x=2', 'Math.sin(x)', 'x ? 1 : 0', 'x/*test*/', '2x', 'sin x', 'sqrt()',
    '1e9999', '('.repeat(30) + 'x' + ')'.repeat(30), 'x'.repeat(257), 'x+'.repeat(100) + 'x']) {
    assert.throws(() => api.compileExpression(expression), undefined, expression);
  }
  assert.throws(() => api.compileExpression('t', 'x'));
  assert.throws(() => api.compileExpression('x', 'globalThis'));
});

test('chat plots: schema validates ranges, bounds, counts, expression type and finite point coordinates', () => {
  for (const spec of [null, [], {}, { curves: [] }, { curves: Array.from({ length: 5 }, () => ({ expression: 'x' })) },
    { curves: [{ expression: 5 }] }, { curves: [{ expression: 'x', x: 't', y: 't' }] },
    { curves: [{ expression: 'x' }], xRange: [1, 1] }, { curves: [{ expression: 'x' }], yRange: [2, -2] },
    { curves: [{ expression: 'x' }], xRange: ['-5', '5'] }, { curves: [{ expression: 'x' }], xRange: [0, Infinity] },
    { curves: [{ expression: 'x' }], xRange: [-1e10, 1] }, { curves: [{ expression: 'x' }], points: [{ x: 0, y: NaN }] },
    { curves: [{ expression: 'x' }], points: Array.from({ length: 25 }, () => ({ x: 0, y: 0 })) },
    { curves: [{ expression: 'x' }], equalScale: 'yes' }]) assert.throws(() => api.normalizePlot(spec));
  assert.deepEqual(functionPlot('x').xRange, [-5, 5]);
  assert.equal(functionPlot('x').equalScale, false);
});

test('chat plots: sampled parabola and square root retain their correct domain and values', () => {
  const parabola = functionPlot('x^2'), samples = api.sampleCurve(parabola.curves[0], parabola.xRange, parabola.yRange);
  assert.equal(samples.length, 1);
  assert.ok(samples[0].some(([x, y]) => x === 0 && y === 0));
  for (const [x, y] of samples[0]) close(y, x * x);
  const root = functionPlot('sqrt(x)'), real = api.sampleCurve(root.curves[0], root.xRange, root.yRange);
  assert.equal(real.length, 1);
  assert.ok(real[0].every(([x]) => x >= 0));
});

test('chat plots: inverse curves never join across sampled or unsampled vertical poles', () => {
  for (const pole of [0, .03, -.1234567]) {
    const plot = functionPlot(`1/(x-(${pole}))`), segments = api.sampleCurve(plot.curves[0], plot.xRange, plot.yRange);
    assert.equal(segments.length, 2);
    for (const segment of segments) assert.ok(segment.every(([x]) => x < pole) || segment.every(([x]) => x > pole));
  }
  const largeWindow = functionPlot('1/(x-.03)', { yRange: [-1e8, 1e8] });
  for (const segment of api.sampleCurve(largeWindow.curves[0], largeWindow.xRange, largeWindow.yRange)) {
    assert.ok(segment.every(([x]) => x < .03) || segment.every(([x]) => x > .03));
  }
});

test('chat plots: tangent branches are separate even when their poles fall between samples', () => {
  const plot = functionPlot('tan(x)', { xRange: [-Math.PI, Math.PI] });
  const segments = api.sampleCurve(plot.curves[0], plot.xRange, plot.yRange);
  assert.equal(segments.length, 3);
  for (const segment of segments) assert.equal(new Set(segment.map(([x]) => Math.floor((x + Math.PI / 2) / Math.PI))).size, 1);
});

test('chat plots: parametric ellipses and circles keep both coordinates and their parameter interval', () => {
  const plot = api.normalizePlot({ curves: [{ x: '3*cos(t)', y: '2*sin(t)', tRange: [0, 2 * Math.PI] }] });
  assert.equal(plot.equalScale, true);
  const segments = api.sampleCurve(plot.curves[0], plot.xRange, plot.yRange);
  assert.equal(segments.length, 1);
  for (const [x, y] of segments[0]) close(x * x / 9 + y * y / 4, 1);
  assert.throws(() => api.normalizePlot({ curves: [{ x: 'cos(t)', y: 'sin(t)', tRange: [2, 1] }] }));
});

test('chat plots: SVG is accessible, labels points and distinguishes curves by stroke and dash', () => withDocument(() => {
  const chart = api.renderPlot({ title: 'Deux fonctions', curves: [{ expression: 'x^2', label: 'Carré' }, { expression: 'x', label: 'Droite' }],
    xRange: [-3, 3], yRange: [-2, 6], xLabel: 'Temps (s)', yLabel: 'Distance (m)', points: [{ x: 0, y: 0, label: 'O' }], caption: 'Comparer les intersections.' });
  const elements = nodes(chart), svg = elements.find(node => node.tag === 'svg'), paths = elements.filter(node => node.tag === 'path');
  assert.equal(svg.attributes.role, 'img');
  assert.ok(svg.attributes['aria-labelledby']);
  const description = elements.find(node => node.tag === 'desc').textContent;
  for (const phrase of ['x^2', 'Temps (s)', 'Distance (m)', 'O (0 ; 0)', 'Comparer les intersections.']) assert.ok(description.includes(phrase));
  assert.equal(paths.length, 2);
  assert.notEqual(paths[0].attributes.stroke, paths[1].attributes.stroke);
  assert.notEqual(paths[0].attributes['stroke-dasharray'], paths[1].attributes['stroke-dasharray']);
  assert.ok(elements.some(node => node.tag === 'circle'));
  const viewport = elements.find(node => node.className === 'chat-plot-viewport');
  assert.equal(viewport.attributes.tabindex, '0');
  assert.equal(viewport.attributes['aria-label'], 'Graphique défilant : Deux fonctions');
}));

test('chat plots: clipping preserves a steep constant line and never emits invalid or enormous SVG coordinates', () => withDocument(() => {
  for (const expression of ['2', '100000*x', 'exp(700)*x', '1/x']) {
    const chart = api.renderPlot({ curves: [{ expression }] });
    for (const element of nodes(chart).filter(node => node.tag === 'path')) {
      assert.doesNotMatch(element.attributes.d, /NaN|Infinity|undefined/);
      for (const coordinate of element.attributes.d.match(/-?\d+(?:\.\d+)?/g) || []) assert.ok(Math.abs(Number(coordinate)) <= 640);
    }
  }
  const constant = nodes(api.renderPlot({ curves: [{ expression: '2' }] })).find(node => node.tag === 'path');
  assert.match(constant.attributes.d, /^M68\.00,121\.40L/);
}));

test('chat plots: circles use the same pixel scale on both axes with equalScale', () => withDocument(() => {
  const chart = api.renderPlot({ xRange: [-4, 4], yRange: [-4, 4], curves: [{ x: '3*cos(t)', y: '3*sin(t)' }] });
  const rectangles = nodes(chart).filter(node => node.tag === 'rect');
  for (const rectangle of rectangles) close(Number(rectangle.attributes.width), Number(rectangle.attributes.height));
  const path = nodes(chart).find(node => node.tag === 'path').attributes.d;
  const coordinates = [...path.matchAll(/[ML](-?\d+\.\d+),(-?\d+\.\d+)/g)].map(match => [Number(match[1]), Number(match[2])]);
  const xs = coordinates.map(point => point[0]), ys = coordinates.map(point => point[1]);
  close(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}));

test('chat plots: mixed messages preserve prose and call the existing math text renderer', () => withDocument(() => {
  const called = [], message = 'Avant \\(x^2\\).\n' + block({ curves: [{ expression: 'x^2' }] }) + '\nAprès.';
  const content = api.renderTutorContent(message, text => { called.push(text); const node = new Element('p'); node.textContent = text; return node; });
  assert.equal(content.className, 'tutor-content');
  assert.deepEqual(called, ['Avant \\(x^2\\).\n', '\nAprès.']);
  assert.deepEqual(content.children.map(node => node.tag), ['p', 'figure', 'p']);
  assert.equal(api.parseContent('sans graphique').length, 1);
}));

test('chat plots: invalid or oversized blocks show a readable safe fallback without swallowing prose', () => withDocument(() => {
  const bad = '```plot\n{"curves":\n```', message = 'Avant\n' + bad + '\nAprès';
  const content = api.renderTutorContent(message), elements = nodes(content);
  assert.ok(elements.some(node => node.className === 'chat-plot-error'));
  assert.equal(elements.find(node => node.tag === 'pre').textContent, bad);
  assert.ok(elements.some(node => node.textContent === '\nAprès'));
  const oversized = api.renderTutorContent('```plot\n' + ' '.repeat(16001) + '\n```');
  assert.ok(nodes(oversized).some(node => node.textContent.includes('trop longues')));
  const unclosed = '```plot\n{"curves":';
  assert.equal(api.renderTutorContent(unclosed).children[0].textContent, unclosed);
}));

test('chat plots: labels are always text and plot count is bounded', () => withDocument(() => {
  const payload = '<img src=x onerror=alert(1)>', spec = { title: payload, curves: [{ expression: 'x', label: payload }], points: [{ x: 0, y: 0, label: payload }], caption: payload };
  const content = api.renderTutorContent([block(spec), block(spec), block(spec)].join('\n'));
  const elements = nodes(content);
  assert.equal(elements.filter(node => node.tag === 'figure').length, 2);
  assert.equal(elements.filter(node => node.className === 'chat-plot-error').length, 1);
  assert.ok(elements.some(node => node.textContent === payload));
  assert.ok(elements.every(node => !['img', 'script', 'foreignObject'].includes(node.tag)));
  for (const element of elements) for (const [name, value] of Object.entries(element.attributes)) {
    assert.ok(!/^on/i.test(name));
    if (name !== 'aria-label') assert.ok(!value.includes(payload));
  }
}));

test('chat plots: wholly out-of-window functions explain why their graph is empty', () => withDocument(() => {
  const chart = api.renderPlot({ curves: [{ expression: '100' }] });
  assert.ok(nodes(chart).some(node => node.textContent.includes('Aucune portion de courbe')));
}));
