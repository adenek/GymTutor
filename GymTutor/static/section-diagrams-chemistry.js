/* Représentations complémentaires de chimie, dessinées localement. */
(function (root) {
  'use strict';

  function atom(d, x, y, symbol, r = 18) {
    const color = ({ O: d.C.red, H: d.C.blue, C: d.C.ink, N: d.C.purple, Na: d.C.orange, Cl: d.C.green })[symbol] || d.C.purple;
    d.circle(x, y, r, '#ffffff', color);
    d.text(x, y + 6, symbol, color, r < 15 ? 14 : 18);
  }
  function water(d, x, y, scale = 1) {
    d.line(x, y, x - 25 * scale, y + 31 * scale, d.C.ink, 2);
    d.line(x, y, x + 25 * scale, y + 31 * scale, d.C.ink, 2);
    atom(d, x, y, 'O', 16 * scale);
    atom(d, x - 25 * scale, y + 31 * scale, 'H', 12 * scale);
    atom(d, x + 25 * scale, y + 31 * scale, 'H', 12 * scale);
  }
  function vessel(d, x, y, width, height, fill = '#e5efff') {
    d.rect(x + 2, y + height * 0.3, width - 4, height * 0.7 - 2, fill, 'none', 0);
    d.path(`M${x} ${y} V${y + height} H${x + width} V${y}`, 'none', d.C.ink, 3);
    d.line(x + 2, y + height * 0.3, x + width - 2, y + height * 0.3, d.C.blue, 1);
  }
  function chain(d, points, symbols, width = 3) {
    for (let i = 1; i < points.length; i++) d.line(...points[i - 1], ...points[i], d.C.ink, width);
    points.forEach(([x, y], i) => atom(d, x, y, symbols[i]));
  }
  function ring(d, cx, cy, radius, count, color = d.C.blue) {
    d.circle(cx, cy, radius, 'none', d.C.line);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / count;
      d.circle(cx + radius * Math.cos(a), cy + radius * Math.sin(a), 5, color);
    }
  }
  function axis(d, x, y, width, height, horizontal, vertical) {
    d.arrow(x, y, x + width, y, d.C.muted);
    d.arrow(x, y, x, y - height, d.C.muted);
    d.text(x + width, y + 28, horizontal, d.C.muted, 16, 'end');
    d.text(x, y - height - 14, vertical, d.C.muted, 16, 'start');
  }

  root.GymSectionDiagrams.addDiagrams({
    'c-matiere': [{
      section: 'Distinguer espèce et aspect',
      title: 'Un seul aspect ne signifie pas une seule espèce',
      caption: 'Chaque symbole représente ici une particule. À gauche, toutes les particules sont des molécules H₂O : c’est un corps pur composé. À droite, deux espèces sont réparties dans une même phase : c’est un mélange homogène. Les particules sont agrandies et leur nombre est illustratif.',
      height: 300,
      draw(d) {
        vessel(d, 60, 60, 200, 160); vessel(d, 380, 60, 200, 160);
        [[110, 125], [195, 125], [150, 178]].forEach(([x, y]) => water(d, x, y, 0.65));
        [[430, 125], [515, 125], [470, 178]].forEach(([x, y]) => water(d, x, y, 0.65));
        [[475, 145], [545, 190]].forEach(([x, y]) => { d.circle(x, y, 10, '#ffe3b8', d.C.orange); d.text(x, y + 5, 'S', d.C.orange, 13); });
        d.text(160, 28, 'Corps pur', d.C.blue, 21); d.text(480, 28, 'Mélange homogène', d.C.green, 21);
        d.words(160, 258, ['Une seule espèce', 'exemple : eau pure'], d.C.blue, 18);
        d.words(480, 258, ['Plusieurs espèces', 'S : soluté symbolique'], d.C.green, 18);
      }
    }, {
      section: 'Observer avec méthode',
      title: 'Le visible et le microscopique apportent des informations différentes',
      caption: 'Deux liquides peuvent être aussi limpides l’un que l’autre tout en ayant des compositions différentes. Une observation de limpidité ne suffit donc pas à conclure « eau pure ». Les agrandissements sont des modèles de composition connus, pas ce que l’œil permet de voir.',
      height: 300,
      draw(d) {
        for (const [x, label] of [[85, 'Échantillon A'], [365, 'Échantillon B']]) {
          vessel(d, x, 48, 110, 114);
          d.text(x + 55, 27, label, d.C.ink, 18);
          d.text(x + 55, 191, 'Limpide', d.C.blue, 18);
          d.line(x + 110, 105, x + 143, 105, d.C.muted, 2, '5 4');
          d.circle(x + 178, 105, 46, '#ffffff', d.C.muted);
          d.dots(x + 157, 85, 6, d.C.blue, 3, 18, 5);
        }
        d.circle(531, 126, 6, d.C.orange); d.circle(566, 125, 6, d.C.orange);
        d.text(320, 242, 'Observation : un seul aspect visible', d.C.ink, 21);
        d.text(320, 275, 'Composition : à établir avec d’autres données', d.C.purple, 20);
      }
    }],
    'c-atome': [{
      section: 'Lire une moyenne isotopique',
      title: 'Une moyenne pondérée n’est pas un nouvel isotope',
      caption: 'Échantillon fictif de dix atomes d’un même élément : huit ont une masse proche de 10 u et deux une masse proche de 11 u. La moyenne approchée est 0,8 × 10 + 0,2 × 11 = 10,2 u. Aucun atome du dessin ne pèse 10,2 u. Les masses sont arrondies pour isoler le calcul.',
      height: 290,
      draw(d) {
        for (let i = 0; i < 10; i++) {
          const x = 70 + (i % 5) * 125, y = 76 + Math.floor(i / 5) * 85;
          const heavy = i >= 8;
          d.circle(x, y, 27, heavy ? '#f0e5fa' : '#e5eeff', heavy ? d.C.purple : d.C.blue);
          d.text(x, y + 6, heavy ? '11 u' : '10 u', heavy ? d.C.purple : d.C.blue, 17);
        }
        d.text(320, 222, '8 × 10 u + 2 × 11 u', d.C.ink, 22);
        d.line(173, 235, 467, 235, d.C.ink, 2);
        d.text(320, 265, '10 atomes  →  moyenne : 10,2 u', d.C.green, 21);
      }
    }],
    'c-periodique': [{
      section: 'Relier famille et couche externe',
      title: 'Comparer les électrons de la couche externe',
      caption: 'Schémas de couche externe seulement : Na possède un électron de valence, Cl en possède sept, Ar huit. Les couches internes ne sont pas représentées. Les points aident à reconnaître les groupes 1, 17 et 18 ; ils ne sont pas des positions fixes d’électrons. L’hélium a une couche complète avec deux électrons.',
      height: 270,
      draw(d) {
        for (const [cx, symbol, count, family] of [[110, 'Na', 1, 'Groupe 1'], [320, 'Cl', 7, 'Groupe 17'], [530, 'Ar', 8, 'Groupe 18']]) {
          d.text(cx, 30, family, d.C.ink, 21);
          ring(d, cx, 126, 62, count);
          d.text(cx, 134, symbol, d.C.ink, 28);
          d.text(cx, 235, count + ' électron' + (count > 1 ? 's' : ''), d.C.blue, 20);
        }
      }
    }, {
      section: 'Lire des tendances, pas des certitudes',
      title: 'Deux tendances globalement opposées dans le tableau',
      caption: 'Le cadre représente les directions dans le tableau périodique, pas les valeurs mesurées : le rayon atomique augmente globalement vers le bas et la gauche ; l’électronégativité augmente globalement vers le haut et la droite. Ces tendances ont des exceptions et dépendent de la définition utilisée ; les gaz nobles ne sont pas inclus dans la tendance d’électronégativité usuelle.',
      height: 300,
      draw(d) {
        d.rect(135, 47, 370, 165, '#f4f6fc', d.C.line, 0);
        for (let x = 135; x <= 505; x += 74) d.line(x, 47, x, 212, d.C.line, 1);
        for (let y = 47; y <= 212; y += 55) d.line(135, y, 505, y, d.C.line, 1);
        d.arrow(475, 85, 183, 85, d.C.blue, 4); d.arrow(183, 85, 183, 190, d.C.blue, 4);
        d.arrow(248, 176, 457, 176, d.C.orange, 4); d.arrow(457, 176, 457, 66, d.C.orange, 4);
        d.text(320, 29, 'Tableau : périodes → ; groupes ↓', d.C.muted, 17);
        d.line(75, 250, 121, 250, d.C.blue, 4); d.text(135, 256, 'Rayon croissant', d.C.blue, 19, 'start');
        d.line(335, 250, 381, 250, d.C.orange, 4); d.text(395, 256, 'Électronégativité', d.C.orange, 19, 'start');
        d.text(320, 287, 'Des tendances à contextualiser', d.C.muted, 18);
      }
    }],
    'c-liaisons': [{
      section: 'Partager ou organiser des charges',
      title: 'Paire partagée ou réseau d’ions',
      caption: 'À gauche, la liaison H–H est une paire de deux électrons partagée. À droite, une coupe symbolique d’un réseau de Na⁺ et Cl⁻ alternés : NaCl donne un rapport 1:1, pas des paires moléculaires isolées. Les distances et rayons sont schématiques.',
      height: 300,
      draw(d) {
        d.text(158, 30, 'Liaison covalente', d.C.blue, 21); d.text(478, 30, 'Réseau ionique', d.C.green, 21);
        d.circle(115, 145, 57, 'none', d.C.line); d.circle(200, 145, 57, 'none', d.C.line);
        d.text(90, 153, 'H', d.C.ink, 28); d.text(225, 153, 'H', d.C.ink, 28);
        d.circle(158, 134, 5, d.C.blue); d.circle(158, 156, 5, d.C.blue);
        for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
          const plus = (row + col) % 2 === 0, x = 380 + col * 63, y = 83 + row * 63;
          d.circle(x, y, 25, plus ? '#fff0dd' : '#e7f4ed', plus ? d.C.orange : d.C.green);
          d.text(x, y + 5, plus ? 'Na⁺' : 'Cl⁻', plus ? d.C.orange : d.C.green, 16);
        }
        d.text(158, 269, '2 électrons partagés', d.C.blue, 18); d.text(475, 269, 'De nombreux voisins', d.C.green, 18);
      }
    }, {
      section: 'Distinguer les interactions',
      title: 'Dans l’eau, distinguer deux types de liens',
      caption: 'Les traits pleins O–H représentent les liaisons covalentes au sein de chaque molécule. Le pointillé O···H représente une liaison hydrogène entre deux molécules. Lors de la vaporisation ordinaire, les molécules H₂O subsistent : on ne les transforme pas en H₂ et O₂.',
      height: 290,
      draw(d) {
        water(d, 140, 106, 1.3);
        d.line(340, 106, 384, 106, d.C.ink, 3); d.line(384, 106, 416, 145, d.C.ink, 3);
        atom(d, 340, 106, 'H', 16); atom(d, 384, 106, 'O', 21); atom(d, 416, 145, 'H', 16);
        d.line(162, 106, 321, 106, d.C.purple, 3, '6 6');
        d.text(246, 78, 'Liaison hydrogène', d.C.purple, 18);
        d.arrow(75, 211, 112, 145, d.C.blue, 2); d.text(127, 244, 'Liaisons O–H', d.C.blue, 18);
        d.arrow(484, 211, 410, 143, d.C.blue, 2); d.text(477, 244, 'Liaisons O–H', d.C.blue, 18);
        d.text(320, 278, 'Entre molécules ≠ au sein d’une molécule', d.C.ink, 20);
      }
    }],
    'c-reactions': [{
      section: 'Décrire une transformation',
      title: 'Dans un système fermé, la matière ne s’échappe pas',
      caption: 'Les deux récipients fermés contiennent le même nombre de chaque type d’atome, assemblés autrement après réaction. La masse totale reste identique, même si les espèces changent. Les symboles A et B désignent des atomes fictifs ; il s’agit d’un bilan de modèle et non d’une expérience proposée.',
      height: 300,
      draw(d) {
        for (const x of [40, 390]) { d.rect(x, 70, 210, 145, '#f4f6fc', d.C.ink, 10); d.rect(x - 5, 53, 220, 18, '#dfe6f3', d.C.ink, 3); }
        const a = (x, y) => { d.circle(x, y, 17, '#e5eeff', d.C.blue); d.text(x, y + 6, 'A', d.C.blue, 17); };
        const b = (x, y) => { d.circle(x, y, 17, '#fff0dd', d.C.orange); d.text(x, y + 6, 'B', d.C.orange, 17); };
        a(95, 108); a(180, 108); b(95, 173); b(180, 173);
        for (const y of [108, 173]) { d.line(450, y, 520, y, d.C.ink, 3); a(450, y); b(520, y); }
        d.arrow(270, 141, 370, 141, d.C.purple, 3);
        d.text(145, 28, 'Avant', d.C.ink, 22); d.text(495, 28, 'Après', d.C.ink, 22);
        d.text(145, 259, '2 A + 2 B', d.C.blue, 22); d.text(495, 259, '2 AB', d.C.green, 22);
        d.text(320, 290, 'Même masse totale', d.C.green, 21);
      }
    }],
    'c-mole': [{
      section: 'Préciser ce que l’on compte',
      title: 'Une mole compte des entités qu’il faut nommer',
      caption: 'Une mole d’atomes He et une mole de molécules H₂O contiennent chacune exactement Nₐ = 6,02214076 × 10²³ entités spécifiées. Dans 1 mol de molécules H₂O, il y a aussi 2 mol d’atomes H et 1 mol d’atomes O. Les quelques dessins sont des symboles de lots contenant immensément plus d’entités.',
      height: 290,
      draw(d) {
        d.rect(35, 54, 250, 150, '#f4f6fc', d.C.line, 10); d.rect(355, 54, 250, 150, '#f4f6fc', d.C.line, 10);
        [[91, 101], [165, 141], [236, 100]].forEach(([x, y]) => atom(d, x, y, 'He', 21));
        [[411, 96], [486, 141], [557, 96]].forEach(([x, y]) => water(d, x, y, 0.6));
        d.text(160, 29, '1 mol d’atomes He', d.C.purple, 21); d.text(480, 29, '1 mol de molécules H₂O', d.C.blue, 21);
        d.text(160, 239, 'Nₐ atomes', d.C.purple, 22); d.text(480, 239, 'Nₐ molécules', d.C.blue, 22);
        d.text(320, 278, 'Même nombre d’entités ; masses différentes', d.C.ink, 20);
      }
    }, {
      section: 'Contrôler le résultat',
      title: 'La quantité de matière est proportionnelle au nombre d’entités',
      caption: 'Avec Nₐ arrondi à 6,02 × 10²³ mol⁻¹, 0,5 mol correspond à 3,01 × 10²³ entités et 1 mol à 6,02 × 10²³. Le graphique est une droite passant par l’origine : N = nNₐ. L’axe vertical donne N en multiples de 10²³ ; N est un nombre sans unité.',
      height: 320,
      draw(d) {
        const px = n => 90 + 460 * n, py = n => 245 - 175 * n;
        axis(d, 90, 245, 480, 185, 'n (mol)', 'N (× 10²³)');
        d.line(px(0), py(0), px(1), py(1), d.C.blue, 4);
        for (const [n, label] of [[0.5, '3,01'], [1, '6,02']]) {
          d.line(px(n), 245, px(n), py(n), d.C.muted, 1, '5 4'); d.line(90, py(n), px(n), py(n), d.C.muted, 1, '5 4');
          d.circle(px(n), py(n), 6, d.C.orange); d.text(px(n), 277, String(n).replace('.', ','), d.C.ink, 17);
          d.text(76, py(n) + 6, label, d.C.ink, 17, 'end');
        }
        d.text(375, 38, 'N = n × Nₐ', d.C.blue, 24);
        d.text(90, 277, '0', d.C.ink, 17); d.text(320, 311, '0,5 mol → un demi-lot d’entités', d.C.green, 20);
      }
    }],
    'c-solutions': [{
      section: 'Relier quantité et volume final',
      title: 'Comparer des portions de même volume',
      caption: 'Les deux récipients représentent chacun 1 L de solution. Un point symbolise le même petit lot de soluté dans les deux dessins : douze points correspondent donc à une quantité de soluté trois fois plus grande que quatre points, et à une concentration trois fois plus grande. Le volume à utiliser est celui de la solution finale.',
      height: 280,
      draw(d) {
        vessel(d, 70, 53, 180, 157); vessel(d, 390, 53, 180, 157);
        d.dots(120, 122, 4, d.C.purple, 2, 38, 6); d.dots(420, 116, 12, d.C.purple, 4, 35, 6);
        d.text(160, 29, 'V = 1 L', d.C.blue, 22); d.text(480, 29, 'V = 1 L', d.C.blue, 22);
        d.text(160, 249, 'c = n / 1 L', d.C.purple, 22); d.text(480, 249, 'c = 3n / 1 L', d.C.purple, 22);
        d.arrow(272, 138, 368, 138, d.C.orange, 3); d.text(320, 109, 'n × 3', d.C.orange, 20);
      }
    }],
    'c-acides-bases': [{
      section: 'Suivre un proton',
      title: 'L’acide cède le proton que la base capte',
      caption: 'Le modèle générique AH + B → A⁻ + BH⁺ suit un proton H⁺, pas un électron. AH/A⁻ et BH⁺/B forment deux couples acide-base. En solution aqueuse, un proton est solvaté et représenté couramment par H₃O⁺ ; la flèche courbe de ce dessin sert seulement à suivre le transfert de H⁺.',
      height: 280,
      draw(d) {
        d.circle(90, 123, 32, '#f1e7fa', d.C.purple); d.text(90, 130, 'A', d.C.purple, 25);
        d.line(122, 123, 156, 123, d.C.ink, 3); atom(d, 173, 123, 'H', 19);
        d.circle(287, 123, 32, '#e6f4ee', d.C.green); d.text(287, 131, 'B', d.C.green, 25);
        d.text(231, 130, '+', d.C.ink, 27);
        d.arrow(326, 123, 369, 123, d.C.muted, 3);
        d.circle(413, 123, 30, '#f1e7fa', d.C.purple); d.text(413, 130, 'A⁻', d.C.purple, 24);
        d.text(465, 130, '+', d.C.ink, 27);
        d.circle(532, 123, 40, '#e6f4ee', d.C.green); d.text(532, 131, 'BH⁺', d.C.green, 24);
        d.path('M175 88 Q230 5 282 81', 'none', d.C.orange, 3); d.arrow(277, 67, 282, 81, d.C.orange, 3);
        d.text(230, 27, 'H⁺', d.C.orange, 24);
        d.words(128, 211, ['AH : acide', 'cède H⁺'], d.C.purple, 20); d.words(286, 211, ['B : base', 'capte H⁺'], d.C.green, 20);
        d.text(492, 235, 'Produits du transfert', d.C.muted, 17);
      }
    }, {
      section: 'Raisonner à l’équivalence',
      title: 'L’équivalence compare les quantités introduites',
      caption: 'Pour la neutralisation H₃O⁺ + OH⁻ → 2 H₂O, le rapport est 1:1 : les quantités introduites selon cette équation sont égales à l’équivalence. Les quatre points de chaque côté symbolisent des lots égaux. Le dessin ne fixe pas le pH d’équivalence, qui dépend des espèces et des conditions.',
      height: 290,
      draw(d) {
        d.text(140, 31, 'H₃O⁺ introduit', d.C.orange, 21); d.text(500, 31, 'OH⁻ introduit', d.C.blue, 21);
        for (let i = 0; i < 4; i++) {
          const y = 76 + i * 43;
          d.circle(140, y, 13, '#ffead0', d.C.orange); d.text(140, y + 5, '+', d.C.orange, 19);
          d.circle(500, y, 13, '#e6edff', d.C.blue); d.text(500, y + 5, '−', d.C.blue, 19);
          d.line(162, y, 478, y, d.C.line, 2, '6 5');
        }
        d.text(320, 110, '1 pour 1', d.C.green, 24); d.text(320, 190, 'n acide = n base', d.C.green, 20);
        d.text(320, 269, 'Proportions de l’équation respectées', d.C.ink, 21);
      }
    }],
    'c-redox': [{
      section: 'Attribuer des nombres d’oxydation',
      title: 'Les nombres d’oxydation doivent retrouver la charge totale',
      caption: 'Pour H₂O, les nombres d’oxydation usuels sont +I pour H et −II pour O : 2 × (+I) + (−II) = 0. Pour H₂O₂, l’oxygène est à −I : 2 × (+I) + 2 × (−I) = 0. Ces nombres sont des conventions de bilan, pas les charges réelles des atomes dans ces molécules.',
      height: 310,
      draw(d) {
        water(d, 151, 110, 1.3); d.text(151, 37, 'H₂O', d.C.ink, 26);
        d.text(151, 80, '−II', d.C.red, 18); d.text(86, 187, '+I', d.C.blue, 18); d.text(215, 187, '+I', d.C.blue, 18);
        chain(d, [[381, 165], [430, 113], [499, 113], [548, 165]], ['H', 'O', 'O', 'H']);
        d.text(465, 37, 'H₂O₂ : peroxyde', d.C.ink, 23);
        d.text(430, 80, '−I', d.C.red, 18); d.text(499, 80, '−I', d.C.red, 18); d.text(375, 209, '+I', d.C.blue, 18); d.text(553, 209, '+I', d.C.blue, 18);
        d.text(151, 253, '2 × (+I) − II = 0', d.C.green, 20); d.text(465, 253, '2 × (+I) + 2 × (−I) = 0', d.C.green, 20);
        d.text(320, 296, 'La somme vaut la charge de l’espèce', d.C.ink, 20);
      }
    }, {
      section: 'Équilibrer atomes et charges',
      title: 'Les électrons cédés doivent être tous captés',
      caption: 'Bilan symbolique : Zn → Zn²⁺ + 2 e⁻ et Cu²⁺ + 2 e⁻ → Cu donnent Zn + Cu²⁺ → Zn²⁺ + Cu. Les deux électrons se compensent lors de l’addition ; les nombres d’atomes et la charge totale +2 sont conservés. Les flèches montrent un transfert de bilan, sans représenter un montage expérimental.',
      height: 310,
      draw(d) {
        d.circle(100, 106, 34, '#fff0dd', d.C.orange); d.text(100, 114, 'Zn', d.C.orange, 25);
        d.arrow(146, 106, 252, 106, d.C.orange, 3); d.circle(298, 106, 39, '#fff0dd', d.C.orange); d.text(298, 114, 'Zn²⁺', d.C.orange, 24);
        d.circle(100, 223, 39, '#e7f4ed', d.C.green); d.text(100, 231, 'Cu²⁺', d.C.green, 24);
        d.arrow(146, 223, 252, 223, d.C.green, 3); d.circle(298, 223, 34, '#e7f4ed', d.C.green); d.text(298, 231, 'Cu', d.C.green, 25);
        d.arrow(363, 106, 516, 106, d.C.blue, 3); d.arrow(516, 106, 516, 223, d.C.blue, 3); d.arrow(516, 223, 361, 223, d.C.blue, 3);
        d.circle(445, 106, 8, d.C.blue); d.circle(476, 106, 8, d.C.blue); d.text(457, 70, '2 e⁻', d.C.blue, 23);
        d.text(320, 28, 'Oxydation du Zn + réduction de Cu²⁺', d.C.ink, 21);
        d.text(320, 294, 'Zn + Cu²⁺ → Zn²⁺ + Cu', d.C.ink, 24);
      }
    }],
    'c-organique': [{
      section: 'Construire le squelette carboné',
      title: 'Le carbone compte quatre ordres de liaison',
      caption: 'Dans CH₄, quatre liaisons simples entourent C. Dans C₂H₄, chaque carbone a une liaison double C=C et deux liaisons simples C–H : 2 + 1 + 1 = 4. Ces dessins plans montrent le compte des liaisons ; CH₄ est tétraédrique dans l’espace.',
      height: 300,
      draw(d) {
        const cx = 155, cy = 145;
        for (const [x, y] of [[155, 73], [155, 217], [83, 145], [227, 145]]) { d.line(cx, cy, x, y, d.C.ink, 3); atom(d, x, y, 'H'); }
        atom(d, cx, cy, 'C', 22); d.text(cx, 29, 'CH₄', d.C.ink, 26);
        d.line(421, 139, 509, 139, d.C.ink, 3); d.line(421, 151, 509, 151, d.C.ink, 3);
        for (const [x, dx] of [[421, -45], [509, 45]]) {
          for (const dy of [-60, 60]) { d.line(x, 145, x + dx, 145 + dy, d.C.ink, 3); atom(d, x + dx, 145 + dy, 'H'); }
          atom(d, x, 145, 'C', 22);
        }
        d.text(465, 29, 'C₂H₄', d.C.ink, 26);
        d.text(155, 280, '1 + 1 + 1 + 1 = 4', d.C.green, 21); d.text(465, 280, '2 + 1 + 1 = 4 pour chaque C', d.C.green, 18);
      }
    }, {
      section: 'Utiliser une formule avec ses conditions',
      title: 'Une chaîne saturée et un cycle ne comptent pas les mêmes H',
      caption: 'Le propane CH₃–CH₂–CH₃ est un alcane acyclique saturé : C₃H₈ suit CₙH₂ₙ₊₂. Fermer une chaîne de trois carbones par une liaison supplémentaire donne le cyclopropane (CH₂)₃ : C₃H₆. Les formules regroupent les hydrogènes autour de chaque carbone ; le cycle est dessiné sans représenter ses angles de liaison réels.',
      height: 290,
      draw(d) {
        d.text(158, 30, 'Chaîne ouverte', d.C.blue, 22); d.text(475, 30, 'Cycle', d.C.orange, 22);
        d.line(63, 135, 158, 135, d.C.ink, 3); d.line(158, 135, 253, 135, d.C.ink, 3);
        for (const [x, label] of [[63, 'CH₃'], [158, 'CH₂'], [253, 'CH₃']]) { d.rect(x - 35, 113, 70, 44, '#ffffff', d.C.line, 5); d.text(x, 142, label, d.C.blue, 20); }
        const points = [[475, 83], [404, 190], [546, 190]];
        d.path('M475 83 L404 190 L546 190 Z', 'none', d.C.ink, 3);
        for (const [x, y] of points) { d.rect(x - 32, y - 20, 64, 40, '#ffffff', d.C.line, 5); d.text(x, y + 7, 'CH₂', d.C.orange, 20); }
        d.words(158, 238, ['C₃H₈', '2 × 3 + 2 = 8 H'], d.C.blue, 20);
        d.words(475, 238, ['C₃H₆', '6 H ; un cycle'], d.C.orange, 20);
      }
    }],
    'c-biochimie': [{
      section: 'Repérer les grandes familles',
      title: 'Reconnaître trois organisations de biomolécules',
      caption: 'Un glucide peut réunir plusieurs unités de sucre ; un phospholipide possède une tête polaire et deux queues hydrophobes ; une protéine est une chaîne d’acides aminés repliée. Ces symboles d’organisation ne sont pas des formules moléculaires. Tous les lipides ne sont pas des phospholipides ni des polymères.',
      height: 320,
      draw(d) {
        d.text(110, 28, 'Glucide', d.C.blue, 22); d.text(320, 28, 'Phospholipide', d.C.orange, 21); d.text(530, 28, 'Protéine', d.C.purple, 22);
        const hexagon = (x, y) => d.path(`M${x - 25} ${y} L${x - 13} ${y - 22} H${x + 13} L${x + 25} ${y} L${x + 13} ${y + 22} H${x - 13} Z`, '#e4edff', d.C.blue, 2);
        d.line(61, 110, 110, 149, d.C.ink, 3); d.line(110, 149, 159, 110, d.C.ink, 3); hexagon(61, 110); hexagon(110, 149); hexagon(159, 110);
        d.circle(320, 91, 26, '#fff0dd', d.C.orange); d.path('M308 117 L296 150 L308 182 L296 215', 'none', d.C.orange, 6); d.path('M332 117 L344 150 L332 182 L344 215', 'none', d.C.orange, 6);
        const pts = [[483, 82], [514, 73], [546, 92], [565, 123], [548, 151], [516, 159], [494, 140], [501, 111], [533, 115], [553, 184]];
        for (let i = 1; i < pts.length; i++) d.line(...pts[i - 1], ...pts[i], d.C.purple, 4);
        pts.forEach(([x, y]) => d.circle(x, y, 8, '#e7d8f6', d.C.purple));
        d.words(110, 253, ['Unités de sucre', 'assemblées'], d.C.blue, 18);
        d.words(320, 253, ['Tête polaire', '+ deux queues'], d.C.orange, 18);
        d.words(530, 253, ['Chaîne d’acides', 'aminés repliée'], d.C.purple, 18);
      }
    }, {
      section: 'Relier structure et conditions',
      title: 'Changer le repliement peut changer le site actif',
      caption: 'Une forte perturbation du milieu peut déplier une protéine et modifier son site actif, ce qui peut réduire son activité enzymatique. Le dessin conserve la même chaîne avant et après : le repliement change, sans supposer la rupture des liaisons de la chaîne. Une baisse d’activité ne prouve pas à elle seule une dénaturation.',
      height: 300,
      draw(d) {
        const folded = [[72, 136], [85, 96], [127, 76], [171, 90], [184, 125], [167, 161], [128, 173], [105, 144], [123, 119], [150, 128], [190, 190]];
        const unfolded = [[381, 115], [405, 151], [429, 122], [453, 159], [477, 129], [501, 168], [525, 139], [549, 177], [573, 146], [596, 183], [612, 166]];
        for (const points of [folded, unfolded]) {
          for (let i = 1; i < points.length; i++) d.line(...points[i - 1], ...points[i], d.C.purple, 5);
          points.forEach(([x, y]) => d.circle(x, y, 6, '#e7d8f6', d.C.purple));
        }
        d.path('M133 79 L156 49 L180 78', '#fff0dd', d.C.orange, 2);
        d.text(141, 28, 'Structure repliée', d.C.purple, 22); d.text(496, 28, 'Structure perturbée', d.C.purple, 22);
        d.arrow(222, 139, 349, 139, d.C.orange, 3); d.words(286, 76, ['Milieu fortement', 'perturbé'], d.C.orange, 17);
        d.words(145, 249, ['Site actif organisé'], d.C.green, 19); d.words(497, 249, ['Site actif modifié'], d.C.orange, 19);
        d.text(320, 288, 'La structure influence la fonction', d.C.ink, 21);
      }
    }]
  });
})(globalThis);
