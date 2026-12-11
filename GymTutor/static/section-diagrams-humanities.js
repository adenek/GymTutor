/* Schémas de section : mathématiques et lecture littéraire, sans réseau. */
(function (root) {
  'use strict';

  const chapters = {
    'm-nombres': { modelSection: 'Donner le même nom aux parts' },
    'm-proportions': { modelSection: 'Appliquer un pourcentage' },
    'm-puissances': { modelSection: 'Comprendre un exposant' },
    'm-expressions': { modelSection: 'Développer et regrouper' },
    'm-geometrie-plane': { modelSection: 'Reconnaître un triangle rectangle' },
    'm-constructions': { modelSection: 'Déplacer sans déformer' },
    'm-solides': { modelSection: 'Reconnaître une pointe ou une sphère' },
    'm-donnees': { modelSection: 'Résumer une liste de valeurs' },
    'm-logique': { modelSection: 'Réunir ou croiser des ensembles' },
    'm-inequations': { modelSection: 'Décrire les valeurs autorisées' },
    'm-equations-domaines': { modelSection: 'Mettre au carré avec prudence' },
    'm-espace': { modelSection: 'Mesurer par une perpendiculaire' },
    'm-vecteurs': { modelSection: 'Construire l’équation d’une droite' },
    'm-combinatoire': { modelSection: 'Choisir avec ou sans ordre' },
    'm-probabilites': { modelSection: 'Tenir compte de ce qui a déjà eu lieu' },
    'm-statistiques': { modelSection: 'Mesurer la dispersion autour de la moyenne' },
    'l-lire': { modelSection: 'Qui parle ?' },
    'l-genres': { modelSection: 'Faire jouer une action' },
    'l-poesie': { modelSection: 'Relier forme et sens' },
    'l-moyen-age': { modelSection: 'Plusieurs langues' },
    'l-humanisme-baroque': { modelSection: 'Lire à deux niveaux' },
    'l-renouveau': { modelSection: 'Développer les usages' },
    'l-romantisme': { modelSection: 'Lire les contrastes' },
    'l-realisme': { modelSection: 'Un regard composé' },
    'l-modernites': { modelSection: 'Préciser le cas de Kafka' },
    'l-entre-deux-guerres': { modelSection: 'Des paroles qui agissent' },
    'l-memoire': { modelSection: 'Raconter après' },
    'l-samizdat': { modelSection: 'Des circuits qui communiquent' }
  };

  function add(id, diagram) {
    (chapters[id] ||= {}).diagrams ||= [];
    chapters[id].diagrams.push(diagram);
  }

  add('m-nombres', {
    section: 'Lire les signes',
    title: 'Soustraire un négatif sur la droite des nombres',
    caption: 'On part de −1. Soustraire −3 revient à ajouter 3 : le déplacement de trois unités vers la droite conduit à 2. Une graduation représente toujours une unité.',
    height: 280,
    draw(d) {
      const { C } = d;
      const x = n => 80 + (n + 3) * 60;
      d.arrow(55, 180, 590, 180, C.muted);
      for (let n = -3; n <= 5; n++) {
        d.line(x(n), 172, x(n), 188, C.line);
        d.text(x(n), 216, String(n).replace('-', '−'), C.muted);
      }
      d.line(x(-1), 124, x(-1), 170, C.blue, 2, '5 5');
      d.line(x(2), 124, x(2), 170, C.green, 2, '5 5');
      d.arrow(x(-1), 119, x(2), 119, C.blue, 4);
      d.text(290, 83, '− (−3) = +3 : trois unités vers la droite', C.blue);
      d.circle(x(-1), 180, 7, C.blue);
      d.circle(x(2), 180, 7, C.green);
      d.text(x(-1), 252, 'Départ : −1', C.blue);
      d.text(x(2), 252, 'Arrivée : 2', C.green);
      d.text(320, 36, '−1 − (−3) = −1 + 3 = 2', C.ink, 23);
    }
  });

  add('m-equations', {
    section: 'Conserver une égalité',
    title: 'Agir de la même façon sur les deux membres',
    caption: 'Chaque bloc représente x et chaque point une unité. Retirer trois unités à chaque membre conserve l’égalité ; partager ensuite chacun en deux donne x = 3. La balance illustre ce calcul avec des quantités positives.',
    height: 350,
    draw(d) {
      const { C } = d;
      d.text(320, 32, '2x + 3 = 9', C.ink, 24);
      d.line(146, 98, 494, 98, C.ink, 4);
      d.path('M320 99 L295 200 L345 200 Z', C.light, C.line, 2);
      d.line(146, 98, 146, 157, C.line);
      d.line(494, 98, 494, 157, C.line);
      d.path('M61 157 Q146 187 231 157', 'none', C.blue, 3);
      d.path('M409 157 Q494 187 579 157', 'none', C.green, 3);
      d.rect(76, 118, 38, 35, C.light, C.blue, 5);
      d.rect(122, 118, 38, 35, C.light, C.blue, 5);
      d.text(95, 143, 'x', C.blue, 20);
      d.text(141, 143, 'x', C.blue, 20);
      d.dots(179, 132, 3, C.orange, 3, 15, 5);
      d.dots(462, 120, 9, C.green, 3, 20, 5);
      d.box(28, 230, 172, 65, ['2x + 3 = 9'], C.light);
      d.arrow(204, 262, 232, 262, C.blue);
      d.box(236, 230, 168, 65, ['2x = 6'], C.light);
      d.arrow(408, 262, 436, 262, C.blue);
      d.box(440, 230, 172, 65, ['x = 3'], C.light, C.green);
      d.text(216, 328, '−3 des deux côtés', C.muted, 17);
      d.text(424, 328, '÷2 des deux côtés', C.muted, 17);
    }
  });

  add('m-geometrie-plane', {
    section: 'Lire un angle dans un cercle',
    title: 'Deux angles qui interceptent le même arc',
    caption: 'L’arc AB en violet est commun aux deux angles. L’angle au centre AOB mesure 90° et l’angle inscrit ACB mesure 45°. Cette comparaison exige que les angles interceptent le même arc, celui qui ne contient pas C.',
    height: 330,
    draw(d) {
      const { C } = d;
      const ax = 242.218, ay = 227.782, bx = 397.782, by = 227.782;
      d.circle(320, 150, 110, 'none', C.line);
      d.path(`M${ax} ${ay} A110 110 0 0 0 ${bx} ${by}`, 'none', C.purple, 6);
      d.line(320, 40, ax, ay, C.blue, 3);
      d.line(320, 40, bx, by, C.blue, 3);
      d.line(320, 150, ax, ay, C.orange, 3);
      d.line(320, 150, bx, by, C.orange, 3);
      d.path('M308.52 67.72 A30 30 0 0 0 331.48 67.72', 'none', C.blue, 2);
      d.path('M300.20 169.80 A28 28 0 0 0 339.80 169.80', 'none', C.orange, 2);
      d.circle(320, 150, 4, C.orange);
      d.circle(320, 40, 4, C.blue);
      d.circle(ax, ay, 4, C.purple);
      d.circle(bx, by, 4, C.purple);
      d.text(320, 24, 'C', C.blue);
      d.text(321, 99, '45°', C.blue, 20);
      d.text(320, 143, 'O', C.orange);
      d.text(320, 198, '90°', C.orange, 20);
      d.text(222, 243, 'A', C.purple);
      d.text(418, 243, 'B', C.purple);
      d.text(320, 286, 'Même arc AB', C.purple, 19);
      d.text(320, 318, 'Angle au centre = 2 × angle inscrit', C.ink, 20);
    }
  });

  add('m-solides', {
    section: 'Déplier pour calculer une surface',
    title: 'Le patron d’un cylindre fermé',
    caption: 'La paroi latérale se déroule en un rectangle : sa longueur est le tour du disque, soit 2πr, et sa hauteur vaut h. Les deux disques ajoutent 2πr². Les dimensions du dessin sont schématiques.',
    height: 380,
    draw(d) {
      const { C } = d;
      d.rect(148, 135, 344, 110, C.light, C.blue, 0);
      d.circle(320, 83, 52, '#edf8f4', C.green);
      d.circle(320, 297, 52, '#edf8f4', C.green);
      d.line(320, 83, 372, 83, C.green);
      d.text(346, 74, 'r', C.green, 18);
      d.text(320, 195, 'Aire latérale : 2πrh', C.blue, 21);
      d.line(516, 135, 516, 245, C.orange);
      d.line(508, 135, 524, 135, C.orange);
      d.line(508, 245, 524, 245, C.orange);
      d.text(539, 196, 'h', C.orange, 21);
      d.text(320, 126, '2πr', C.blue, 18);
      d.text(320, 303, 'πr²', C.green, 20);
      d.words(92, 83, ['Deux bases', 'circulaires'], C.green, 17);
      d.line(150, 78, 257, 78, C.green, 2, '5 5');
      d.text(320, 375, 'Surface totale = 2πr² + 2πrh', C.ink, 22);
    }
  });

  add('m-inequations', {
    section: 'Lire une valeur absolue comme une distance',
    title: 'Être à moins de trois unités de 2',
    caption: 'Les nombres entre −1 et 5 sont à moins de trois unités du centre 2. Les cercles vides excluent les bornes, car leur distance au centre vaut exactement 3. Avec ≤ à la place de <, ces deux bornes seraient incluses.',
    height: 290,
    draw(d) {
      const { C } = d;
      const x = n => 80 + (n + 2) * 60;
      d.text(320, 36, '|x − 2| < 3', C.ink, 24);
      d.arrow(47, 172, 591, 172, C.muted);
      for (let n = -2; n <= 6; n++) {
        d.line(x(n), 163, x(n), 181, C.line);
        d.text(x(n), 211, String(n).replace('-', '−'), C.muted);
      }
      d.line(x(-1), 172, x(5), 172, C.blue, 7);
      d.circle(x(-1), 172, 8, 'white', C.blue);
      d.circle(x(5), 172, 8, 'white', C.blue);
      d.circle(x(2), 172, 7, C.green);
      d.line(x(-1), 118, x(2), 118, C.orange, 2);
      d.line(x(2), 118, x(5), 118, C.orange, 2);
      for (const n of [-1, 2, 5]) d.line(x(n), 109, x(n), 127, C.orange);
      d.text(230, 99, '3 unités', C.orange);
      d.text(410, 99, '3 unités', C.orange);
      d.text(320, 257, '−1 < x < 5, soit ]−1 ; 5[', C.blue, 22);
    }
  });

  add('m-fonctions', {
    section: 'Distinguer domaine et ensemble des valeurs',
    title: 'Deux entrées peuvent donner la même sortie',
    caption: 'La fonction carré accepte toutes les entrées réelles. Deux entrées opposées, −2 et 2, donnent ici la même sortie 4. Toutes les sorties sont non négatives ; le dessin montre quelques exemples, pas l’ensemble infini des couples.',
    height: 315,
    draw(d) {
      const { C } = d;
      d.text(120, 39, 'Entrées : ℝ', C.blue, 20);
      d.text(502, 39, 'Sorties : [0 ; +∞[', C.green, 20);
      d.box(52, 74, 128, 57, ['−2'], C.light, C.blue);
      d.box(52, 177, 128, 57, ['2'], C.light, C.blue);
      d.box(249, 112, 142, 83, ['Élever', 'au carré'], C.light);
      d.box(460, 126, 128, 57, ['4'], '#edf8f4', C.green);
      d.arrow(186, 103, 243, 139, C.blue);
      d.arrow(186, 205, 243, 169, C.blue);
      d.arrow(396, 154, 454, 154, C.green);
      d.text(320, 268, '(−2)² = 2² = 4', C.ink, 23);
      d.text(320, 302, 'Chaque entrée a une seule sortie.', C.muted, 18);
    }
  });

  add('m-trigonometrie', {
    section: 'Commencer par un triangle rectangle',
    title: 'Nommer les côtés depuis l’angle choisi',
    caption: 'L’angle α est choisi au sommet A. BC est alors le côté opposé et AB le côté adjacent ; AC reste l’hypoténuse. Si on étudie l’autre angle aigu, les rôles opposé et adjacent s’échangent.',
    height: 340,
    draw(d) {
      const { C } = d;
      d.path('M120 226 L486 226 L486 58 Z', C.light, C.line, 2);
      d.line(120, 226, 486, 226, C.blue, 4);
      d.line(486, 226, 486, 58, C.orange, 4);
      d.line(120, 226, 486, 58, C.purple, 4);
      d.path('M464 226 L464 204 L486 204', 'none', C.ink, 2);
      d.path('M167 226 A47 47 0 0 0 162.71 206.39', 'none', C.green, 3);
      d.text(185, 218, 'α', C.green, 22);
      d.text(103, 246, 'A', C.ink);
      d.text(502, 246, 'B', C.ink);
      d.text(502, 55, 'C', C.ink);
      d.text(304, 255, 'Adjacent à α', C.blue, 19);
      d.words(542, 140, ['Opposé', 'à α'], C.orange, 18);
      d.text(286, 115, 'Hypoténuse', C.purple, 20);
      d.text(320, 298, 'sin α = opposé / hypoténuse', C.orange, 19);
      d.text(320, 329, 'cos α = adjacent / hypoténuse', C.blue, 19);
    }
  });

  add('m-combinatoire', {
    section: 'Relier les choix au binôme',
    title: 'Le triangle de Pascal compte les choix',
    caption: 'Chaque nombre intérieur est la somme des deux nombres juste au-dessus. La ligne n = 3 donne les nombres de façons de choisir 0, 1, 2 ou 3 facteurs b dans trois facteurs (a + b), donc les coefficients 1, 3, 3, 1.',
    height: 340,
    draw(d) {
      const { C } = d;
      const rows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]];
      rows.forEach((row, r) => {
        const start = 320 - (row.length - 1) * 57;
        row.forEach((value, i) => {
          const x = start + i * 114, y = 44 + r * 55;
          if (r && i && i < row.length - 1) {
            d.line(x - 57, y - 41, x - 12, y - 12, C.line);
            d.line(x + 57, y - 41, x + 12, y - 12, C.line);
          }
          d.circle(x, y, 21, r === 3 ? C.blue : C.light);
          d.text(x, y + 7, String(value), r === 3 ? 'white' : C.ink, 21);
        });
        d.text(60, 51 + r * 55, `n = ${r}`, C.muted, 18);
      });
      [0, 1, 2, 3].forEach((k, i) => d.text(149 + i * 114, 250, `k = ${k}`, C.blue, 17));
      d.text(320, 296, '(a + b)³ = a³ + 3a²b + 3ab² + b³', C.ink, 22);
      d.text(320, 329, 'Par exemple : 3 = 1 + 2', C.muted, 18);
    }
  });

  add('l-lire', {
    section: 'Que sait-on ?',
    title: 'Séparer ce qui est écrit de ce que l’on déduit',
    caption: 'Ce passage est inventé pour le cours. Le bruit et le mouvement sont explicites ; la surprise est une interprétation possible. La cause exacte et l’émotion restent à justifier par d’autres indices.',
    height: 365,
    draw(d) {
      const { C } = d;
      d.box(36, 24, 568, 74, ['« Un bruit éclate.', 'Lea se retourne brusquement. »'], C.light);
      d.arrow(320, 104, 320, 136, C.muted);
      d.box(22, 151, 190, 133, ['Indices explicites', 'Un bruit éclate.', 'Lea se retourne.'], '#edf8f4', C.green);
      d.box(225, 151, 190, 133, ['Déduction possible', 'Le bruit semble', 'la surprendre.'], C.light, C.blue);
      d.box(428, 151, 190, 133, ['Encore incertain', 'A-t-elle peur ?', 'Qui fait ce bruit ?'], '#fff4e8', C.orange);
      d.text(320, 326, 'Proposer une lecture, puis chercher ce qui l’étaye.', C.ink, 20);
      d.text(320, 356, 'Une hypothèse reste ouverte à la discussion.', C.muted, 18);
    }
  });

  root.GymSectionDiagrams.register(chapters);
})(globalThis);
