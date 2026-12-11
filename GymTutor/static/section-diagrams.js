/* Small explanatory diagrams placed beside the lesson passage they illustrate. */
(function (root) {
  'use strict';
  const definitions = new Map();
  const C = Object.freeze({ ink: '#24344b', muted: '#52647c', blue: '#2925c9', green: '#14755f',
    orange: '#a65b12', purple: '#7845a5', red: '#b63e37', line: '#d8e2ee', light: '#f0f4fc' });
  let serial = 0;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function register(entries) {
    for (const [id, entry] of Object.entries(entries)) {
      if (definitions.has(id)) throw new Error(`Schémas déjà définis : ${id}`);
      definitions.set(id, entry);
    }
  }
  function addDiagrams(entries) {
    for (const [id, diagrams] of Object.entries(entries)) {
      const current = definitions.get(id) || {};
      definitions.set(id, { ...current, diagrams: [...(current.diagrams || []), ...diagrams] });
    }
  }
  function modelSectionFor(chapter) {
    return definitions.get(chapter.id)?.modelSection || chapter.visual?.section || null;
  }
  function definitionsFor(chapter, part) {
    const items = definitions.get(typeof chapter === 'string' ? chapter : chapter.id)?.diagrams || [];
    return part === undefined ? items : items.filter(item => item.section === (typeof part === 'string' ? part : part.title));
  }
  function drawing() {
    const parts = [];
    function add(tag, attributes, value) {
      parts.push(`<${tag} ${Object.entries(attributes).map(([key, item]) => `${key}="${escape(item)}"`).join(' ')}>${value === undefined ? '' : escape(value)}</${tag}>`);
    }
    const d = {
      C,
      text(x, y, value, color = C.ink, size = 18, anchor = 'middle') { add('text', { x, y, fill: color, 'font-size': size, 'text-anchor': anchor }, value); },
      words(x, y, values, color = C.ink, size = 18, anchor = 'middle') { values.forEach((value, i) => d.text(x, y + i * 24, value, color, size, anchor)); },
      line(x1, y1, x2, y2, color = C.muted, width = 2, dash = '') { add('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) }); },
      arrow(x1, y1, x2, y2, color = C.blue, width = 2) {
        d.line(x1, y1, x2, y2, color, width);
        const angle = Math.atan2(y2 - y1, x2 - x1), back = 10, side = 4;
        const bx = x2 - Math.cos(angle) * back, by = y2 - Math.sin(angle) * back;
        d.path(`M${x2} ${y2} L${bx + Math.sin(angle) * side} ${by - Math.cos(angle) * side} L${bx - Math.sin(angle) * side} ${by + Math.cos(angle) * side} Z`, color, color, 1);
      },
      rect(x, y, width, height, fill = C.light, stroke = C.line, rx = 12) { add('rect', { x, y, width, height, rx, fill, stroke, 'stroke-width': 2 }); },
      circle(cx, cy, r, fill = C.blue, stroke = 'none') { add('circle', { cx, cy, r, fill, stroke, 'stroke-width': 2 }); },
      path(pathData, fill = 'none', stroke = C.blue, width = 2) { add('path', { d: pathData, fill, stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); },
      box(x, y, width, height, values, fill = C.light, color = C.ink) {
        d.rect(x, y, width, height, fill);
        d.words(x + width / 2, y + height / 2 - (values.length - 1) * 12 + 6, values, color);
      },
      dots(x, y, count, color = C.blue, columns = 4, gap = 20, r = 4) {
        for (let i = 0; i < count; i++) d.circle(x + (i % columns) * gap, y + Math.floor(i / columns) * gap, r, color);
      },
      get svg() { return parts.join(''); },
    };
    return d;
  }
  function render(chapterId, sectionTitle) {
    return definitionsFor(chapterId, sectionTitle).map(item => {
      const d = drawing(); item.draw(d);
      const uid = `section-diagram-${++serial}`, description = item.description || item.caption;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${item.height || 300}" role="img" aria-labelledby="${uid}-title ${uid}-desc"><title id="${uid}-title">${escape(item.title)}</title><desc id="${uid}-desc">${escape(description)}</desc><g font-family="system-ui, sans-serif">${d.svg}</g></svg>`;
      return { title: item.title, caption: item.caption, description, section: item.section, svg };
    });
  }
  function createFor(chapter, part) {
    return render(chapter.id, part.title).map(item => {
      const figure = document.createElement('figure'); figure.className = 'lesson-diagram';
      figure.dataset.diagramSection = part.title;
      const heading = document.createElement('h4'); heading.className = 'lesson-diagram-title'; heading.textContent = item.title;
      const canvas = document.createElement('div'); canvas.className = 'lesson-diagram-canvas'; canvas.innerHTML = item.svg;
      canvas.tabIndex = 0; canvas.setAttribute('role', 'region'); canvas.setAttribute('aria-label', `${item.title} — schéma défilant`);
      const hint = document.createElement('p'); hint.className = 'lesson-diagram-hint'; hint.textContent = 'Sur petit écran, fais glisser le schéma pour tout voir.';
      const caption = document.createElement('figcaption'); caption.textContent = item.caption;
      figure.append(heading, hint, canvas, caption); return figure;
    });
  }
  function describe(chapter) {
    return definitionsFor(chapter).map(item => `${item.section} : ${item.title}. ${item.description || item.caption}`).join('\n');
  }
  root.GymSectionDiagrams = { register, addDiagrams, modelSectionFor, definitionsFor, render, createFor, describe,
    get chapterIds() { return [...definitions.keys()]; } };
})(globalThis);
