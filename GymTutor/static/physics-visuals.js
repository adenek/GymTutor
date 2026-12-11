/* Modèles et schémas de physique locaux : aucune dépendance, aucun appel réseau. */
(function (root) {
  'use strict';

  const DEFAULTS = {
    motion: { v: 4, t: 5 },
    forces: { F1: 6, F2: 4 },
    lever: { leftForce: 20, leftArm: 2, rightForce: 20, rightArm: 2 },
    pressure: { depth: 2, density: 1000 },
    energy: { h: 6 },
    thermal: { energy: 250 },
    circuit: { U: 12, R: 6 },
    wave: { amplitude: 1, wavelength: 4 },
    gas: { volume: 4 },
    optics: { objectDistance: 200 },
    atom: { upperN: 3, lowerN: 2 },
    induction: { Bstart: 0.1, Bend: 0.5, deltaTime: 0.2, turns: 50 }
  };
  const STATE = new Map();
  try { JSON.parse(root.sessionStorage?.getItem('gymtutor-physics-graphs-v2') || '[]').forEach(([key,value])=>STATE.set(key,value)); } catch { /* Session facultative. */ }
  const COLORS = { ink: '#20314b', muted: '#52647c', grid: '#dbe5ef', blue: '#2464c9',
    violet: '#8550bf', green: '#168268', red: '#c84f44', cyan: '#167f9b', orange: '#bb6a12' };
  let serial = 0;

  function positive(value, name) {
    if (!(value > 0)) throw new RangeError(name + ' doit être positif.');
  }

  function compute(variant, supplied) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, variant)) throw new RangeError('Modèle physique inconnu.');
    const p = Object.assign({}, DEFAULTS[variant], supplied || {});
    for (const key of Object.keys(DEFAULTS[variant])) {
      if (typeof p[key] !== 'number' || !Number.isFinite(p[key])) throw new TypeError('Paramètre numérique invalide : ' + key);
    }
    switch (variant) {
      case 'motion':
        return { v: p.v, t: p.t, x: p.v * p.t };
      case 'forces':
        if (p.F1 < 0 || p.F2 < 0) throw new RangeError('Les intensités des forces sont positives ou nulles.');
        return { F1: p.F1, F2: p.F2, resultant: p.F1 - p.F2 };
      case 'lever': {
        positive(p.leftArm, 'Le bras gauche'); positive(p.rightArm, 'Le bras droit');
        const leftMoment = p.leftForce * p.leftArm, rightMoment = p.rightForce * p.rightArm;
        return { leftMoment, rightMoment, netMoment: leftMoment - rightMoment,
          equilibrium: Math.abs(leftMoment - rightMoment) < 1e-10 };
      }
      case 'pressure':
        if (p.depth < 0) throw new RangeError('La profondeur est positive ou nulle.');
        positive(p.density, 'La masse volumique');
        return { pressure: p.density * 10 * p.depth, depth: p.depth, density: p.density, g: 10 };
      case 'energy': {
        if (p.h < 0 || p.h > 10) throw new RangeError('La hauteur est comprise entre 0 et 10 m.');
        const Ep = 10 * p.h, Ec = 100 - Ep;
        return { h: p.h, mass: 1, H: 10, g: 10, Ep, Ec, total: Ep + Ec, speed: Math.sqrt(2 * Ec) };
      }
      case 'thermal': {
        if (p.energy < 0 || p.energy > 750) throw new RangeError('L’énergie doit être comprise entre 0 et 750 kJ.');
        const startMelting = 1 * 2 * 20, endMelting = startMelting + 1 * 334;
        let temperature, phase, liquidFraction;
        if (p.energy < startMelting) {
          temperature = -20 + p.energy / 2; phase = 'glace'; liquidFraction = 0;
        } else if (p.energy < endMelting) {
          temperature = 0; phase = 'fusion : glace et eau'; liquidFraction = (p.energy - startMelting) / 334;
        } else {
          temperature = (p.energy - endMelting) / 4.18; phase = 'eau liquide'; liquidFraction = 1;
        }
        return { energy: p.energy, temperature, phase, liquidFraction, startMelting, endMelting,
          mass: 1, iceCapacity: 2, latentHeat: 334, waterCapacity: 4.18 };
      }
      case 'circuit':
        positive(p.R, 'La résistance');
        return { U: p.U, R: p.R, I: p.U / p.R, power: p.U * p.U / p.R };
      case 'wave':
        positive(p.wavelength, 'La longueur d’onde');
        if (p.amplitude < 0) throw new RangeError('L’amplitude est positive ou nulle.');
        return { amplitude: p.amplitude, wavelength: p.wavelength, speed: 8, frequency: 8 / p.wavelength };
      case 'gas':
        positive(p.volume, 'Le volume');
        return { volume: p.volume, pressure: 120 / p.volume, product: 120, temperature: 300 };
      case 'optics': {
        if (p.objectDistance <= 100) throw new RangeError('L’objet doit être au-delà du foyer de 100 mm.');
        const imageDistance = 100 * p.objectDistance / (p.objectDistance - 100);
        const magnification = -imageDistance / p.objectDistance;
        return { focalLength: 100, objectDistance: p.objectDistance, imageDistance,
          objectHeight: 40, imageHeight: 40 * magnification, magnification };
      }
      case 'atom': {
        if (!Number.isInteger(p.upperN) || !Number.isInteger(p.lowerN) || p.lowerN < 1 || p.upperN <= p.lowerN) {
          throw new RangeError('Une émission exige deux niveaux entiers : n initial > n final ≥ 1.');
        }
        const initialEnergy = -13.6 / p.upperN ** 2, finalEnergy = -13.6 / p.lowerN ** 2;
        const photonEnergy = initialEnergy - finalEnergy;
        return { upperN: p.upperN, lowerN: p.lowerN, initialEnergy, finalEnergy,
          photonEnergy, wavelength: 1240 / photonEnergy };
      }
      case 'induction': {
        positive(p.deltaTime, 'La durée'); positive(p.turns, 'Le nombre de spires');
        const area = 0.02, initialFlux = p.Bstart * area, finalFlux = p.Bend * area;
        return { area, turns: p.turns, Bstart: p.Bstart, Bend: p.Bend, deltaTime: p.deltaTime,
          initialFlux, finalFlux, deltaFlux: finalFlux - initialFlux,
          emf: -p.turns * (finalFlux - initialFlux) / p.deltaTime };
      }
      default: throw new RangeError('Modèle physique inconnu.');
    }
  }

  function fmt(value, digits) {
    if (Math.abs(value) < 1e-10) value = 0;
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits == null ? 2 : digits }).format(value);
  }
  function signed(value, digits) { return (value > 1e-10 ? '+' : '') + fmt(value, digits); }
  function escape(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function line(x1, y1, x2, y2, color, width, extra) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' +
      (color || COLORS.ink) + '" stroke-width="' + (width || 2) + '" ' + (extra || '') + '/>';
  }
  function text(x, y, value, extra) {
    return '<text x="' + x + '" y="' + y + '" fill="' + COLORS.ink + '" ' + (extra || '') + '>' + escape(value) + '</text>';
  }
  function circle(x, y, radius, color, extra) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="' + (color || COLORS.blue) + '" ' + (extra || '') + '/>';
  }
  function arrow(x1, y1, x2, y2, color, id, width) {
    if (Math.hypot(x2 - x1, y2 - y1) < 0.1) return circle(x1, y1, 3, color);
    return line(x1, y1, x2, y2, color, width || 3, 'marker-end="url(#' + id + ')"');
  }
  function path(points, color, width) {
    return '<polyline points="' + points.map(point => point.join(',')).join(' ') + '" fill="none" stroke="' + color +
      '" stroke-width="' + (width || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function dimension(x1, x2, y, label) {
    return line(x1, y, x2, y, COLORS.muted, 1.5) + line(x1, y - 5, x1, y + 5, COLORS.muted, 1.5) +
      line(x2, y - 5, x2, y + 5, COLORS.muted, 1.5) + text((x1 + x2) / 2, y + 23, label, 'text-anchor="middle"');
  }
  function graphAxes(options) {
    const { x, y, width, height, xTicks, yTicks, mapX, mapY, xLabel, yLabel } = options;
    let svg = '';
    for (const value of xTicks) {
      const xx = mapX(value);
      svg += line(xx, y, xx, y + height, COLORS.grid, 1) + text(xx, y + height + 24, fmt(value), 'text-anchor="middle"');
    }
    for (const value of yTicks) {
      const yy = mapY(value);
      svg += line(x, yy, x + width, yy, COLORS.grid, 1) + text(x - 10, yy + 5, fmt(value), 'text-anchor="end"');
    }
    svg += line(x, y, x, y + height, COLORS.muted, 2) + line(x, y + height, x + width, y + height, COLORS.muted, 2);
    svg += text(x, y - 12, yLabel) + text(x + width, y + height + 48, xLabel, 'text-anchor="end"');
    return svg;
  }

  const CONTROLS = {
    motion: [slider('v', 'Vitesse v (m/s)', -8, 8, 0.5), slider('t', 'Instant observé t (s)', 0, 10, 0.2)],
    forces: [slider('F1', 'Force vers la droite F₁ (N)', 0, 10, 1), slider('F2', 'Force vers la gauche F₂ (N)', 0, 10, 1)],
    lever: [slider('leftForce', 'Force gauche F₁ (N)', 5, 40, 5), slider('leftArm', 'Bras gauche a₁ (m)', 0.5, 3, 0.5),
      slider('rightForce', 'Force droite F₂ (N)', 5, 40, 5), slider('rightArm', 'Bras droit a₂ (m)', 0.5, 3, 0.5)],
    pressure: [slider('depth', 'Profondeur h (m)', 0, 5, 0.1), slider('density', 'Masse volumique ρ (kg/m³)', 500, 1500, 100)],
    energy: [slider('h', 'Hauteur h au-dessus du sol (m)', 0, 10, 0.1)],
    thermal: [slider('energy', 'Énergie reçue Q (kJ)', 0, 750, 5)],
    circuit: [slider('U', 'Tension U (V)', 0, 24, 1), slider('R', 'Résistance R (Ω)', 1, 20, 1)],
    wave: [slider('amplitude', 'Amplitude A (m)', 0.2, 2, 0.1), slider('wavelength', 'Longueur d’onde λ (m)', 1, 6, 0.2)],
    gas: [slider('volume', 'Volume V (L)', 1, 10, 0.1)],
    optics: [slider('objectDistance', 'Distance objet–lentille dₒ (mm)', 150, 400, 10)],
    atom: [
      { key: 'upperN', label: 'Niveau initial nᵢ', type: 'select', options: () => [2, 3, 4, 5, 6] },
      { key: 'lowerN', label: 'Niveau final n_f', type: 'select', options: p => Array.from({ length: p.upperN - 1 }, (_, i) => i + 1) }
    ],
    induction: [slider('Bstart', 'Champ initial Bᵢ (T)', -1, 1, 0.1), slider('Bend', 'Champ final B_f (T)', -1, 1, 0.1),
      slider('deltaTime', 'Durée Δt (s)', 0.1, 2, 0.1), slider('turns', 'Nombre de spires N', 1, 100, 1)]
  };
  function slider(key, label, min, max, step) { return { key, label, min, max, step, type: 'range' }; }

  function draw(variant, p, m, marker) {
    let svg = '', values = [], description = '';
    switch (variant) {
      case 'motion': {
        const mx = t => 75 + 46 * t, my = x => 150 - 1.25 * x;
        svg = graphAxes({ x: 75, y: 50, width: 460, height: 200, xTicks: [0, 2, 4, 6, 8, 10],
          yTicks: [-80, -40, 0, 40, 80], mapX: mx, mapY: my, xLabel: 't (s)', yLabel: 'Position x (m)' });
        svg += line(75, my(0), 535, my(0), COLORS.muted, 1.5) + path([[mx(0), my(0)], [mx(10), my(p.v * 10)]], COLORS.blue);
        svg += line(mx(p.t), my(m.x), mx(p.t), 250, COLORS.violet, 1.5, 'stroke-dasharray="4 4"') +
          circle(mx(p.t), my(m.x), 6, COLORS.violet) + text(330, 25, 'x₀ = 0 ; vitesse constante', 'text-anchor="middle"');
        values = ['x = ' + fmt(m.x) + ' m', 'v = ' + signed(p.v) + ' m/s', 't = ' + fmt(p.t) + ' s'];
        description = 'Position en fonction du temps. La pente de la droite est la vitesse signée. ' + values.join(' ; ');
        break;
      }
      case 'forces': {
        svg = '<rect x="265" y="85" width="70" height="105" rx="12" fill="#e8eef7" stroke="' + COLORS.muted + '"/>';
        svg += arrow(300, 140, 300 + p.F1 * 19, 140, COLORS.blue, marker) +
          arrow(300, 140, 300 - p.F2 * 19, 140, COLORS.violet, marker) +
          text(350, 80, 'F₁ = ' + fmt(p.F1) + ' N') + text(80, 205, 'F₂ = ' + fmt(p.F2) + ' N');
        svg += line(80, 245, 520, 245, COLORS.grid, 1.5) +
          arrow(300, 245, 300 + m.resultant * 19, 245, COLORS.green, marker, 4) +
          text(300, 290, 'Résultante : ' + signed(m.resultant) + ' N', 'text-anchor="middle"');
        svg += text(300, 32, 'Axe positif vers la droite', 'text-anchor="middle"');
        values = ['ΣF = F₁ − F₂ = ' + signed(m.resultant) + ' N',
          m.resultant === 0 ? 'Les forces se compensent' : 'Résultante vers la ' + (m.resultant > 0 ? 'droite' : 'gauche')];
        description = 'Deux forces opposées appliquées au même objet. La flèche de résultante respecte son signe. ' + values.join(' ; ');
        break;
      }
      case 'lever': {
        const leftX = 300 - 60 * p.leftArm, rightX = 300 + 60 * p.rightArm;
        svg = line(85, 140, 515, 140, COLORS.ink, 7) + '<path d="M300 145 L280 180 L320 180 Z" fill="#dde7f2" stroke="' + COLORS.muted + '"/>';
        svg += arrow(leftX, 140, leftX, 140 + p.leftForce * 2.4, COLORS.blue, marker) +
          arrow(rightX, 140, rightX, 140 + p.rightForce * 2.4, COLORS.violet, marker) +
          text(leftX, 100, 'F₁ = ' + fmt(p.leftForce) + ' N', 'text-anchor="middle"') +
          text(rightX, 100, 'F₂ = ' + fmt(p.rightForce) + ' N', 'text-anchor="middle"');
        svg += dimension(leftX, 300, 255, 'a₁ = ' + fmt(p.leftArm) + ' m') + dimension(300, rightX, 280, 'a₂ = ' + fmt(p.rightArm) + ' m');
        svg += text(300, 32, m.equilibrium ? 'Équilibre des moments' :
          'Tendance à tourner : ' + (m.netMoment > 0 ? 'sens antihoraire' : 'sens horaire'), 'text-anchor="middle"');
        values = ['M₁ = ' + fmt(m.leftMoment) + ' N·m', 'M₂ = ' + fmt(m.rightMoment) + ' N·m',
          'ΣM = M₁ − M₂ = ' + signed(m.netMoment) + ' N·m (antihoraire positif)'];
        description = 'Levier horizontal de masse négligée, forces verticales. Le bras est la distance perpendiculaire au pivot. ' + values.join(' ; ');
        break;
      }
      case 'pressure': {
        const probeY = 70 + p.depth * 38;
        svg = '<rect x="180" y="70" width="210" height="200" fill="#d9f0f8"/>' +
          '<path d="M180 45 V270 H390 V45" fill="none" stroke="' + COLORS.ink + '" stroke-width="3"/>' +
          line(180, 70, 390, 70, COLORS.cyan, 2) + text(405, 75, 'Surface : 0 Pa');
        svg += line(135, 70, 135, probeY, COLORS.violet, 2) + line(125, 70, 145, 70, COLORS.violet, 2) +
          line(125, probeY, 145, probeY, COLORS.violet, 2) + text(120, (70 + probeY) / 2 + 5, 'h', 'text-anchor="end"');
        svg += circle(285, probeY, 7, COLORS.blue) + line(292, probeY, 405, probeY, COLORS.blue, 1.5, 'stroke-dasharray="4 4"') +
          text(300, 305, 'Pression relative : p = ρ g h', 'text-anchor="middle"');
        values = ['h = ' + fmt(p.depth) + ' m', 'p = ' + fmt(m.pressure / 1000) + ' kPa', 'g = 10 N/kg ; liquide au repos'];
        description = 'Liquide de masse volumique ' + fmt(p.density) + ' kg/m³. La pression est mesurée relativement à la surface, où elle est nulle. ' + values.join(' ; ');
        break;
      }
      case 'energy': {
        const ballY = 260 - 20 * p.h;
        svg = line(45, 260, 205, 260, COLORS.ink, 3) + line(75, 60, 190, 60, COLORS.muted, 1.5, 'stroke-dasharray="4 4"') +
          text(125, 42, 'Départ : H = 10 m', 'text-anchor="middle"') + circle(130, ballY, 10, COLORS.blue) +
          line(75, ballY, 75, 260, COLORS.violet, 2) + text(58, (ballY + 260) / 2, 'h', 'text-anchor="end"');
        for (const e of [0, 50, 100]) {
          svg += line(270, 270 - 2 * e, 540, 270 - 2 * e, COLORS.grid, 1) + text(260, 275 - 2 * e, e, 'text-anchor="end"');
        }
        for (const bar of [{ x: 300, value: m.Ep, label: 'Eₚ', color: COLORS.blue },
          { x: 390, value: m.Ec, label: 'E_c', color: COLORS.orange }, { x: 480, value: m.total, label: 'Somme', color: COLORS.green }]) {
          svg += '<rect x="' + bar.x + '" y="' + (270 - 2 * bar.value) + '" width="48" height="' + (2 * bar.value) + '" rx="3" fill="' + bar.color + '"/>' +
            text(bar.x + 24, 260 - 2 * bar.value, fmt(bar.value), 'text-anchor="middle"') + text(bar.x + 24, 297, bar.label, 'text-anchor="middle"');
        }
        svg += text(400, 32, 'Énergies (J)', 'text-anchor="middle"') + text(125, 304, 'm = 1 kg ; g = 10 N/kg', 'text-anchor="middle"');
        values = ['Eₚ = ' + fmt(m.Ep) + ' J', 'E_c = ' + fmt(m.Ec) + ' J', 'Eₚ + E_c = 100 J', 'v = ' + fmt(m.speed) + ' m/s'];
        description = 'Chute depuis le repos, sans frottement : masse 1 kg, g = 10 N/kg. L’énergie potentielle de référence est nulle au sol. ' + values.join(' ; ');
        break;
      }
      case 'thermal': {
        const mx = Q => 75 + Q * 0.61, my = T => 245 - (T + 20) * 1.65;
        svg = graphAxes({ x: 75, y: 47, width: 457.5, height: 198, xTicks: [0, 200, 400, 600],
          yTicks: [-20, 0, 40, 80, 100], mapX: mx, mapY: my, xLabel: 'Énergie reçue Q (kJ)', yLabel: 'T (°C)' });
        svg += path([[mx(0), my(-20)], [mx(40), my(0)]], COLORS.cyan, 4) +
          path([[mx(40), my(0)], [mx(374), my(0)]], COLORS.violet, 4) +
          path([[mx(374), my(0)], [mx(750), my((750 - 374) / 4.18)]], COLORS.red, 4);
        svg += text(190, 193, 'Fusion à 0 °C', 'text-anchor="middle"') +
          circle(mx(p.energy), my(m.temperature), 6, COLORS.ink) + text(310, 23, '1 kg de glace au départ à −20 °C', 'text-anchor="middle"');
        values = ['T = ' + fmt(m.temperature) + ' °C', 'Phase : ' + m.phase,
          'Part fondue : ' + fmt(m.liquidFraction * 100) + ' %'];
        description = 'Chauffage sans pertes, masse 1 kg : capacité thermique glace 2 kJ/(kg·K), fusion 334 kJ/kg, eau 4,18 kJ/(kg·K). ' +
          'Le palier consomme de l’énergie pour changer de phase. Q = ' + fmt(p.energy) + ' kJ ; ' + values.join(' ; ');
        break;
      }
      case 'circuit': {
        svg = '<path d="M130 145 V85 H285 M370 85 H475 V250 H130 V170" fill="none" stroke="' + COLORS.ink + '" stroke-width="3"/>' +
          line(107, 145, 153, 145, COLORS.blue, 4) + line(117, 170, 143, 170, COLORS.blue, 4) +
          '<rect x="285" y="67" width="85" height="36" fill="#eff4fb" stroke="' + COLORS.violet + '" stroke-width="3"/>' +
          text(327, 49, 'R = ' + fmt(p.R) + ' Ω', 'text-anchor="middle"') + text(165, 148, '+') + text(165, 178, '−');
        if (m.I > 0) svg += arrow(195, 85, 255, 85, COLORS.green, marker);
        svg += text(90, 215, 'U = ' + fmt(p.U) + ' V', 'text-anchor="middle"') +
          text(425, 160, 'I = ' + fmt(m.I) + ' A', 'text-anchor="middle"') +
          text(300, 302, 'Générateur idéal et résistance ohmique', 'text-anchor="middle"');
        values = ['I = U/R = ' + fmt(m.I) + ' A', 'P = UI = ' + fmt(m.power) + ' W'];
        description = 'Circuit continu fermé avec générateur et résistance. La flèche indique le sens conventionnel du courant, du plus vers le moins à l’extérieur du générateur. ' + values.join(' ; ');
        break;
      }
      case 'wave': {
        const mx = x => 75 + x * 38, my = y => 155 - y * 43;
        svg = graphAxes({ x: 75, y: 55, width: 456, height: 200, xTicks: [0, 2, 4, 6, 8, 10, 12],
          yTicks: [-2, 0, 2], mapX: mx, mapY: my, xLabel: 'Position x (m)', yLabel: 'Élongation y (m)' });
        const points = [];
        for (let i = 0; i <= 360; i++) {
          const x = i / 30;
          points.push([mx(x), my(p.amplitude * Math.sin(2 * Math.PI * x / p.wavelength))]);
        }
        svg += line(75, my(0), 531, my(0), COLORS.muted, 1.5) + path(points, COLORS.blue);
        const crest = p.wavelength / 4, nextCrest = crest + p.wavelength;
        svg += line(mx(crest), 35, mx(nextCrest), 35, COLORS.muted, 1.5) +
          line(mx(crest), 30, mx(crest), 40, COLORS.muted, 1.5) + line(mx(nextCrest), 30, mx(nextCrest), 40, COLORS.muted, 1.5) +
          text((mx(crest) + mx(nextCrest)) / 2, 21, 'λ = ' + fmt(p.wavelength) + ' m', 'text-anchor="middle"');
        svg += line(mx(crest), my(0), mx(crest), my(p.amplitude), COLORS.orange, 2) +
          text(mx(crest) + 11, (my(0) + my(p.amplitude)) / 2, 'A', 'fill="' + COLORS.orange + '"');
        values = ['A = ' + fmt(m.amplitude) + ' m', 'λ = ' + fmt(m.wavelength) + ' m',
          'v = 8 m/s ; f = v/λ = ' + fmt(m.frequency) + ' Hz'];
        description = 'Profil spatial figé d’une onde sinusoïdale à t = 0. La longueur d’onde sépare deux crêtes successives, l’amplitude va de l’équilibre à une crête. ' + values.join(' ; ');
        break;
      }
      case 'gas': {
        const mx = V => 75 + (V - 1) * 50, my = P => 255 - P * 1.6;
        svg = graphAxes({ x: 75, y: 47, width: 450, height: 208, xTicks: [1, 2, 4, 6, 8, 10],
          yTicks: [0, 40, 80, 120], mapX: mx, mapY: my, xLabel: 'Volume V (L)', yLabel: 'Pression p (kPa)' });
        const points = [];
        for (let i = 0; i <= 180; i++) {
          const V = 1 + i / 20;
          points.push([mx(V), my(120 / V)]);
        }
        svg += path(points, COLORS.blue) + circle(mx(p.volume), my(m.pressure), 6, COLORS.violet) +
          line(mx(p.volume), my(m.pressure), mx(p.volume), 255, COLORS.violet, 1.5, 'stroke-dasharray="4 4"') +
          text(310, 23, 'Gaz parfait : quantité fixe, T = 300 K', 'text-anchor="middle"');
        values = ['V = ' + fmt(m.volume) + ' L', 'p = ' + fmt(m.pressure) + ' kPa', 'pV = 120 kPa·L (constant)'];
        description = 'Transformation isotherme d’une quantité fixe de gaz parfait. Le volume ne commence pas à zéro sur ce graphique. ' + values.join(' ; ');
        break;
      }
      case 'optics': {
        const ox = 315, oy = 150, scale = 0.65, sy = 0.9;
        const objectX = ox - p.objectDistance * scale, imageX = ox + m.imageDistance * scale;
        const objectY = oy - m.objectHeight * sy, imageY = oy - m.imageHeight * sy;
        svg = line(30, oy, 570, oy, COLORS.muted, 1.5) +
          '<path d="M315 55 Q345 150 315 245 Q285 150 315 55 Z" fill="#d9f0f8" stroke="' + COLORS.cyan + '" stroke-width="2"/>';
        svg += path([[objectX, objectY], [ox, objectY], [imageX, imageY]], COLORS.orange, 2) +
          path([[objectX, objectY], [imageX, imageY]], COLORS.green, 2) +
          path([[objectX, objectY], [ox, imageY], [imageX, imageY]], COLORS.violet, 2);
        svg += arrow(objectX, oy, objectX, objectY, COLORS.blue, marker, 4) +
          arrow(imageX, oy, imageX, imageY, COLORS.red, marker, 4);
        for (const focus of [{ x: ox - 100 * scale, label: 'F' }, { x: ox + 100 * scale, label: 'F′' }]) {
          svg += circle(focus.x, oy, 3, COLORS.ink) + text(focus.x, oy + 24, focus.label, 'text-anchor="middle"');
        }
        svg += text(ox, oy + 24, 'O', 'text-anchor="middle"') + text(objectX, objectY - 12, 'Objet', 'text-anchor="middle"') +
          text(imageX, imageY + 23, 'Image', 'text-anchor="middle"') +
          dimension(objectX, ox, 266, 'dₒ = ' + fmt(p.objectDistance) + ' mm') +
          dimension(ox, imageX, 282, 'dᵢ = ' + fmt(m.imageDistance) + ' mm') +
          text(300, 25, 'Lentille mince convergente : f = 100 mm', 'text-anchor="middle"');
        values = ['dᵢ = ' + fmt(m.imageDistance) + ' mm', 'Grandissement γ = ' + fmt(m.magnification), 'Image réelle et renversée'];
        description = 'Trois rayons principaux : parallèle à l’axe puis par F′ ; par le centre O sans déviation ; par F puis parallèle à l’axe. Objet réel au-delà de F. ' + values.join(' ; ');
        break;
      }
      case 'atom': {
        const my = E => 55 - E * 15.3;
        svg = line(100, 45, 100, 280, COLORS.muted, 2) + text(65, 35, 'E (eV)') +
          line(125, 55, 410, 55, COLORS.muted, 1.5, 'stroke-dasharray="4 4"') + text(250, 37, '0 eV : ionisation', 'text-anchor="middle"');
        const labelYs = { 1: 270, 2: 119, 3: 97, 4: 75, 5: 53, 6: 31 };
        for (let n = 1; n <= 6; n++) {
          const energy = -13.6 / n ** 2, yy = my(energy), color = n === p.upperN ? COLORS.blue : n === p.lowerN ? COLORS.red : COLORS.grid;
          svg += line(135, yy, 400, yy, color, n === p.upperN || n === p.lowerN ? 3 : 1.5) +
            line(403, yy, 445, labelYs[n] - 5, COLORS.muted, 1) +
            text(450, labelYs[n], 'n=' + n + ' : ' + fmt(energy, 3));
        }
        svg += arrow(265, my(m.initialEnergy), 265, my(m.finalEnergy), COLORS.orange, marker, 3) +
          text(255, 177, 'Émission n=' + p.upperN + ' → n=' + p.lowerN, 'text-anchor="middle"') +
          text(255, 306, 'Niveaux à l’échelle ; énergies négatives', 'text-anchor="middle"');
        values = ['E photon = ' + fmt(m.photonEnergy, 3) + ' eV', 'λ ≈ ' + fmt(m.wavelength, 1) + ' nm', 'Eₙ = −13,6/n² eV'];
        description = 'Atome d’hydrogène. L’électron descend vers un niveau plus bas ; le photon emporte une énergie positive égale à E initiale moins E finale. Approximation λ en nm = 1240 / énergie en eV. ' + values.join(' ; ');
        break;
      }
      case 'induction': {
        for (const frame of [{ x: 175, B: p.Bstart, label: 'Bᵢ' }, { x: 425, B: p.Bend, label: 'B_f' }]) {
          svg += '<ellipse cx="' + frame.x + '" cy="160" rx="83" ry="65" fill="#f4f8fc" stroke="' + COLORS.blue + '" stroke-width="3"/>' +
            text(frame.x, 65, frame.label + ' = ' + signed(frame.B) + ' T', 'text-anchor="middle"');
          if (Math.abs(frame.B) > 1e-10) {
            for (const dx of [-40, 0, 40]) for (const dy of [-25, 25]) {
              const x = frame.x + dx, y = 160 + dy;
              if (frame.B > 0) svg += circle(x, y, 8, 'none', 'stroke="' + COLORS.cyan + '" stroke-width="1.5"') + circle(x, y, 2, COLORS.cyan);
              else svg += line(x - 6, y - 6, x + 6, y + 6, COLORS.violet, 2) + line(x - 6, y + 6, x + 6, y - 6, COLORS.violet, 2);
            }
          } else svg += text(frame.x, 166, 'B = 0', 'text-anchor="middle"');
        }
        svg += text(300, 28, 'Champ uniforme, perpendiculaire aux spires', 'text-anchor="middle"') +
          arrow(270, 160, 330, 160, COLORS.muted, marker, 2) + text(300, 130, 'Δt', 'text-anchor="middle"') +
          text(300, 270, '• sort du plan ; × entre dans le plan', 'text-anchor="middle"') +
          text(300, 304, 'Normale positive sortante ; surface S = 0,02 m²', 'text-anchor="middle"');
        values = ['N = ' + fmt(m.turns) + ' spires', 'ΔΦ par spire = ' + signed(m.deltaFlux, 4) + ' Wb',
          'ε moyenne = −N ΔΦ/Δt = ' + signed(m.emf, 3) + ' V'];
        description = 'Champ uniforme perpendiculaire à chaque spire ; surface et orientation fixes. Variation du champ pendant ' +
          fmt(p.deltaTime) + ' s. La force électromotrice moyenne suit le signe de Faraday-Lenz avec la normale sortante choisie. ' + values.join(' ; ');
        break;
      }
    }
    return { svg, values, description };
  }

  function describe(key) {
    const state = STATE.get(String(key));
    if (!state) return '';
    const view = draw(state.variant, state.params, compute(state.variant, state.params), 'unused-marker');
    return (state.title ? state.title + '. ' : '') + view.description;
  }

  function create(spec, options) {
    if (typeof document === 'undefined') throw new Error('L’affichage des schémas nécessite un navigateur.');
    const variant = spec && spec.variant;
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, variant)) throw new RangeError('Modèle physique inconnu.');
    const key = String(options && options.key != null ? options.key : variant + ':' + (spec.section || ''));
    let state = STATE.get(key);
    if (!state || state.variant !== variant) {
      state = { variant, params: Object.assign({}, DEFAULTS[variant]), title: spec.title || '' };
      STATE.set(key, state);
    }
    state.title = spec.title || state.title;
    const uid = 'gym-physics-' + (++serial), marker = uid + '-arrow';
    const element = document.createElement('section');
    element.className = 'learning-visual physics-visual';
    const heading = document.createElement('h4');
    heading.className = 'visual-heading';
    heading.textContent = spec.title || 'Explorer ce modèle';
    element.appendChild(heading);
    const canvas = document.createElement('div');
    canvas.className = 'visual-canvas';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 600 320');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', uid + '-title ' + uid + '-description');
    svg.setAttribute('width', '100%');
    svg.style.display = 'block';
    canvas.appendChild(svg);
    element.appendChild(canvas);
    const controls = document.createElement('div');
    controls.className = 'visual-controls';
    const controlNodes = [];
    for (const control of CONTROLS[variant]) {
      const label = document.createElement('label');
      label.className = 'visual-control';
      const labelText = document.createElement('span');
      labelText.textContent = control.label;
      const input = document.createElement(control.type === 'select' ? 'select' : 'input');
      if (control.type !== 'select') {
        input.type = 'range'; input.min = control.min; input.max = control.max; input.step = control.step;
      }
      input.setAttribute('aria-label', control.label);
      const output = document.createElement('output');
      output.style.fontVariantNumeric = 'tabular-nums';
      label.append(labelText, input, output);
      controls.appendChild(label);
      controlNodes.push({ control, input, output });
      input.addEventListener(control.type === 'select' ? 'change' : 'input', function () {
        state.params[control.key] = Number(input.value);
        if (variant === 'atom' && state.params.lowerN >= state.params.upperN) state.params.lowerN = state.params.upperN - 1;
        update();
      });
    }
    element.appendChild(controls);
    const readout = document.createElement('div');
    readout.className = 'visual-readout';
    readout.setAttribute('aria-live', 'polite');
    readout.setAttribute('aria-atomic', 'true');
    element.appendChild(readout);
    const caption = document.createElement('p');
    caption.className = 'visual-caption';
    caption.textContent = spec.caption || 'Change les paramètres et observe les grandeurs du modèle.';
    element.appendChild(caption);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'button button-quiet';
    reset.textContent = 'Réinitialiser le schéma';
    reset.addEventListener('click', function () { state.params = Object.assign({}, DEFAULTS[variant]); update(); });
    element.appendChild(reset);

    function update() {
      try { root.sessionStorage?.setItem('gymtutor-physics-graphs-v2',JSON.stringify([...STATE])); } catch { /* Disponible sans stockage navigateur. */ }
      const model = compute(variant, state.params), view = draw(variant, state.params, model, marker);
      svg.innerHTML = '<title id="' + uid + '-title">' + escape(heading.textContent) + '</title>' +
        '<desc id="' + uid + '-description">' + escape(view.description) + '</desc>' +
        '<defs><marker id="' + marker + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse" markerUnits="userSpaceOnUse">' +
        '<path d="M0 0 L10 5 L0 10 Z" fill="context-stroke"/></marker></defs>' +
        '<g font-family="system-ui, sans-serif" font-size="16">' + view.svg + '</g>';
      readout.textContent = view.values.join(' · ');
      for (const node of controlNodes) {
        const { control, input, output } = node;
        if (control.type === 'select') {
          const desired = control.options(state.params).map(String);
          if (Array.from(input.options).map(option => option.value).join(',') !== desired.join(',')) {
            input.replaceChildren(...desired.map(value => {
              const option = document.createElement('option'); option.value = value; option.textContent = 'n = ' + value; return option;
            }));
          }
        }
        input.value = String(state.params[control.key]);
        output.textContent = fmt(state.params[control.key]);
        input.setAttribute('aria-valuetext', fmt(state.params[control.key]));
      }
    }
    update();
    return element;
  }

  const api = { create, describe, compute };
  root.GymPhysicsVisuals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = { compute, defaults: DEFAULTS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
