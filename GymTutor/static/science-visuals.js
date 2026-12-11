/* Schémas scientifiques locaux : les dessins et leurs calculs fonctionnent hors ligne. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { ink: '#20314b', muted: '#52647c', blue: '#2464c9', green: '#168268', violet: '#8550bf', red: '#c84f44', orange: '#bb6a12', line: '#d8e2ee' };
  const chapterIds = Object.freeze(['c-matiere', 'c-atome', 'c-periodique', 'c-liaisons', 'c-reactions', 'c-mole', 'c-solutions', 'c-acides-bases', 'c-redox', 'c-organique', 'c-biochimie',
    'b-cellules', 'b-microorganismes', 'b-plantes', 'b-animaux', 'b-corps', 'b-ecologie', 'b-metabolisme', 'b-division', 'b-genetique', 'b-evolution', 'b-regulation', 'b-reproduction']);
  const states = new Map();
  let serial = 0;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const fmt = value => Number(value.toPrecision(5)).toLocaleString('fr-FR', { maximumSignificantDigits: 5 });
  const scientific = value => { const [mantissa, power] = value.toExponential(4).split('e'); return `${fmt(Number(mantissa))} × 10${String(Number(power)).split('').map(char => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }[char])).join('')}`; };
  const line = (x1, y1, x2, y2, color = C.muted, width = 2, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const text = (x, y, value, color = C.ink, anchor = 'middle', size = 15) => `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}">${escape(value)}</text>`;
  const label = (x, y, values, color = C.ink, anchor = 'middle') => values.map((value, i) => text(x, y + 19 * i, value, color, anchor)).join('');
  const circle = (x, y, r, color, fill = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" stroke-width="2" fill="${fill}"/>`;
  const rect = (x, y, w, h, color = C.blue, fill = '#f3f7fd', radius = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" stroke="${color}" stroke-width="1.5" fill="${fill}"/>`;
  const arrow = (x1, y1, x2, y2, color = C.blue, width = 2) => {
    const angle = Math.atan2(y2 - y1, x2 - x1), back = 9, side = 4;
    const bx = x2 - Math.cos(angle) * back, by = y2 - Math.sin(angle) * back;
    return line(x1, y1, x2, y2, color, width) + `<path d="M${x2},${y2} L${bx + Math.sin(angle) * side},${by - Math.cos(angle) * side} L${bx - Math.sin(angle) * side},${by + Math.cos(angle) * side} Z" fill="${color}"/>`;
  };
  const box = (x, y, w, h, values, color = C.blue) => rect(x, y, w, h, color) + label(x + w / 2, y + h / 2 - (values.length - 1) * 9.5 + 5, values, color);
  const dots = (x, y, count, color = C.blue, columns = 4) => Array.from({ length: count }, (_, i) => circle(x + (i % columns) * 20, y + Math.floor(i / columns) * 20, 4, color, color)).join('');
  const range = (key, name, min, max, step, value) => ({ key, label: name, type: 'range', min, max, step, value });
  const select = (key, name, options, value) => ({ key, label: name, type: 'select', options, value });

  function number(value, name, { min = 0, max = Infinity, integer = false } = {}) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) throw new RangeError(`${name} n’est pas valide pour ce modèle.`);
    return value;
  }
  function compute(kind, params = {}) {
    if (kind === 'isotope') {
      const Z = number(params.Z ?? 11, 'Z', { min: 1, max: 20, integer: true });
      const neutrons = number(params.neutrons ?? 12, 'N', { max: 30, integer: true });
      const charge = number(params.charge ?? 1, 'Charge', { min: -2, max: 2, integer: true });
      if (charge > Z) throw new RangeError('Le compte d’électrons serait négatif.');
      return { Z, neutrons, charge, A: Z + neutrons, electrons: Z - charge };
    }
    if (kind === 'reaction') {
      const hydrogen = number(params.hydrogen ?? 3, 'n(H₂)', { max: 12 });
      const oxygen = number(params.oxygen ?? 1, 'n(O₂)', { max: 12 });
      const extent = Math.min(hydrogen / 2, oxygen);
      return { hydrogen, oxygen, extent, water: 2 * extent, hydrogenLeft: hydrogen - 2 * extent, oxygenLeft: oxygen - extent,
        limiting: hydrogen === 0 && oxygen === 0 ? 'Aucun réactif disponible' : hydrogen / 2 === oxygen ? 'Proportions stœchiométriques' : hydrogen / 2 < oxygen ? 'H₂ limitant' : 'O₂ limitant' };
    }
    if (kind === 'mole') {
      const mass = number(params.mass ?? 9, 'Masse', { min: 0.01, max: 1000 });
      const molarMass = number(params.molarMass ?? 18, 'Masse molaire', { min: 0.01, max: 1000 });
      const amount = mass / molarMass;
      return { mass, molarMass, amount, entities: amount * 6.02214076e23 };
    }
    if (kind === 'dilution') {
      const concentration = number(params.concentration ?? 0.4, 'Concentration', { min: 0, max: 100 });
      const initialVolume = number(params.initialVolume ?? 25, 'Volume initial', { min: 0.01 });
      const finalVolume = number(params.finalVolume ?? 100, 'Volume final', { min: initialVolume });
      return { concentration, initialVolume, finalVolume, finalConcentration: concentration * initialVolume / finalVolume,
        amount: concentration * initialVolume / 1000, factor: finalVolume / initialVolume };
    }
    if (kind === 'ph') {
      const pH = number(params.pH ?? 3, 'pH', { min: 0, max: 14 });
      return { pH, hydronium: 10 ** -pH, hydroxide: 10 ** (pH - 14), relativeToNeutral: 10 ** (7 - pH),
        classification: pH < 7 ? 'Acide' : pH > 7 ? 'Basique' : 'Neutre' };
    }
    if (kind === 'division') {
      const diploid = number(params.diploid ?? 8, '2n', { min: 2, max: 24, integer: true });
      if (diploid % 2) throw new RangeError('Ce modèle diploïde simple utilise des paires de chromosomes.');
      return { diploid, beforeS: { chromosomes: diploid, chromatids: diploid }, afterS: { chromosomes: diploid, chromatids: diploid * 2 },
        mitosis: { chromosomes: diploid, chromatids: diploid }, meiosis: { chromosomes: diploid / 2, chromatids: diploid / 2 } };
    }
    if (kind === 'punnett') {
      const first = params.first ?? 'Aa', second = params.second ?? 'Aa';
      if (![first, second].every(value => ['AA', 'Aa', 'aa'].includes(value))) throw new RangeError('Le modèle utilise AA, Aa ou aa.');
      const cells = [...first].flatMap(a => [...second].map(b => [a, b].sort().join('')));
      const probabilities = Object.fromEntries(['AA', 'Aa', 'aa'].map(genotype => [genotype, cells.filter(value => value === genotype).length / 4]));
      return { first, second, cells, probabilities, recessive: probabilities.aa, dominant: probabilities.AA + probabilities.Aa };
    }
    throw new RangeError('Ce modèle scientifique n’existe pas.');
  }

  function view(title, svg, caption, readout, controls = []) {
    return { title, svg, caption, readout, controls, description: `${caption} ${readout.join(' ; ')}` };
  }
  function render(chapterId, params = {}) {
    if (!chapterIds.includes(chapterId)) return null;
    let svg = '';
    switch (chapterId) {
      case 'c-matiere': {
        svg = box(20, 85, 165, 100, ['Eau + sel dissous', '+ sable'], C.blue) + dots(48, 155, 5, C.orange) +
          arrow(190, 130, 245, 130) + text(217, 110, 'Filtrer', C.blue, 'middle', 14) +
          box(250, 85, 165, 100, ['Filtrat :', 'eau + sel dissous'], C.green) +
          arrow(420, 130, 470, 130, C.violet) + text(445, 110, 'Distiller', C.violet, 'middle', 14) +
          box(480, 85, 140, 100, ['Eau condensée'], C.violet) +
          arrow(100, 190, 100, 245, C.orange) + text(100, 270, 'Sable retenu', C.orange) +
          arrow(335, 190, 335, 245, C.green) + label(335, 270, ['Sel non volatil', 'dans le récipient'], C.green);
        return view('Choisir deux propriétés pour séparer', svg, 'La filtration retient un solide insoluble ; elle ne retire pas le sel dissous. La distillation récupère ensuite l’eau condensée. Schéma de principe d’un dispositif de laboratoire encadré.', ['Taille des grains → filtration', 'Volatilité → distillation']);
      }
      case 'c-atome': {
        const m = compute('isotope', params);
        const symbols = ['','H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca'];
        svg = `<ellipse cx="195" cy="160" rx="135" ry="110" fill="#f4f7fd" stroke="${C.blue}" stroke-width="2" stroke-dasharray="5 5"/>` +
          circle(195, 160, 58, C.violet, '#f3edf9') + label(195, 150, [`${m.Z} protons`, `${m.neutrons} neutrons`], C.violet) +
          text(195, 295, `${m.electrons} électrons (e⁻)`, C.blue) +
          box(380, 65, 225, 65, [`${symbols[m.Z]} : Z = ${m.Z}`, `A = Z + N = ${m.A}`], C.green) +
          box(380, 165, 225, 75, [`Charge = ${m.charge > 0 ? '+' : ''}${m.charge}`, `électrons = Z − charge`], C.orange);
        for (let i = 0; i < m.electrons; i++) { const a = i * 2 * Math.PI / Math.max(m.electrons, 1); svg += circle(195 + 118 * Math.cos(a), 160 + 93 * Math.sin(a), 4, C.blue, C.blue); }
        return view('Compter les particules d’un atome ou d’un ion', svg, 'Z identifie l’élément ; changer N change l’isotope. Changer les électrons change la charge. Le nuage est symbolique : ni trajectoire réelle, ni modèle de stabilité nucléaire.',
          [`Z = ${m.Z}`, `A = ${m.A}`, `N = ${m.neutrons}`, `${m.electrons} électrons`, `charge ${m.charge > 0 ? '+' : ''}${m.charge}`],
          [range('Z', 'Protons Z', 2, 20, 1, 11), range('neutrons', 'Neutrons N', 0, 30, 1, 12), range('charge', 'Charge de l’ion', -2, 2, 1, 1)]);
      }
      case 'c-periodique': {
        const groups = [1,2,13,14,15,16,17,18];
        groups.forEach((group, i) => { svg += text(78 + i * 68, 40, group, C.muted); });
        const rows = [['H','','','','','','','He'], ['Li','Be','B','C','N','O','F','Ne'], ['Na','Mg','Al','Si','P','S','Cl','Ar'], ['K','Ca','','','','','','']];
        rows.forEach((items, y) => items.forEach((item, x) => { if (!item) return; const color = x === 0 && y > 0 ? C.orange : x === 6 ? C.green : C.blue; svg += rect(51 + x * 68, 57 + y * 45, 54, 36, color) + text(78 + x * 68, 81 + y * 45, item, color); }));
        svg += label(320, 267, ['Même colonne : structure externe souvent voisine.', 'Na et K : un électron de valence → cations +1.'], C.ink);
        return view('Lire lignes et colonnes du tableau périodique', svg, 'Extrait des groupes principaux, ordonnés par Z. Les périodes sont les lignes. H a une place particulière ; He possède une couche complète à deux électrons. Les cases vides correspondent à des éléments omis.', ['Groupes 1, 2 et 13 à 18', 'Na et K : même famille, éléments différents']);
      }
      case 'c-liaisons': {
        svg = text(170, 40, 'CO₂ : linéaire', C.blue) + text(465, 40, 'H₂O : coudée', C.violet) +
          line(75, 126, 265, 126, C.ink, 2.5) + line(75, 134, 265, 134, C.ink, 2.5) + circle(75, 130, 25, C.red, '#fff1f1') + circle(170, 130, 23, C.ink) + circle(265, 130, 25, C.red, '#fff1f1') +
          text(75, 136, 'O') + text(170, 136, 'C') + text(265, 136, 'O') + arrow(150, 90, 85, 90, C.green) + arrow(190, 90, 255, 90, C.green) +
          line(465, 110, 395, 185, C.ink, 4) + line(465, 110, 535, 185, C.ink, 4) + circle(465, 110, 27, C.red, '#fff1f1') +
          circle(395, 185, 20, C.blue) + circle(535, 185, 20, C.blue) + text(465, 116, 'O') + text(395, 191, 'H') + text(535, 191, 'H') +
          arrow(413, 150, 445, 119, C.green) + arrow(517, 150, 485, 119, C.green) +
          label(170, 250, ['Effets opposés :', 'compensation par symétrie'], C.blue) + label(465, 250, ['Effets non compensés :', 'molécule polaire'], C.violet);
        return view('La géométrie compte pour la polarité', svg, 'Les flèches vertes montrent qualitativement l’attraction des électrons de liaison vers O. Elles se compensent dans CO₂ linéaire, pas dans H₂O coudée. Géométries schématiques, sans échelle de longueur ni de charge.', ['Liaisons polaires ≠ molécule nécessairement polaire']);
      }
      case 'c-reactions': {
        const m = compute('reaction', params), max = Math.max(m.hydrogen, m.oxygen, m.water, 1), scale = 170 / max;
        svg = text(320, 35, '2 H₂ + O₂ → 2 H₂O', C.ink, 'middle', 21);
        [{ x: 70, value: m.hydrogen, title: 'H₂ initial', color: C.blue }, { x: 230, value: m.oxygen, title: 'O₂ initial', color: C.red }, { x: 450, value: m.water, title: 'H₂O formée', color: C.green }].forEach(item => {
          svg += rect(item.x, 240 - item.value * scale, 95, Math.max(1, item.value * scale), item.color, item.color, 3) +
            text(item.x + 47, 265, item.title, item.color) + text(item.x + 47, 225 - item.value * scale, `${fmt(item.value)} mol`, item.color);
        });
        svg += arrow(355, 160, 420, 160, C.green) + text(320, 305, m.limiting, C.violet);
        return view('Trouver le réactif qui limite la production', svg, 'Bilan théorique : les coefficients donnent un rapport de moles, pas de masses. Les restes sont calculés après épuisement d’un réactif ; aucune réaction réelle n’est déclenchée.',
          [`H₂O : ${fmt(m.water)} mol`, `H₂ restant : ${fmt(m.hydrogenLeft)} mol`, `O₂ restant : ${fmt(m.oxygenLeft)} mol`],
          [range('hydrogen', 'H₂ initial (mol)', 0, 8, 0.5, 3), range('oxygen', 'O₂ initial (mol)', 0, 8, 0.5, 1)]);
      }
      case 'c-mole': {
        const m = compute('mole', { mass: params.mass ?? 9, molarMass: 18 });
        svg = box(20, 100, 165, 100, ['Masse d’eau', `${fmt(m.mass)} g`], C.blue) + arrow(190, 150, 235, 150) +
          box(240, 100, 165, 100, ['Quantité', `${fmt(m.amount)} mol`], C.green) + arrow(410, 150, 450, 150, C.violet) +
          box(455, 100, 165, 100, ['Molécules H₂O', scientific(m.entities)], C.violet) + text(212, 80, '÷ M', C.blue) + text(432, 80, '× Nₐ', C.violet) +
          label(320, 260, ['M(H₂O) = 18 g/mol dans cet exemple', 'Nₐ = 6,02214076 × 10²³ mol⁻¹'], C.muted);
        return view('Passer de la balance au nombre de molécules', svg, 'La mole compte des entités précisées. Ici, l’entité est une molécule H₂O et la masse molaire est arrondie à 18 g/mol. Pour un cristal ionique, on compterait des entités formulaires, pas des molécules isolées.',
          [`n = m/M = ${fmt(m.amount)} mol`, `N = ${scientific(m.entities)} molécules`], [range('mass', 'Masse d’eau (g)', 3, 36, 3, 9)]);
      }
      case 'c-solutions': {
        const factor = number(params.factor ?? 4, 'Facteur de dilution', { min: 2, max: 8, integer: true });
        const m = compute('dilution', { concentration: 0.4, initialVolume: 25, finalVolume: 25 * factor });
        const beaker = (x, height) => `<path d="M${x} 65 V245 H${x + 135} V65" fill="none" stroke="${C.ink}" stroke-width="3"/>` +
          `<rect x="${x + 2}" y="${245 - height}" width="131" height="${height - 2}" fill="#ddebfd"/>` +
          Array.from({ length: 8 }, (_, i) => circle(x + 24 + (i % 4) * 29, 245 - height + height * (Math.floor(i / 4) + 1) / 3, 2.5, C.blue, C.blue)).join('');
        svg = beaker(90, 145 / factor) + beaker(415, 145) + arrow(255, 155, 380, 155, C.green) + label(320, 95, ['Ajouter', 'du solvant'], C.green) +
          label(158, 280, [`V₁ = ${fmt(m.initialVolume)} mL`, `c₁ = ${fmt(m.concentration)} mol/L`], C.blue) +
          label(483, 280, [`V₂ = ${fmt(m.finalVolume)} mL`, `c₂ = ${fmt(m.finalConcentration)} mol/L`], C.violet);
        return view('Diluer sans perdre de soluté', svg, 'Les huit points symbolisent la même quantité de soluté avant et après ajout de solvant ; ils ne sont pas un décompte réel de molécules. Sans réaction ni perte, c₁V₁ = c₂V₂. Les volumes indiqués sont ceux des solutions finales.',
          [`Facteur ${factor}`, `n = ${fmt(m.amount)} mol conservée`, `c₂ = ${fmt(m.finalConcentration)} mol/L`], [range('factor', 'Facteur de dilution V₂/V₁', 2, 8, 1, 4)]);
      }
      case 'c-acides-bases': {
        const m = compute('ph', params);
        for (let p = 0; p < 14; p++) svg += rect(40 + p * 40, 125, 40, 35, p < 7 ? C.orange : C.blue, p < 7 ? '#fce6ce' : '#dceaf9', 0);
        for (let p = 0; p <= 14; p++) svg += text(40 + p * 40, 186, p, C.ink, 'middle', 13);
        svg += arrow(40 + m.pH * 40, 75, 40 + m.pH * 40, 115, C.violet, 4) + text(320, 48, `pH = ${fmt(m.pH)} · ${m.classification}`, C.violet, 'middle', 20) +
          label(150, 245, ['pH diminue de 1', '[H₃O⁺] est multipliée par 10'], C.orange) + label(480, 245, ['pH augmente de 1', '[H₃O⁺] est divisée par 10'], C.blue);
        return view('Lire le pH comme une échelle logarithmique', svg, 'Solution aqueuse à 25 °C, modèle idéal suffisamment dilué : le pH neutre vaut 7. Les couleurs représentent un classement, pas celles d’un indicateur universel réel. La définition rigoureuse utilise les activités.',
          [`[H₃O⁺] ≈ ${scientific(m.hydronium)} mol/L`, `[OH⁻] ≈ ${scientific(m.hydroxide)} mol/L`], [range('pH', 'pH du modèle idéal', 2, 12, 1, 3)]);
      }
      case 'c-redox': {
        svg = box(35, 55, 235, 75, ['Oxydation : perte d’e⁻', 'Fe²⁺ → Fe³⁺ + e⁻'], C.orange) +
          box(370, 55, 235, 75, ['Réduction : gain d’e⁻', 'Ce⁴⁺ + e⁻ → Ce³⁺'], C.blue) +
          arrow(275, 95, 365, 95, C.violet, 3) + text(320, 78, 'e⁻', C.violet, 'middle', 19) +
          box(70, 190, 500, 70, ['Bilan : Fe²⁺ + Ce⁴⁺ → Fe³⁺ + Ce³⁺', 'Charge : +6 à gauche et +6 à droite'], C.green);
        return view('Coupler deux demi-équations', svg, 'Le réducteur Fe²⁺ cède un électron ; l’oxydant Ce⁴⁺ le reçoit. L’électron apparaît dans les demi-équations puis se simplifie dans le bilan. Les atomes et la charge totale sont conservés.', ['Même nombre d’électrons cédés et reçus', 'Transfert chimique : noyaux inchangés']);
      }
      case 'c-organique': {
        svg = box(20, 65, 190, 185, ['Alcool', 'CH₃–CH₂–OH', '', 'groupe –OH', 'sur C saturé'], C.blue) +
          box(225, 65, 190, 185, ['Acide carboxylique', 'CH₃–C(=O)–OH', '', 'groupe –COOH'], C.orange) +
          box(430, 65, 190, 185, ['Ester', 'CH₃–C(=O)–O–CH₃', '', 'motif –COO–', 'entre groupes carbonés'], C.green) + text(320, 298, 'Repérer un groupe fonctionnel avant de nommer une famille.', C.ink);
        return view('Lire la fonction dans la structure', svg, 'Trois exemples de molécules, écrits en formules semi-développées. Une formule brute seule n’indique pas toujours le groupe fonctionnel : des isomères peuvent partager le même compte d’atomes.', ['–OH : alcool dans le contexte indiqué', '–COOH : acide', '–COO– : ester']);
      }
      case 'c-biochimie': {
        svg = arrow(65, 265, 65, 35, C.muted) + arrow(65, 265, 590, 265, C.muted) + text(70, 25, 'Énergie libre', C.muted, 'start') + text(585, 295, 'Coordonnée de réaction', C.muted, 'end') +
          `<path d="M90 210 C170 210 195 35 300 55 S420 230 565 230" fill="none" stroke="${C.orange}" stroke-width="4"/>` +
          `<path d="M90 210 C185 210 220 130 300 145 S430 230 565 230" fill="none" stroke="${C.green}" stroke-width="4"/>` +
          text(360, 70, 'Sans enzyme', C.orange) + text(335, 165, 'Avec enzyme', C.green) + text(105, 195, 'Réactifs', C.blue) + text(550, 215, 'Produits', C.blue);
        return view('Abaisser la barrière sans changer le bilan', svg, 'Diagramme qualitatif d’une même réaction, dans les mêmes conditions. Une enzyme abaisse la barrière d’activation et accélère l’approche de l’équilibre ; elle ne change pas à elle seule l’écart d’énergie entre réactifs et produits ni la position de l’équilibre.', ['Même départ et même arrivée', 'Barrière plus basse avec catalyse']);
      }
      case 'b-cellules': {
        svg = rect(40, 55, 300, 205, C.green, '#edf6e8', 22) + rect(53, 68, 274, 180, C.blue, '#eef7fc', 19) +
          circle(195, 145, 38, C.violet, '#e9def5') + text(195, 150, 'Noyau', C.violet) +
          `<ellipse cx="101" cy="115" rx="22" ry="12" fill="#b7d98f" stroke="${C.green}"/>` +
          `<ellipse cx="275" cy="195" rx="22" ry="12" fill="#b7d98f" stroke="${C.green}"/>` +
          `<ellipse cx="117" cy="206" rx="24" ry="10" fill="#f4d4b6" stroke="${C.orange}"/>` +
          arrow(342, 70, 480, 70, C.green) + text(490, 75, 'Paroi', C.green, 'start') +
          arrow(328, 95, 480, 112) + text(490, 117, 'Membrane', C.blue, 'start') +
          arrow(300, 196, 480, 177, C.green) + label(490, 180, ['Chloroplaste'], C.green, 'start') +
          arrow(137, 209, 480, 233, C.orange) + text(490, 238, 'Mitochondrie', C.orange, 'start') + text(195, 295, 'Cellule végétale photosynthétique', C.ink);
        return view('Identifier une cellule avec plusieurs indices', svg, 'Schéma simplifié d’une cellule végétale photosynthétique, sans échelle ni inventaire complet. Noyau, membrane, paroi et chloroplastes sont des indices différents ; les cellules racinaires n’ont généralement pas de chloroplastes.', ['Toute cellule : membrane', 'Ici : noyau + paroi + chloroplastes']);
      }
      case 'b-microorganismes': {
        svg = text(115, 35, 'Bactérie', C.blue, 'middle', 20) + text(320, 35, 'Virus', C.violet, 'middle', 20) + text(525, 35, 'Levure', C.green, 'middle', 20) +
          rect(45, 105, 140, 80, C.blue, '#eaf3fc', 38) + `<path d="M80 143 C85 118 140 170 150 138 S95 160 100 135" fill="none" stroke="${C.orange}" stroke-width="3"/>` +
          dots(65, 127, 3, C.blue, 3) + dots(105, 170, 3, C.blue, 3) +
          `<path d="M320 85 L370 115 L370 170 L320 200 L270 170 L270 115 Z" fill="#f3edf9" stroke="${C.violet}" stroke-width="3"/>` +
          `<path d="M305 115 L335 130 L305 145 L335 160 L310 175" fill="none" stroke="${C.orange}" stroke-width="3"/>` +
          `<ellipse cx="515" cy="145" rx="58" ry="70" fill="#edf6e8" stroke="${C.green}" stroke-width="3"/>` + circle(515, 140, 22, C.violet, '#e9def5') +
          `<ellipse cx="577" cy="99" rx="24" ry="30" fill="#edf6e8" stroke="${C.green}" stroke-width="2"/>` +
          label(115, 240, ['ADN sans noyau', 'Ribosomes', 'Cellule procaryote'], C.blue) +
          label(320, 240, ['Génome + capside', 'Dépend d’une cellule hôte', 'Organisation acellulaire'], C.violet) +
          label(525, 240, ['Noyau et organites', 'Ici : bourgeonnement', 'Cellule eucaryote'], C.green);
        return view('Comparer trois organisations microscopiques', svg, 'Formes illustratives, sans échelle commune ni inventaire complet. Bactéries et levures sont des cellules ; un virus dépend de mécanismes de sa cellule hôte pour se multiplier. Une enveloppe peut entourer certains virus. Tous les microorganismes ne sont pas pathogènes.', ['Bactérie ≠ virus ≠ levure', 'Le statut cellulaire est un critère de comparaison']);
      }
      case 'b-plantes': {
        svg = box(235, 110, 180, 85, ['Feuille éclairée', 'Photosynthèse'], C.green) +
          box(20, 35, 155, 60, ['CO₂ de l’air'], C.blue) + arrow(175, 78, 235, 125) +
          box(20, 220, 155, 60, ['Eau des racines'], C.blue) + arrow(175, 240, 235, 180) +
          box(245, 10, 160, 50, ['Énergie lumineuse'], C.orange) + arrow(325, 65, 325, 105, C.orange) +
          arrow(420, 130, 470, 80, C.green) + box(470, 35, 155, 60, ['Matière organique'], C.green) +
          arrow(420, 175, 470, 235, C.blue) + box(470, 220, 155, 60, ['O₂ libéré'], C.blue) +
          label(325, 250, ['Les cellules végétales respirent aussi.', 'Respiration possible de jour comme de nuit.'], C.ink);
        return view('Distinguer matière et énergie chez une plante', svg, 'La photosynthèse fixe du carbone provenant du CO₂ dans de la matière organique grâce à l’énergie lumineuse. Les sels minéraux sont nécessaires au fonctionnement mais ne sont pas la source de ce carbone. La respiration cellulaire ne s’arrête pas parce que la plante est éclairée.', ['CO₂ + eau + lumière → matière organique + O₂', 'La matière organique peut circuler vers d’autres organes']);
      }
      case 'b-animaux': {
        svg = text(320, 30, 'Ancêtre commun des animaux représentés', C.ink) + line(320, 45, 320, 85) + line(110, 85, 530, 85) +
          arrow(110, 85, 110, 135, C.blue) + arrow(320, 85, 320, 135, C.green) + arrow(530, 85, 530, 135, C.violet) +
          box(20, 140, 180, 90, ['Arthropodes', 'ex. insectes', 'squelette externe'], C.blue) +
          box(230, 140, 180, 90, ['Mollusques', 'ex. escargots', 'manteau'], C.green) +
          box(440, 140, 180, 90, ['Chordés', 'dont les vertébrés', 'ex. poissons, mammifères'], C.violet) +
          label(320, 275, ['Groupes montrés de manière schématique ; beaucoup de groupes sont omis.', '« Invertébrés » ne désigne pas ici un groupe de parenté unique.'], C.muted);
        return view('Classer avec des caractères hérités', svg, 'Ce schéma de groupes illustre l’usage des caractères et d’un ancêtre commun ; il ne prétend pas résoudre les relations exactes entre les trois branches. Une adaptation au même milieu n’est pas à elle seule une preuve de proche parenté.', ['Ni échelle de progrès, ni classement du moins au plus évolué']);
      }
      case 'b-corps': {
        svg = box(20, 70, 160, 85, ['Intestin', 'Absorption de', 'nutriments'], C.orange) +
          box(20, 220, 160, 65, ['Poumons', 'Échanges gazeux'], C.blue) +
          box(260, 115, 140, 100, ['Sang', 'Transport'], C.red) +
          box(480, 110, 140, 110, ['Cellules', 'Utilisation des', 'nutriments et O₂'], C.green) +
          arrow(185, 110, 255, 140, C.orange) + text(212, 99, 'nutriments', C.orange, 'middle', 13) +
          arrow(185, 235, 255, 190, C.blue) + text(223, 246, 'O₂', C.blue) +
          arrow(405, 140, 475, 140, C.green) + arrow(475, 200, 405, 200, C.violet) +
          arrow(260, 220, 185, 270, C.violet) + text(228, 292, 'CO₂ vers les poumons', C.violet, 'middle', 14) + text(550, 285, 'Respiration cellulaire', C.green, 'middle', 14);
        return view('Relier les organes aux besoins des cellules', svg, 'La digestion et l’absorption fournissent des nutriments ; les poumons réalisent les échanges de gaz avec l’air. Le sang transporte ces substances. La respiration cellulaire correspond à des réactions dans les cellules : elle ne se confond pas avec la ventilation.', ['Transport sanguin ≠ digestion', 'Ventilation ≠ respiration cellulaire']);
      }
      case 'b-ecologie': {
        svg = box(25, 80, 160, 65, ['Végétaux'], C.green) + box(240, 80, 160, 65, ['Herbivores'], C.orange) + box(455, 80, 160, 65, ['Prédateurs'], C.violet) +
          arrow(190, 112, 235, 112, C.green) + arrow(405, 112, 450, 112, C.orange) +
          box(240, 220, 160, 65, ['Décomposeurs'], C.blue) + arrow(105, 150, 270, 215, C.muted) + arrow(320, 150, 320, 215, C.muted) + arrow(535, 150, 370, 215, C.muted) +
          arrow(235, 252, 105, 252, C.blue) + arrow(105, 250, 105, 150, C.blue) + text(102, 280, 'éléments minéraux', C.blue, 'middle', 14) +
          text(320, 35, 'Énergie lumineuse → réseau ; dissipation à chaque transfert', C.orange, 'middle', 15);
        return view('Suivre la matière dans un réseau alimentaire', svg, 'Les flèches alimentaires vont de la ressource vers l’organisme qui la consomme. Les décomposeurs utilisent des restes et déchets de tous les niveaux ; des éléments minéraux redeviennent disponibles. La matière peut être recyclée, tandis que l’énergie se dissipe.', ['Sens : nourriture → consommateur', 'Réseau simplifié : liens et espèces omis']);
      }
      case 'b-metabolisme': {
        svg = box(25, 65, 270, 160, ['Photosynthèse : bilan simplifié', '6 CO₂ + 6 H₂O', '+ énergie lumineuse', '↓', 'C₆H₁₂O₆ + 6 O₂'], C.green) +
          box(345, 65, 270, 160, ['Respiration aérobie : bilan', 'C₆H₁₂O₆ + 6 O₂', '↓', '6 CO₂ + 6 H₂O', '+ énergie transférée (dont ATP)'], C.blue) +
          label(320, 275, ['Ces bilans ne décrivent pas toutes les réactions intermédiaires.', 'Les enzymes catalysent ; elles ne créent ni matière ni énergie.'], C.muted);
        return view('Relier deux bilans sans confondre leurs mécanismes', svg, 'Les atomes de C, H et O sont conservés dans chacun des bilans simplifiés. La photosynthèse dépend d’une entrée d’énergie lumineuse ; la respiration aérobie transfère de l’énergie utilisable, notamment via l’ATP. Ces mécanismes comportent de nombreuses étapes différentes.', ['Bilan d’atomes conservé', 'Matière cyclable ; énergie à fournir et à transférer']);
      }
      case 'b-division': {
        const m = compute('division', params);
        svg = box(20, 75, 175, 125, ['Avant réplication', `${m.beforeS.chromosomes} chromosomes`, `${m.beforeS.chromatids} chromatides`], C.blue) +
          arrow(200, 135, 235, 135) + text(216, 65, 'S', C.blue) +
          box(240, 75, 175, 125, ['Après réplication', `${m.afterS.chromosomes} chromosomes`, `${m.afterS.chromatids} chromatides`], C.violet) +
          arrow(420, 100, 455, 65, C.green) + arrow(420, 175, 455, 235, C.orange) +
          box(460, 15, 160, 95, ['Après mitose', `${m.mitosis.chromosomes} chromosomes`, 'par cellule fille'], C.green) +
          box(460, 210, 160, 95, ['Après méiose', `${m.meiosis.chromosomes} chromosomes`, 'par produit haploïde'], C.orange) +
          label(250, 260, ['La phase S double l’ADN,', 'pas le nombre de chromosomes.'], C.ink);
        return view('Séparer chromosome, chromatide et lot', svg, 'Modèle diploïde simple, divisions normales et sans mutation. Un chromosome répliqué possède deux chromatides sœurs avant leur séparation. Les nombres à droite sont ceux de chaque produit final : les produits méiotiques ne donnent pas toujours quatre gamètes fonctionnels.',
          [`Départ 2n = ${m.diploid}`, `Après S : ${m.afterS.chromosomes} chromosomes, ${m.afterS.chromatids} chromatides`, `Après méiose : n = ${m.meiosis.chromosomes}`], [range('diploid', 'Chromosomes de la cellule diploïde (2n)', 2, 12, 2, 8)]);
      }
      case 'b-genetique': {
        const m = compute('punnett', params);
        const x = 200, y = 80, size = 80;
        svg = text(320, 28, `${m.first} × ${m.second} : combiner les gamètes`, C.ink, 'middle', 19);
        [...m.second].forEach((allele, i) => { svg += text(x + size * (i + 1) + size / 2, y - 15, allele, C.blue, 'middle', 19); });
        [...m.first].forEach((allele, i) => { svg += text(x + size / 2, y + size * i + size / 2 + 5, allele, C.violet, 'middle', 19); });
        m.cells.forEach((genotype, i) => { const px = x + size * (i % 2 + 1), py = y + size * Math.floor(i / 2); svg += rect(px, py, size, size, C.line, genotype === 'aa' ? '#e1f2e8' : '#eff4fb', 0) + text(px + size / 2, py + size / 2 + 5, genotype, genotype === 'aa' ? C.green : C.ink, 'middle', 21); });
        svg += text(320, 285, 'Chaque case représente une possibilité équiprobable.', C.muted);
        return view('Construire un tableau de croisement (křížení)', svg, 'Modèle mendélien à un locus autosomique, allèles A et a transmis avec les probabilités indiquées. Les fécondations sont indépendantes. La dominance complète, si elle est utilisée pour le phénotype, ne change pas les probabilités des génotypes.',
          [`P(AA) = ${fmt(m.probabilities.AA * 100)} %`, `P(Aa) = ${fmt(m.probabilities.Aa * 100)} %`, `P(aa) = ${fmt(m.recessive * 100)} %`, 'Probabilités par fécondation ; pas un quota de descendants'],
          [select('first', 'Génotype du premier parent', ['AA', 'Aa', 'aa'], 'Aa'), select('second', 'Génotype du second parent', ['AA', 'Aa', 'aa'], 'Aa')]);
      }
      case 'b-evolution': {
        svg = box(20, 100, 180, 100, ['Population initiale', 'Variation héréditaire'], C.blue) +
          arrow(205, 125, 290, 70, C.green) + arrow(205, 180, 290, 245, C.violet) +
          box(295, 25, 320, 85, ['Sélection dans un milieu donné', 'Succès reproductif différent', '→ fréquences parfois modifiées'], C.green) +
          box(295, 210, 320, 85, ['Dérive : échantillonnage aléatoire', 'Effet souvent marqué', 'dans une petite population'], C.violet) +
          text(320, 160, 'Aucun organisme ne choisit une mutation utile.', C.orange, 'middle', 17);
        return view('Distinguer sélection et hasard', svg, 'Les fréquences des variants peuvent changer entre générations sous plusieurs mécanismes, qui peuvent agir ensemble. La sélection dépend du milieu et du succès reproductif ; la dérive comporte un échantillonnage aléatoire. Le schéma ne prédit aucun résultat numérique ni direction obligatoire.', ['Évolution : changement d’une population', 'Ni intention, ni échelle de progrès']);
      }
      case 'b-regulation': {
        svg = box(20, 40, 175, 85, ['Glycémie augmente', 'Variable perturbée'], C.orange) +
          arrow(200, 82, 235, 82, C.orange) + box(240, 40, 170, 85, ['Détection', 'Réponse hormonale'], C.blue) +
          arrow(415, 82, 450, 82) + box(455, 40, 165, 85, ['Effecteurs', 'Utiliser / stocker', 'du glucose'], C.green) +
          arrow(535, 130, 535, 220, C.green) + box(240, 220, 290, 65, ['Glycémie tend à diminuer'], C.green) +
          arrow(235, 252, 108, 252, C.violet) + arrow(108, 250, 108, 130, C.violet) + text(110, 283, 'opposition à la hausse', C.violet, 'middle', 14);
        return view('Vérifier le sens d’un rétrocontrôle négatif', svg, 'Boucle qualitative simplifiée après une hausse de glycémie. La réponse s’oppose à la perturbation initiale ; « négatif » ne signifie pas nuisible. Les valeurs fluctuent et la régulation réelle dépend de plusieurs organes et signaux.', ['Variable → détection → signal → effecteurs', 'Réponse opposée à la perturbation']);
      }
      case 'b-reproduction': {
        svg = box(20, 55, 160, 75, ['Deux gamètes', 'Apports génétiques'], C.blue) + arrow(185, 92, 235, 92) +
          box(240, 55, 160, 75, ['Zygote', 'Fécondation'], C.violet) + arrow(405, 92, 455, 92, C.green) +
          box(460, 55, 160, 75, ['Divisions', 'Développement'], C.green) +
          arrow(535, 135, 430, 210, C.green) + arrow(535, 135, 555, 210, C.orange) +
          box(330, 215, 175, 70, ['Cellule nerveuse', 'Gènes exprimés :', 'ensemble particulier'], C.green) +
          box(515, 215, 110, 70, ['Cellule', 'musculaire'], C.orange) +
          label(145, 220, ['Génome souvent très proche,', 'expression et fonctions', 'différentes selon les cellules.'], C.ink);
        return view('Relier fécondation, développement et différenciation', svg, 'Parcours simplifié d’un développement sexué ; il ne représente pas toutes les étapes ni toutes les espèces. Des cellules peuvent partager un génome très proche et exprimer des ensembles de gènes différents. La reproduction asexuée existe aussi et n’exclut pas les mutations.', ['Différenciation ≠ perte obligatoire de tous les gènes inutilisés']);
      }
    }
    return null;
  }

  function supports(chapterId) { return chapterIds.includes(chapterId); }
  function create(chapter, options = {}) {
    const chapterId = typeof chapter === 'string' ? chapter : chapter?.id;
    if (!supports(chapterId)) return null;
    const key = options.key || chapterId;
    let state = states.get(key);
    if (!state || state.chapterId !== chapterId) { state = { chapterId, params: {} }; states.set(key, state); }
    const initial = render(chapterId, state.params);
    const section = document.createElement('section'); section.className = 'learning-visual subject-visual science-visual';
    const heading = document.createElement('h4'); heading.className = 'visual-heading'; heading.textContent = initial.title; section.append(heading);
    const canvas = document.createElement('div'); canvas.className = 'visual-canvas';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 640 330'); svg.setAttribute('role', 'img');
    const uid = `science-visual-${++serial}`; svg.setAttribute('aria-labelledby', `${uid}-title ${uid}-desc`); canvas.append(svg); section.append(canvas);
    const controls = document.createElement('div'); controls.className = 'visual-controls';
    const controlNodes = initial.controls.map(control => {
      const row = document.createElement('label'); row.className = 'visual-control';
      const title = document.createElement('span'); title.textContent = control.label;
      const input = document.createElement(control.type === 'select' ? 'select' : 'input'); input.setAttribute('aria-label', control.label);
      if (control.type === 'select') control.options.forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; input.append(option); });
      else { input.type = 'range'; input.min = control.min; input.max = control.max; input.step = control.step; }
      const output = document.createElement('output'); row.append(title, input, output); controls.append(row);
      input.addEventListener(control.type === 'select' ? 'change' : 'input', () => { state.params[control.key] = control.type === 'select' ? input.value : Number(input.value); update(); });
      return { control, input, output };
    });
    if (controlNodes.length) section.append(controls);
    const readout = document.createElement('div'); readout.className = 'visual-readout'; readout.setAttribute('aria-live', 'polite'); readout.setAttribute('aria-atomic', 'true'); section.append(readout);
    const caption = document.createElement('p'); caption.className = 'visual-caption'; section.append(caption);
    if (controlNodes.length) {
      const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'button-quiet'; reset.textContent = 'Réinitialiser le schéma';
      reset.addEventListener('click', () => { state.params = {}; update(); }); section.append(reset);
    }
    function update() {
      const current = render(chapterId, state.params);
      svg.innerHTML = `<title id="${uid}-title">${escape(current.title)}</title><desc id="${uid}-desc">${escape(current.description)}</desc><g font-family="system-ui, sans-serif" font-size="15">${current.svg}</g>`;
      readout.textContent = current.readout.join(' · '); caption.textContent = current.caption; state.description = current.description;
      controlNodes.forEach(({ control, input, output }) => { const value = state.params[control.key] ?? control.value; input.value = String(value); output.textContent = typeof value === 'number' ? fmt(value) : value; if (control.type !== 'select') input.setAttribute('aria-valuetext', output.textContent); });
    }
    update(); return section;
  }
  function describe(key) { return states.get(key)?.description || ''; }
  const api = { chapterIds, supports, render, compute, create, describe };
  root.GymScienceVisuals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
