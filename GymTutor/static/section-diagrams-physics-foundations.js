/* Repères visuels supplémentaires : mesures, mécanique et phénomènes courants. */
(function (root) {
  'use strict';

  function dimension(d, x1, x2, y, label, color = d.C.blue) {
    d.line(x1, y, x2, y, color);
    d.line(x1, y - 6, x1, y + 6, color);
    d.line(x2, y - 6, x2, y + 6, color);
    d.text((x1 + x2) / 2, y + 27, label, color);
  }
  function resistor(d, x, y, width = 64) {
    d.rect(x, y - 12, width, 24, '#fff', d.C.ink, 0);
  }
  function battery(d, x, y) {
    d.line(x - 9, y - 23, x - 9, y + 23, d.C.ink, 3);
    d.line(x + 9, y - 12, x + 9, y + 12, d.C.ink, 3);
    d.text(x - 24, y - 25, '+', d.C.red, 19);
    d.text(x + 27, y - 25, '−', d.C.blue, 19);
  }
  function vessel(d, x, y, w, h, color = '#dcecff') {
    d.rect(x, y + 15, w, h - 15, color, 'none', 0);
    d.path(`M${x} ${y} V${y + h} H${x + w} V${y}`, 'none', d.C.ink, 3);
  }

  root.GymSectionDiagrams.addDiagrams({
    'p-mesures': [{
      section: 'Commencer par la grandeur',
      title: 'Une conversion agit sur chaque dimension',
      caption: 'Un segment mesure une longueur, un carré une aire et un cube un volume. Si 1 cm vaut 10 mm, alors 1 cm² vaut 100 mm² et 1 cm³ vaut 1 000 mm³. Les petits carreaux et les arêtes aident à voir pourquoi le facteur est élevé au carré ou au cube.',
      height: 300,
      draw(d) {
        const C = d.C;
        d.text(104, 35, 'Longueur', C.blue, 21);
        d.text(318, 35, 'Aire', C.green, 21);
        d.text(532, 35, 'Volume', C.purple, 21);
        d.line(34, 128, 174, 128, C.blue, 4);
        for (let i = 0; i <= 10; i++) d.line(34 + i * 14, 120, 34 + i * 14, 136, C.blue);
        d.rect(258, 69, 120, 120, '#edf6f1', C.green, 0);
        for (let i = 1; i < 10; i++) {
          d.line(258 + 12 * i, 69, 258 + 12 * i, 189, '#b7d8ca', 1);
          d.line(258, 69 + 12 * i, 378, 69 + 12 * i, '#b7d8ca', 1);
        }
        d.path('M462 103 H558 V199 H462 Z M462 103 L499 67 H595 V163 L558 199 M558 103 L595 67', '#eee8f8', C.purple, 2);
        d.line(499, 67, 499, 163, C.purple, 1, '4 4');
        d.line(499, 163, 595, 163, C.purple, 1, '4 4');
        d.line(499, 163, 462, 199, C.purple, 1, '4 4');
        d.words(104, 238, ['1 cm = 10 mm', 'facteur 10'], C.blue, 19);
        d.words(318, 238, ['1 cm² = 100 mm²', 'facteur 10²'], C.green, 19);
        d.words(532, 238, ['1 cm³ = 1 000 mm³', 'facteur 10³'], C.purple, 19);
      }
    }, {
      section: 'Donner la précision',
      title: 'Une mesure s’accompagne d’une marge',
      caption: 'Exemple : L = (10,0 ± 0,2) cm. Le segment coloré montre l’intervalle de 9,8 à 10,2 cm associé à cette écriture ; le point marque la valeur mesurée. La marge relative vaut 0,2/10,0 = 2 %. Ce dessin ne fixe pas à lui seul un niveau de confiance statistique.',
      height: 270,
      draw(d) {
        const C = d.C;
        d.text(320, 38, 'L = (10,0 ± 0,2) cm', C.blue, 25);
        d.line(60, 130, 580, 130, C.muted);
        d.line(190, 130, 450, 130, C.blue, 10);
        for (let i = 0; i <= 4; i++) {
          const x = 60 + i * 130;
          d.line(x, 115, x, 145, C.ink);
          d.text(x, 175, ['9,6', '9,8', '10,0', '10,2', '10,4'][i]);
        }
        d.circle(320, 130, 10, C.orange);
        dimension(d, 320, 450, 83, 'ΔL = 0,2 cm', C.orange);
        d.text(320, 235, 'Marge relative : 0,2 / 10,0 = 2 %', C.green, 22);
      }
    }],
    'p-mouvement': [{
      section: 'Choisir le point de vue',
      title: 'Le trajet peut être long et le déplacement nul',
      caption: 'Un mobile va de A à B, puis revient en A sur une route droite. Il parcourt 100 m + 100 m = 200 m. Son déplacement final est nul, puisque sa position d’arrivée est celle du départ, dans le référentiel de la route.',
      height: 280,
      draw(d) {
        const C = d.C;
        d.line(85, 146, 555, 146, C.line, 10);
        d.arrow(100, 91, 540, 91, C.blue, 4);
        d.text(320, 62, 'Aller : 100 m', C.blue, 22);
        d.arrow(540, 194, 100, 194, C.orange, 4);
        d.text(320, 229, 'Retour : 100 m', C.orange, 22);
        d.circle(100, 146, 10, C.green); d.circle(540, 146, 10, C.purple);
        d.words(100, 30, ['A'], C.green, 22);
        d.text(540, 30, 'B', C.purple, 22);
        d.text(100, 267, 'Départ = arrivée', C.green, 18);
      }
    }, {
      section: 'Relier distance et durée',
      title: 'À vitesse constante, chaque seconde ajoute la même distance',
      caption: 'Les positions sont observées toutes les secondes dans le référentiel de la route. Le mobile avance de 4 m à chaque intervalle de 1 s : sa vitesse est 4 m/s. La distance parcourue après 3 s vaut 4 × 3 = 12 m.',
      height: 260,
      draw(d) {
        const C = d.C;
        d.arrow(50, 150, 594, 150, C.muted);
        for (let i = 0; i < 4; i++) {
          const x = 80 + i * 160;
          d.rect(x - 21, 108, 42, 26, C.light, C.blue, 5);
          d.circle(x - 12, 139, 6, C.ink); d.circle(x + 12, 139, 6, C.ink);
          d.text(x, 70, `t = ${i} s`, C.blue, 19);
          d.text(x, 183, `${4 * i} m`, C.ink, 19);
          if (i < 3) dimension(d, x, x + 160, 212, '4 m');
        }
      }
    }],
    'p-forces': [{
      section: 'Isoler l’objet étudié',
      title: 'Les forces du bilan agissent toutes sur le même objet',
      caption: 'Le système choisi est le livre posé au repos sur une table horizontale. Deux forces agissent sur lui : son poids, exercé par la Terre, et la réaction normale de la table. Leurs flèches ont ici la même longueur car elles se compensent. La force exercée par le livre sur la table appartient à un autre bilan.',
      height: 320,
      draw(d) {
        const C = d.C;
        d.line(150, 177, 490, 177, C.muted, 6);
        d.rect(267, 124, 106, 50, '#e8e4ff', C.purple, 4);
        d.rect(246, 108, 148, 87, 'none', C.purple, 12);
        d.text(141, 118, 'Livre étudié', C.purple, 20);
        d.line(207, 123, 245, 139, C.purple);
        d.circle(320, 149, 5, C.ink);
        d.arrow(320, 149, 320, 45, C.green, 4);
        d.arrow(320, 149, 320, 253, C.orange, 4);
        d.text(344, 55, 'Réaction N', C.green, 21, 'start');
        d.text(344, 255, 'Poids P', C.orange, 21, 'start');
        d.text(320, 302, 'Au repos : N = P', C.ink, 22);
      }
    }, {
      section: 'Calculer le poids et la résultante',
      title: 'Même masse, poids différent selon l’astre',
      caption: 'Pour le même objet de masse 2 kg, P = mg donne environ 20 N sur Terre avec g = 10 N/kg, et 3,2 N sur la Lune avec g = 1,6 N/kg. Les longueurs des flèches de poids respectent le rapport 20/3,2. Les astres et les objets ne sont pas dessinés à l’échelle.',
      height: 290,
      draw(d) {
        const C = d.C;
        for (const [x, label, weight, length, color] of [[170, 'Terre', '20 N', 125, C.blue], [470, 'Lune', '3,2 N', 20, C.purple]]) {
          d.text(x, 32, label, color, 24);
          d.rect(x - 32, 58, 64, 45, C.light, color, 5);
          d.text(x, 87, '2 kg', color, 20);
          d.arrow(x, 103, x, 103 + length, C.orange, 4);
          d.text(x + 35, 136, `P = ${weight}`, C.orange, 20, 'start');
          d.path(`M${x - 90} 261 Q${x} 228 ${x + 90} 261`, 'none', color, 6);
        }
      }
    }],
    'p-fluides': [{
      section: 'Répartir une force',
      title: 'La même force exerce plus de pression sur une petite surface',
      caption: 'Deux blocs transmettent la même force normale de 100 N. Les surfaces de contact valent 0,01 m² et 0,02 m² : p = F/S donne respectivement 10 000 Pa et 5 000 Pa. Dans cette coupe, les largeurs de contact illustrent un rapport d’aires 1 à 2, à profondeur identique.',
      height: 290,
      draw(d) {
        const C = d.C;
        for (const [x, w, s, p] of [[165, 70, '0,01 m²', '10 000 Pa'], [465, 140, '0,02 m²', '5 000 Pa']]) {
          d.line(x - 120, 192, x + 120, 192, C.muted, 5);
          d.rect(x - w / 2, 123, w, 67, C.light, C.blue, 2);
          d.arrow(x, 37, x, 116, C.orange, 4);
          d.text(x + 24, 66, '100 N', C.orange, 20, 'start');
          d.line(x - w / 2, 192, x + w / 2, 192, C.red, 7);
          d.text(x, 230, `S = ${s}`, C.ink, 20);
          d.text(x, 267, `p = ${p}`, C.red, 22);
        }
      }
    }, {
      section: 'Expliquer une poussée ou un vérin',
      title: 'Un objet flottant déplace assez d’eau pour équilibrer son poids',
      caption: 'Le bloc flotte immobile : la poussée vers le haut et le poids vers le bas se compensent. Seule sa partie immergée déplace de l’eau. La poussée vaut ρliquide g Vimmergé ; si l’objet s’enfonce davantage, le volume déplacé augmente. Bloc et récipient schématiques.',
      height: 330,
      draw(d) {
        const C = d.C;
        vessel(d, 80, 90, 365, 204);
        d.line(80, 105, 445, 105, C.blue, 2);
        d.rect(225, 66, 100, 126, '#ffe7bc', C.orange, 3);
        d.rect(226, 105, 98, 86, '#f2ce8b', 'none', 0);
        d.line(225, 105, 325, 105, C.orange, 2, '5 4');
        d.arrow(275, 130, 275, 30, C.orange, 4);
        d.arrow(275, 130, 275, 230, C.green, 4);
        d.text(393, 42, 'Poussée', C.orange, 21);
        d.line(330, 47, 282, 47, C.orange);
        d.text(385, 242, 'Poids', C.green, 21);
        d.text(535, 138, 'Partie', C.ink, 19);
        d.text(535, 162, 'immergée', C.ink, 19);
        d.line(465, 154, 329, 154, C.muted);
        d.text(265, 320, 'À l’équilibre : Fpoussée = P', C.ink, 22);
      }
    }],
    'p-energie': [{
      section: 'Calculer un travail simple',
      title: 'Le signe du travail dépend du sens de la force',
      caption: 'Pour une force constante de 10 N et un déplacement de 3 m, une force de même sens fournit W = +30 J. La force opposée fournit W = −30 J. Les deux panneaux montrent deux cas distincts ; les flèches bleues représentent le déplacement, les orange la force.',
      height: 300,
      draw(d) {
        const C = d.C;
        for (const [x, sign] of [[165, 1], [475, -1]]) {
          d.text(x, 33, sign === 1 ? 'Même sens' : 'Sens opposés', C.ink, 22);
          d.line(x - 110, 178, x + 110, 178, C.line, 4);
          d.rect(x - 27, 128, 54, 48, C.light, C.muted, 4);
          d.arrow(x - 95, 217, x + 95, 217, C.blue, 3);
          d.text(x, 250, 'Déplacement : 3 m', C.blue, 19);
          d.arrow(x, 103, x + sign * 95, 103, C.orange, 4);
          d.text(x, 75, 'Force : 10 N', C.orange, 19);
          d.text(x, 286, `W = ${sign === 1 ? '+' : '−'}30 J`, sign === 1 ? C.green : C.red, 23);
        }
      }
    }, {
      section: 'Distinguer puissance et rendement',
      title: 'L’énergie reçue se répartit entre énergie utile et autres transferts',
      caption: 'Sur la même durée, le moteur reçoit 500 J et fournit 350 J de travail utile ; 150 J sont transférés autrement, par exemple sous forme thermique. Les largeurs des bandes sont proportionnelles aux énergies : η = 350/500 = 70 %. Pour la puissance, il faudrait aussi connaître la durée.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.path('M35 105 H260 V205 H35 Z', '#dedcff', C.blue, 2);
        d.path('M360 105 H602 V175 H360 Z', '#d8efe5', C.green, 2);
        d.path('M305 205 V272 H335 V205 Z', '#ffe1c1', C.orange, 2);
        d.rect(260, 82, 100, 123, C.light, C.ink, 7);
        d.text(310, 151, 'Moteur', C.ink, 21);
        d.words(143, 48, ['Énergie reçue', '500 J'], C.blue, 21);
        d.words(477, 48, ['Travail utile', '350 J'], C.green, 21);
        d.arrow(75, 156, 235, 156, C.blue, 3);
        d.arrow(385, 141, 575, 141, C.green, 3);
        d.arrow(320, 218, 320, 260, C.orange, 3);
        d.words(461, 239, ['Autres transferts', '150 J'], C.orange, 20);
      }
    }],
    'p-chaleur': [{
      section: 'Distinguer température et chaleur',
      title: 'Une différence de température provoque un transfert d’énergie',
      caption: 'Deux corps en contact thermique échangent spontanément de l’énergie du plus chaud vers le plus froid. Les températures indiquées décrivent l’état initial. Si l’ensemble est isolé et qu’aucun changement d’état n’intervient, les températures se rapprochent jusqu’à l’équilibre ; la valeur finale dépend des masses et des matériaux.',
      height: 280,
      draw(d) {
        const C = d.C;
        d.rect(45, 70, 190, 130, '#ffe2d8', C.red, 8);
        d.rect(405, 70, 190, 130, '#dcecff', C.blue, 8);
        d.text(140, 42, 'Corps chaud', C.red, 22);
        d.text(500, 42, 'Corps froid', C.blue, 22);
        d.text(140, 145, '60 °C', C.red, 28);
        d.text(500, 145, '20 °C', C.blue, 28);
        d.rect(235, 119, 170, 30, '#ede9e2', C.muted, 2);
        d.arrow(251, 134, 390, 134, C.orange, 5);
        d.text(320, 97, 'Q en joules', C.orange, 20);
        d.text(320, 248, 'Transfert thermique : du chaud vers le froid', C.ink, 22);
      }
    }, {
      section: 'Chauffer sans changer d’état',
      title: 'Deux fois plus de matière demande deux fois plus d’énergie',
      caption: 'Pour de l’eau restant liquide, avec c supposée constante et sans pertes : chauffer 1 kg de 10 K demande 42 kJ ; chauffer 2 kg de 10 K demande 84 kJ. Les hauteurs des barres d’énergie respectent le rapport 1 à 2. Une variation de 10 K correspond à une variation de 10 °C.',
      height: 320,
      draw(d) {
        const C = d.C;
        vessel(d, 45, 107, 120, 128);
        vessel(d, 245, 67, 120, 168);
        d.text(105, 86, '1 kg', C.blue, 23);
        d.text(305, 46, '2 kg', C.blue, 23);
        d.text(105, 270, 'ΔT = 10 K', C.ink, 20);
        d.text(305, 270, 'ΔT = 10 K', C.ink, 20);
        d.line(423, 235, 617, 235, C.muted);
        d.rect(445, 163, 53, 72, '#ffdeb8', C.orange, 2);
        d.rect(548, 91, 53, 144, '#ffdeb8', C.orange, 2);
        d.text(472, 148, '42 kJ', C.orange, 19);
        d.text(575, 76, '84 kJ', C.orange, 19);
        d.text(472, 266, '1 kg', C.ink, 19);
        d.text(575, 266, '2 kg', C.ink, 19);
        d.text(320, 310, 'Q = mcΔT', C.green, 24);
      }
    }],
    'p-circuits': [{
      section: 'Comprendre le circuit fermé',
      title: 'L’ampèremètre est dans la boucle ; le voltmètre en dérivation',
      caption: 'Le courant conventionnel circule du pôle + au pôle − à l’extérieur du générateur. L’ampèremètre A est en série avec la résistance R ; le voltmètre V relie les deux bornes de R. Modèle de mesure idéal : le voltmètre détourne un courant négligeable. Schéma de principe, pas un plan de montage à la tension du secteur.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.path('M220 258 H92 V107 H222 M270 107 H367 M431 107 H548 V258 H238', 'none', C.ink, 3);
        battery(d, 229, 258);
        d.circle(246, 107, 24, '#fff', C.blue); d.text(246, 114, 'A', C.blue, 24);
        resistor(d, 367, 107);
        d.text(399, 87, 'R', C.ink, 21);
        d.path('M340 107 V197 H375 M423 197 H458 V107', 'none', C.ink, 2);
        d.circle(399, 197, 24, '#fff', C.purple); d.text(399, 205, 'V', C.purple, 24);
        d.circle(340, 107, 4, C.ink); d.circle(458, 107, 4, C.ink);
        d.arrow(112, 62, 188, 62, C.orange, 3); d.text(150, 36, 'I', C.orange, 22);
        d.text(229, 310, 'Générateur', C.ink, 21);
        d.text(399, 246, 'Aux bornes de R', C.purple, 18);
      }
    }, {
      section: 'Lire les branchements et l’énergie',
      title: 'Série : un seul chemin ; dérivation : plusieurs branches',
      caption: 'À gauche, le même courant traverse les deux résistances en série et U = U₁ + U₂. À droite, les branches partagent les mêmes deux nœuds : leur tension est identique et I = I₁ + I₂. Les fils sont supposés idéaux ; aucune valeur numérique n’est imposée.',
      height: 320,
      draw(d) {
        const C = d.C;
        d.text(160, 32, 'En série', C.blue, 23);
        d.path('M146 246 H45 V112 H85 M139 112 H180 M234 112 H275 V246 H164', 'none', C.ink, 3);
        battery(d, 155, 246);
        resistor(d, 85, 112, 54); resistor(d, 180, 112, 54);
        d.text(112, 88, 'R₁'); d.text(207, 88, 'R₂');
        d.arrow(55, 169, 55, 131, C.blue, 3); d.text(78, 161, 'I', C.blue, 21);
        d.text(160, 301, 'U = U₁ + U₂', C.blue, 21);
        d.text(480, 32, 'En dérivation', C.green, 23);
        d.path('M466 246 H365 V93 H447 M511 93 H595 V246 H484 M365 174 H447 M511 174 H595', 'none', C.ink, 3);
        battery(d, 475, 246);
        resistor(d, 447, 93); resistor(d, 447, 174);
        d.arrow(382, 93, 428, 93, C.green, 3); d.text(404, 76, 'I₁', C.green, 20);
        d.arrow(382, 174, 428, 174, C.orange, 3); d.text(404, 157, 'I₂', C.orange, 20);
        d.circle(365, 174, 4, C.ink); d.circle(595, 174, 4, C.ink);
        d.text(480, 301, 'I = I₁ + I₂ ; U₁ = U₂', C.green, 20);
      }
    }],
    'p-son-lumiere': [{
      section: 'Calculer un trajet sonore',
      title: 'L’écho fait un aller et un retour',
      caption: 'La durée mesurée commence à l’émission et finit au retour du son. L’aller et le retour parcourent chacun la distance d entre l’émetteur et la paroi : le trajet total vaut 2d. À vitesse constante v, d = vΔt/2.',
      height: 290,
      draw(d) {
        const C = d.C;
        d.circle(92, 117, 18, C.light, C.ink);
        d.line(92, 136, 92, 195, C.ink, 4);
        d.path('M67 165 L92 145 L119 165 M92 195 L72 229 M92 195 L112 229', 'none', C.ink, 4);
        d.rect(541, 48, 28, 194, '#e3e8ef', C.muted, 0);
        for (let y = 55; y < 242; y += 24) d.line(569, y, 584, y - 14, C.muted);
        d.arrow(136, 104, 535, 104, C.blue, 4);
        d.arrow(535, 183, 136, 183, C.orange, 4);
        d.text(330, 77, 'Aller : d', C.blue, 22);
        d.text(330, 218, 'Retour : d', C.orange, 22);
        d.text(554, 30, 'Paroi', C.ink, 20);
        d.text(320, 276, 'v × Δt = d + d = 2d', C.green, 24);
      }
    }, {
      section: 'Suivre un rayon lumineux',
      title: 'Un miroir renvoie le rayon symétriquement par rapport à la normale',
      caption: 'Les rayons incident et réfléchi font chacun 45° avec la normale, perpendiculaire au miroir. L’angle se mesure à cette normale, et non à la surface du miroir. Les flèches indiquent le sens de propagation de la lumière.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.line(66, 242, 574, 242, C.ink, 4);
        for (let x = 80; x < 575; x += 22) d.line(x, 242, x - 14, 259, C.muted);
        d.line(320, 32, 320, 242, C.muted, 2, '7 5');
        d.arrow(140, 62, 320, 242, C.orange, 4);
        d.arrow(320, 242, 500, 62, C.blue, 4);
        d.path('M320 168 A74 74 0 0 0 267.7 189.7', 'none', C.orange, 2);
        d.path('M320 168 A74 74 0 0 1 372.3 189.7', 'none', C.blue, 2);
        d.text(258, 157, '45°', C.orange, 21);
        d.text(382, 157, '45°', C.blue, 21);
        d.text(343, 35, 'Normale', C.muted, 19, 'start');
        d.text(320, 298, 'Miroir', C.ink, 21);
      }
    }],
    'p-terre-univers': [{
      section: 'Passer de la matière aux particules',
      title: 'Un atome neutre contient autant d’électrons que de protons',
      caption: 'Exemple du carbone 12 : le noyau rassemble 6 protons et 6 neutrons ; les 6 électrons portent une charge totale opposée à celle des protons. Le halo indique la région électronique, sans dessiner de trajectoires. Les tailles et distances sont volontairement hors échelle : le noyau réel est très petit devant l’atome.',
      height: 340,
      draw(d) {
        const C = d.C;
        d.circle(242, 167, 130, '#eef0fd', '#d4d8ef');
        const nuclei = [[-20, -23], [0, -23], [20, -23], [-30, -3], [-10, -3], [10, -3], [30, -3], [-20, 17], [0, 17], [20, 17], [-10, 37], [10, 37]];
        nuclei.forEach(([x, y], i) => { d.circle(242 + x, 157 + y, 10, i % 2 ? '#d5dce7' : '#f8c7bd', i % 2 ? C.muted : C.red); });
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          d.circle(242 + 109 * Math.cos(a), 167 + 109 * Math.sin(a), 9, C.blue);
          d.text(242 + 109 * Math.cos(a), 172 + 109 * Math.sin(a), '−', '#fff', 15);
        }
        d.text(480, 69, 'Noyau', C.red, 23);
        d.words(480, 104, ['6 protons (+)', '6 neutrons (0)'], C.ink, 20);
        d.line(399, 126, 285, 155, C.red);
        d.text(480, 231, '6 électrons (−)', C.blue, 21);
        d.line(399, 221, 351, 169, C.blue);
        d.text(320, 326, '6 charges + et 6 charges − : charge totale nulle', C.green, 21);
      }
    }, {
      section: 'Expliquer les mouvements du ciel',
      title: 'L’axe incliné garde sa direction pendant la révolution',
      caption: 'Deux positions de la Terre à six mois d’intervalle. Son axe conserve approximativement la même direction dans l’espace : à gauche, le Nord est incliné vers le Soleil ; à droite, il est incliné à l’opposé. Les hémisphères ont donc des saisons opposées. Schéma de profil simplifié, sans échelle et avec distances égales pour isoler l’effet de l’inclinaison.',
      height: 340,
      draw(d) {
        const C = d.C;
        d.circle(320, 155, 40, '#ffe4ad', C.orange);
        d.text(320, 223, 'Soleil', C.orange, 22);
        d.arrow(267, 135, 195, 135, C.orange, 3);
        d.arrow(267, 175, 195, 175, C.orange, 3);
        d.arrow(373, 135, 445, 135, C.orange, 3);
        d.arrow(373, 175, 445, 175, C.orange, 3);
        for (const [x, summer] of [[125, true], [515, false]]) {
          d.circle(x, 155, 54, '#dcecff', C.blue);
          d.path(`M${x} 101 A54 54 0 0 ${summer ? 0 : 1} ${x} 209 Z`, '#d8e1ef', 'none');
          d.line(x - 29, 223, x + 29, 87, C.purple, 3);
          d.text(x + 34, 76, 'N', C.purple, 20);
          d.line(x - 49, 134, x + 49, 176, C.green, 2);
          d.words(x, 275, ['Hémisphère Nord', summer ? 'Été' : 'Hiver'], C.ink, 19);
        }
        d.text(320, 329, 'Six mois séparent ces deux positions', C.muted, 20);
      }
    }],
    'p-cinematique': [{
      section: 'Séparer position, vitesse et accélération',
      title: 'Changer de direction, c’est aussi accélérer',
      caption: 'Mouvement circulaire uniforme : en A et en B, les vitesses ont la même valeur et des directions différentes. Les vecteurs vitesse sont tangents au cercle ; les accélérations sont dirigées vers le centre. La longueur des flèches se compare à l’intérieur d’une même grandeur, pas entre vitesse et accélération.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.circle(285, 166, 100, 'none', C.line);
        d.circle(285, 166, 5, C.ink); d.text(256, 190, 'O', C.muted, 20);
        d.circle(385, 166, 8, C.purple); d.text(412, 192, 'A', C.purple, 22);
        d.circle(285, 66, 8, C.purple); d.text(263, 49, 'B', C.purple, 22);
        d.arrow(385, 166, 385, 66, C.blue, 4);
        d.arrow(285, 66, 185, 66, C.blue, 4);
        d.arrow(385, 166, 319, 166, C.orange, 4);
        d.arrow(285, 66, 285, 132, C.orange, 4);
        d.text(427, 92, 'vA', C.blue, 22);
        d.text(188, 40, 'vB', C.blue, 22);
        d.text(347, 146, 'aA', C.orange, 21);
        d.text(311, 117, 'aB', C.orange, 21);
        d.text(320, 311, 'Même valeur de vitesse ; direction variable', C.ink, 22);
      }
    }, {
      section: 'Calculer avec une accélération constante',
      title: 'À accélération constante, les écarts entre positions augmentent',
      caption: 'Départ du repos avec a = 2 m/s², x₀ = 0 et axe positif vers la droite : x = t² en mètres. Les positions à 0, 1, 2, 3 et 4 s valent 0, 1, 4, 9 et 16 m. Les espacements successifs de 1, 3, 5 et 7 m montrent que le mobile gagne de la vitesse.',
      height: 300,
      draw(d) {
        const C = d.C;
        const positions = [0, 1, 4, 9, 16], x = n => 64 + n * 31;
        d.arrow(40, 155, 603, 155, C.muted);
        positions.forEach((value, i) => {
          d.circle(x(value), 155, 8, C.blue);
          d.line(x(value), 166, x(value), 188, C.line);
          d.text(x(value), i % 2 ? 110 : 75, `${i} s`, C.blue, 20);
          d.text(x(value), i % 2 ? 225 : 260, `${value} m`, C.ink, 19);
          if (i > 0) d.arrow(x(value), 46, x(value) + i * 10, 46, C.orange, 3);
        });
        d.text(370, 291, 'v = 2t ; x = t²', C.green, 23);
      }
    }],
    'p-dynamique': [{
      section: 'Choisir le système et le référentiel',
      title: 'Action et réaction agissent sur deux systèmes différents',
      caption: 'Deux chariots A et B se repoussent. La force de B sur A et celle de A sur B ont même intensité et des sens opposés, mais elles ne s’appliquent pas au même chariot. Elles ne se compensent donc pas dans le bilan de A seul ou de B seul. On ne montre ici que les forces horizontales d’interaction.',
      height: 300,
      draw(d) {
        const C = d.C;
        for (const [x, label, color] of [[208, 'A', C.blue], [432, 'B', C.green]]) {
          d.rect(x - 68, 89, 136, 119, 'none', color, 12);
          d.rect(x - 50, 120, 100, 49, C.light, color, 5);
          d.circle(x - 30, 180, 11, C.ink); d.circle(x + 30, 180, 11, C.ink);
          d.text(x, 151, label, color, 24);
        }
        d.path('M258 139 L273 139 L284 127 L296 151 L308 127 L320 151 L332 127 L344 151 L357 139 H382', 'none', C.muted, 2);
        d.arrow(208, 68, 92, 68, C.orange, 4);
        d.arrow(432, 68, 548, 68, C.purple, 4);
        d.text(167, 40, 'Force de B sur A', C.orange, 20);
        d.text(473, 40, 'Force de A sur B', C.purple, 20);
        d.line(82, 195, 558, 195, C.line, 4);
        d.text(320, 265, 'Deux objets : deux bilans de forces', C.ink, 23);
      }
    }, {
      section: 'Conserver la quantité de mouvement',
      title: 'Après le choc, les deux chariots peuvent repartir ensemble',
      caption: 'Deux chariots de 2 kg : le premier arrive à 2 m/s et le second est immobile. Ils restent attachés après le choc. Si l’impulsion extérieure horizontale est négligeable, 2 × 2 + 2 × 0 = 4 × 1 : la vitesse commune est 1 m/s. La quantité de mouvement se conserve ; l’énergie cinétique passe de 4 J à 2 J.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.text(320, 30, 'Avant le choc', C.blue, 22);
        d.line(48, 142, 592, 142, C.line, 3);
        d.rect(95, 84, 100, 45, C.light, C.blue, 4);
        d.rect(417, 84, 100, 45, '#e4f3ec', C.green, 4);
        d.text(145, 114, '2 kg', C.blue, 21); d.text(467, 114, '2 kg', C.green, 21);
        d.arrow(195, 101, 315, 101, C.orange, 4);
        d.text(257, 73, '2 m/s', C.orange, 20); d.text(467, 70, 'v = 0', C.green, 20);
        d.text(320, 188, 'Après : les chariots restent attachés', C.ink, 21);
        d.line(48, 278, 592, 278, C.line, 3);
        d.rect(205, 220, 100, 45, C.light, C.blue, 4);
        d.rect(305, 220, 100, 45, '#e4f3ec', C.green, 4);
        d.text(255, 249, '2 kg', C.blue, 21); d.text(355, 249, '2 kg', C.green, 21);
        d.arrow(405, 242, 465, 242, C.orange, 4);
        d.text(475, 217, '1 m/s', C.orange, 20);
        d.text(320, 316, 'pavant = paprès = 4 kg·m/s', C.purple, 22);
      }
    }]
  });
})(globalThis);
