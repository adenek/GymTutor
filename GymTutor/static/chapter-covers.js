/* Original abstract chapter covers: deterministic geometry, local SVG, no external assets. */
(function (root) {
  'use strict';
  const palettes = {
    math: ['#ff4c45', '#2925e9', '#b8b2ff', '#ffbdcc', '#fff1ed'],
    physics: ['#2925e9', '#b9ecf0', '#f9e96c', '#ff6358', '#b8b2ff'],
    chemistry: ['#ff6655', '#3326e9', '#e9f28f', '#ffc3d5', '#fff0d6'],
    biology: ['#dbe77a', '#246d51', '#5943e8', '#f7b2c8', '#edf5c7'],
    'czech-literature': ['#b8acfa', '#2925e9', '#ff4c45', '#ffd5e4', '#eee7ff'],
  };
  const groups = {
    fractions: ['m-nombres', 'm-proportions'],
    stairs: ['m-puissances', 'm-exp-log', 'm-suites'],
    blocks: ['m-expressions', 'm-equations', 'm-logique', 'm-inequations', 'm-equations-domaines'],
    geometry: ['m-geometrie-plane', 'm-constructions', 'm-coniques'],
    solids: ['m-solides', 'm-espace'],
    curves: ['m-quadratique', 'm-fonctions', 'm-fonctions-quadratiques', 'm-fonctions-rationnelles'],
    vectors: ['m-vecteurs'],
    tiles: ['m-donnees', 'm-combinatoire', 'm-probabilites', 'm-statistiques', 'c-periodique', 'p-mesures', 'p-materiaux'],
    waves: ['m-trigonometrie', 'p-son-lumiere', 'p-ondes', 'p-optique'],
    orbits: ['p-terre-univers', 'p-gravitation', 'p-microscopique', 'c-atome', 'c-mole'],
    forces: ['p-mouvement', 'p-forces', 'p-energie', 'p-cinematique', 'p-dynamique', 'p-conservation'],
    circuits: ['p-circuits', 'p-electrostatique', 'p-courant', 'p-induction', 'p-alternatif', 'b-regulation'],
    molecules: ['c-liaisons', 'c-reactions', 'c-redox', 'c-organique', 'c-biochimie'],
    cells: ['c-matiere', 'c-solutions', 'c-acides-bases', 'b-cellules', 'b-microorganismes', 'b-corps', 'b-metabolisme', 'p-fluides', 'p-chaleur', 'p-thermodynamique'],
    leaves: ['b-plantes', 'b-animaux', 'b-ecologie', 'b-evolution'],
    dna: ['b-division', 'b-genetique', 'b-reproduction'],
    pages: ['l-lire', 'l-moyen-age', 'l-renouveau', 'l-realisme', 'l-samizdat'],
    quotation: ['l-genres', 'l-poesie', 'l-humanisme-baroque', 'l-romantisme', 'l-modernites', 'l-entre-deux-guerres', 'l-memoire'],
  };
  const motifs = new Map(Object.entries(groups).flatMap(([motif, ids]) => ids.map(id => [id, motif])));
  const n = value => Math.round(value * 100) / 100;
  const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
  const circle = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
  const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
  function hash(value) {
    let result = 2166136261;
    for (const char of value) { result ^= char.charCodeAt(0); result = Math.imul(result, 16777619); }
    return result >>> 0;
  }
  function random(seed) {
    let state = seed;
    return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  }
  function chapterId(chapter) { return String(typeof chapter === 'string' ? chapter : chapter?.id || 'chapter'); }
  function motifFor(chapter) {
    const id = chapterId(chapter);
    return motifs.get(id) || ({ m: 'geometry', p: 'waves', c: 'molecules', b: 'leaves', l: 'pages' })[id[0]] || 'geometry';
  }
  function drawMotif(motif, p, rand, stripe) {
    const [bg, a, b, c, paper] = p;
    let s = '';
    switch (motif) {
      case 'fractions': {
        s = circle(0, 0, 184, a) + path('M0 0V-184A184 184 0 0 1 184 0Z', c) + path('M0 0H184A184 184 0 0 1 0 184Z', b);
        s += circle(0, 0, 71, bg);
        for (let i = 0; i < 7; i++) s += rect(-230 + i * 64, -240, 52, 48, i < 4 ? paper : b);
        s += group('rotate(-18)', rect(-245, 185, 490, 38, paper) + rect(-245, 235, 320, 15, a));
        break;
      }
      case 'stairs': {
        for (let i = 0; i < 6; i++) {
          const x = -230 + i * 69, h = 70 + i * 42;
          s += rect(x + 24, 150 - h + 24, 65, h, a) + rect(x, 150 - h, 65, h, i % 2 ? c : b);
        }
        s += path('M-235 -190H185L245 -250H-175Z', paper) + circle(245, -190, 45, a);
        break;
      }
      case 'blocks': {
        for (let i = 0; i < 4; i++) {
          const width = 300 + Math.floor(rand() * 110), y = -180 + i * 99;
          let bar = rect(-width / 2 + 20, y + 22, width, 65, a) + rect(-width / 2, y, width, 65, i % 2 ? b : paper);
          for (let k = 0; k < 4; k++) bar += circle(-width / 2 + 47 + k * (width - 88) / 3, y + 32, 21, i % 2 ? c : a);
          s += group(`translate(${i % 2 ? 40 : -20} 0)`, bar);
        }
        break;
      }
      case 'geometry': {
        s = path('M-240 185L15 -225L245 185Z', a) + path('M-205 145L15 -195L210 145Z', b);
        s += circle(30, 3, 125, 'none', `stroke="${c}" stroke-width="34"`);
        s += group('rotate(28)', rect(-260, -22, 530, 34, paper)) + circle(-190, -170, 55, c);
        break;
      }
      case 'solids': {
        s = path('M-155 -115L-45 -205L195 -205L85 -115Z', paper) + path('M85 -115L195 -205V65L85 155Z', a) + rect(-155, -115, 240, 270, c);
        for (let i = 0; i < 5; i++) s += rect(-155, -88 + i * 47, 240, 17, b);
        s += path('M-65 -25L10 -85L110 -85L35 -25Z', b) + path('M35 -25L110 -85V25L35 85Z', paper) + rect(-65, -25, 100, 110, a);
        break;
      }
      case 'curves': {
        const bend = n(90 + rand() * 70);
        const d = `M-280 150C-175 150 -180 -${bend} -65 -${bend}S95 175 190 45S240 -170 310 -170`;
        s = path(d, 'none', `stroke="${a}" stroke-width="94" stroke-linecap="round" transform="translate(24 28)"`);
        s += path(d, 'none', `stroke="${c}" stroke-width="76" stroke-linecap="round"`);
        s += path(d, 'none', `stroke="${b}" stroke-width="16" stroke-linecap="round"`);
        s += circle(-190, -180, 51, paper) + rect(155, 150, 100, 62, b);
        break;
      }
      case 'vectors': {
        const arrow = color => path('M-240 -26H80V-105L245 0L80 105V26H-240Z', color);
        s = group('rotate(-37) translate(20 30)', arrow(a)) + group('rotate(-37)', arrow(paper));
        s += group('rotate(27) translate(-10 95) scale(.8)', arrow(c));
        s += group('rotate(-3) translate(100 -130) scale(.5)', arrow(b));
        break;
      }
      case 'tiles': {
        const size = 68 + Math.floor(rand() * 13);
        for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
          const xx = -225 + x * 88, yy = -222 + y * 88, color = [a, b, c, paper][(x + y + Math.floor(rand() * 4)) % 4];
          s += rand() > .44 ? rect(xx, yy, size, size, color) : circle(xx + size / 2, yy + size / 2, size / 2, color);
        }
        s += group('rotate(-15)', rect(-310, -17, 620, 25, paper));
        break;
      }
      case 'waves': {
        for (let i = 0; i < 6; i++) {
          const y = -205 + i * 78;
          s += path(`M-300 ${y}Q-225 ${y - 105} -150 ${y}T0 ${y}T150 ${y}T300 ${y}`, 'none', `stroke="${[a, c, paper][i % 3]}" stroke-width="28"`);
        }
        s += circle(225, -170, 56, b) + circle(-245, 178, 45, b);
        break;
      }
      case 'orbits': {
        s = circle(0, 0, 144, a) + path('M0 -144A144 144 0 0 1 0 144Z', c);
        s += ellipse(0, 0, 265, 82, 'none', `stroke="${paper}" stroke-width="27" transform="rotate(-28)"`);
        s += ellipse(0, 0, 95, 235, 'none', `stroke="${b}" stroke-width="20" transform="rotate(-28)"`);
        s += circle(-220, 105, 43, c) + circle(123, 194, 31, paper) + circle(174, -143, 28, b);
        break;
      }
      case 'forces': {
        for (let i = 0; i < 4; i++) s += path(`M${-290 + i * 45} ${-200 + i * 110}H${75 + i * 20}V${-240 + i * 110}L${225 + i * 20} ${-165 + i * 110}L${75 + i * 20} ${-90 + i * 110}V${-130 + i * 110}H${-290 + i * 45}Z`, [a, b, paper, c][i]);
        s += circle(-220, 150, 52, a);
        break;
      }
      case 'circuits': {
        s = path('M-265 -140H100V-215H250V30H-70V190H265', 'none', `stroke="${a}" stroke-width="63" stroke-linejoin="round" transform="translate(22 22)"`);
        s += path('M-265 -140H100V-215H250V30H-70V190H265', 'none', `stroke="${c}" stroke-width="47" stroke-linejoin="round"`);
        s += path('M-220 80H65V-70H200', 'none', `stroke="${paper}" stroke-width="21"`);
        [[-265, -140], [250, 30], [-70, 190], [-220, 80], [65, -70]].forEach(([x, y], i) => { s += circle(x, y, 35, i % 2 ? b : paper); });
        break;
      }
      case 'molecules': {
        const points = [[-205, 50], [-65, -145], [150, -95], [215, 125], [-15, 180]];
        const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + 'Z';
        s = path(d, 'none', `stroke="${a}" stroke-width="31" transform="translate(19 22)"`) + path(d, 'none', `stroke="${paper}" stroke-width="24"`);
        points.forEach(([x, y], i) => { const r = 55 + i % 3 * 12; s += circle(x + 15, y + 19, r, a) + circle(x, y, r, [b, c, paper][i % 3]) + circle(x - r / 4, y - r / 4, r / 4, paper, 'opacity=".5"'); });
        break;
      }
      case 'cells': {
        s = ellipse(24, 22, 245, 185, a, 'transform="rotate(-22)"') + ellipse(0, 0, 245, 185, c, 'transform="rotate(-22)"');
        s += ellipse(0, 0, 190, 132, b, 'transform="rotate(-22)"') + circle(25, -10, 78, a) + circle(9, -23, 33, paper);
        for (let i = 0; i < 6; i++) { const angle = i * Math.PI / 3; s += ellipse(Math.cos(angle) * 157, Math.sin(angle) * 93, 30, 15, paper, `transform="rotate(${i * 21})"`); }
        break;
      }
      case 'leaves': {
        for (let i = 0; i < 6; i++) {
          const leaf = path('M0 30C-170 -25 -160 -160 0 -222C160 -160 170 -25 0 30Z', [a, b, c][i % 3]);
          s += group(`rotate(${i * 60})`, leaf + path('M0 25V-175', 'none', `stroke="${paper}" stroke-width="10"`));
        }
        s += circle(0, 0, 48, paper);
        break;
      }
      case 'dna': {
        const left = 'M-115 -250C185 -145 -185 90 115 250', right = 'M115 -250C-185 -145 185 90 -115 250';
        for (let i = 0; i < 9; i++) { const y = -220 + i * 55, x = Math.cos((y + 250) / 500 * Math.PI * 2) * 110; s += path(`M${n(-x)} ${y}H${n(x)}`, 'none', `stroke="${i % 2 ? paper : b}" stroke-width="22"`); }
        s += path(left, 'none', `stroke="${a}" stroke-width="38" stroke-linecap="round"`) + path(right, 'none', `stroke="${c}" stroke-width="38" stroke-linecap="round"`);
        break;
      }
      case 'pages': {
        for (let i = 4; i >= 0; i--) s += group(`translate(${i * 19} ${i * 15})`, path('M-220 -160L-25 -205L205 -130V200L-25 125L-220 165Z', i % 2 ? b : a));
        s += path('M-220 -160L-25 -205L205 -130V200L-25 125L-220 165Z', c) + path('M-25 -205V125L205 200V-130Z', paper);
        for (let i = 0; i < 6; i++) s += path(`M0 ${-150 + i * 49}L165 ${-96 + i * 49}`, 'none', `stroke="${i % 2 ? b : a}" stroke-width="14"`);
        s += path('M145 -149L205 -130V-62Z', b);
        break;
      }
      case 'quotation': {
        const quote = color => circle(0, -55, 96, color) + path('M-15 -25H90C85 100 30 180 -82 202L-96 151C-25 119 -10 78 -15 -25Z', color);
        s = group('translate(-130 -20) rotate(12)', quote(a)) + group('translate(115 15) rotate(12)', quote(paper));
        s += group('rotate(-19)', rect(-260, -240, 330, 27, b) + rect(15, 215, 270, 37, c));
        break;
      }
    }
    return s + group('rotate(-32)', rect(-300, 235, 600, 28, stripe));
  }
  function render(chapter, subject) {
    const id = chapterId(chapter), seed = hash(id), rand = random(seed), motif = motifFor(chapter);
    const inferred = ({ m: 'math', p: 'physics', c: 'chemistry', b: 'biology', l: 'czech-literature' })[id[0]];
    const p = palettes[typeof subject === 'string' ? subject : subject?.subject] || palettes[inferred] || palettes.math;
    const [bg, a, b, c, paper] = p, uid = 'cover-' + id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const angle = Math.round(rand() * 34 - 17), x = n(1030 + rand() * 100), y = n(205 + rand() * 70), scale = n(.86 + rand() * .24);
    const stripe = `url(#${uid}-stripes)`;
    let art = rect(0, 0, 1400, 520, bg);
    art += circle(340 + rand() * 130, -110, 340, a) + circle(440, -84, 267, b);
    art += group(`rotate(${-27 + Math.round(rand() * 12)} 700 260)`, rect(-180, 142, 1750, 108, c) + rect(-180, 170, 1750, 52, stripe));
    art += group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`, drawMotif(motif, p, rand, stripe));
    art += group(`translate(190 45) rotate(${angle - 27}) scale(.46)`, drawMotif(motif, [bg, b, a, paper, c], rand, stripe));
    art += path('M-80 440L450 -70', 'none', `stroke="${paper}" stroke-width="12"`) + path('M785 590L1525 -45', 'none', `stroke="${c}" stroke-width="15"`);
    for (let i = 0; i < 15; i++) {
      const xx = n(rand() * 1440 - 20), yy = n(rand() * 540 - 10), r = n(9 + rand() * 18), color = [a, b, c, paper][i % 4];
      art += i % 3 === 0 ? circle(xx, yy, r, color) : group(`translate(${xx} ${yy}) rotate(${Math.round(rand() * 180)})`, i % 3 === 1 ? rect(-r, -r, r * 2, r * 2, color) : path(`M0 ${-r}L${r} ${r}H${-r}Z`, color));
    }
    const defs = `<defs><pattern id="${uid}-stripes" width="43" height="43" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">${rect(0, 0, 17, 43, a)}</pattern><filter id="${uid}-grain" x="0%" y="0%" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" seed="${seed % 997}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 520" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false" data-cover-motif="${motif}">${defs}${art}${rect(0, 0, 1400, 520, paper, `filter="url(#${uid}-grain)" opacity=".26" style="mix-blend-mode:soft-light"`)}</svg>`;
  }
  root.GymChapterCovers = { render, motifFor };
})(globalThis);
