/* Schémas des étapes théoriques : mécanique, matière, champs et lumière. */
(function (root) {
  'use strict';

  function dimension(d, x1, x2, y, label, color = d.C.muted) {
    d.line(x1, y, x2, y, color);
    d.line(x1, y - 6, x1, y + 6, color);
    d.line(x2, y - 6, x2, y + 6, color);
    d.text((x1 + x2) / 2, y + 25, label, color, 18);
  }
  function sine(d, x, y, width, amplitude, cycles, color = d.C.blue) {
    const points = Array.from({ length: 161 }, (_, i) =>
      `${i ? 'L' : 'M'}${x + width * i / 160} ${y - amplitude * Math.sin(cycles * 2 * Math.PI * i / 160)}`);
    d.path(points.join(' '), 'none', color, 3);
  }
  root.GymSectionDiagrams.addDiagrams({
    'p-gravitation': [{
      section: 'Reconnaître une attraction universelle',
      title: 'Les deux corps s’attirent mutuellement',
      caption: 'Chaque corps attire l’autre avec une force de même intensité et de sens opposé. Ces forces agissent sur deux corps différents : elles ne s’annulent pas dans le bilan d’un seul corps. Les tailles, distances et masses du dessin sont symboliques.',
      height: 290,
      draw(d) {
        const C = d.C;
        d.circle(125, 141, 63, '#dceafa', C.blue);
        d.circle(515, 141, 32, '#eee7f6', C.purple);
        d.text(125, 174, 'Masse M', C.blue, 21);
        d.text(515, 165, 'm', C.purple, 22);
        d.line(125, 141, 515, 141, C.muted, 1, '5 5');
        d.arrow(125, 141, 255, 141, C.orange, 4);
        d.arrow(515, 141, 385, 141, C.orange, 4);
        d.text(245, 76, 'Force sur M', C.orange, 18);
        d.text(400, 76, 'Force sur m', C.orange, 18);
        dimension(d, 125, 515, 228, 'r : distance entre les centres');
        d.text(320, 28, 'Même intensité, deux points d’application', C.ink, 21);
      }
    }, {
      section: 'Tenir compte de la distance',
      title: 'Distance doublée, attraction divisée par quatre',
      caption: 'Les deux masses sont identiques dans les deux situations. La distance entre leurs centres passe de r à 2r ; la longueur de la flèche de force passe de F à F/4. Ce modèle convient à des masses ponctuelles ou à des corps sphériques observés de l’extérieur.',
      height: 320,
      draw(d) {
        const C = d.C;
        for (const [y, end, length, label] of [[85, 300, 112, 'F'], [230, 500, 28, 'F/4']]) {
          d.circle(100, y, 25, '#dceafa', C.blue);
          d.circle(end, y, 19, '#eee7f6', C.purple);
          d.text(100, y - 36, 'M', C.blue, 19);
          d.text(end, y - 30, 'm', C.purple, 19);
          d.arrow(end, y, end - length, y, C.orange, 4);
          d.text(end + 48, y + 7, label, C.orange, 22);
          dimension(d, 100, end, y + 39, y === 85 ? 'r' : '2r');
        }
        d.text(320, 27, 'F varie comme 1/r²', C.ink, 22);
      }
    }],

    'p-conservation': [{
      section: 'Identifier les énergies du système',
      title: 'La vitesse au carré change l’énergie',
      caption: 'Pour une même masse, passer de v à 2v multiplie l’énergie cinétique par quatre. Les hauteurs des barres représentent ce rapport ; les flèches représentent le rapport des vitesses. La valeur de l’énergie potentielle demande aussi de choisir un niveau de référence.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.text(170, 35, 'Même masse m', C.muted, 18);
        d.text(470, 35, 'Même masse m', C.muted, 18);
        for (const [x, speed, height, energy] of [[170, 55, 33, 'Ec'], [470, 110, 132, '4 Ec']]) {
          d.circle(x - 70, 83, 16, '#dde8fc', C.blue);
          d.arrow(x - 70, 83, x - 70 + speed, 83, C.blue, 3);
          d.text(x + 75, 90, speed === 55 ? 'v' : '2v', C.blue, 22);
          d.rect(x - 38, 260 - height, 76, height, C.green, 'none', 3);
          d.text(x, 285, energy, C.green, 23);
        }
        d.line(70, 261, 570, 261, C.muted);
        d.text(320, 157, '× 4', C.orange, 28);
      }
    }, {
      section: 'Relier travail et changement de vitesse',
      title: 'Seule la composante le long du trajet travaille',
      caption: 'Le déplacement est vers la droite dans les trois cas. Une force dans ce sens fournit un travail positif ; une force perpendiculaire fournit un travail nul ; une force opposée fournit un travail négatif. L’effet sur l’énergie cinétique dépend du travail total de toutes les forces.',
      height: 310,
      draw(d) {
        const C = d.C;
        const centers = [110, 320, 530];
        centers.forEach(x => {
          d.rect(x - 24, 132, 48, 42, C.light, C.muted, 5);
          d.arrow(x - 65, 216, x + 65, 216, C.muted, 3);
          d.text(x, 246, 'Déplacement d', C.muted, 17);
        });
        d.arrow(110, 153, 183, 153, C.green, 4);
        d.arrow(320, 153, 320, 68, C.blue, 4);
        d.arrow(530, 153, 457, 153, C.orange, 4);
        d.text(110, 96, 'F dans le sens de d', C.green, 17);
        d.text(320, 42, 'F perpendiculaire', C.blue, 17);
        d.text(530, 96, 'F opposée à d', C.orange, 17);
        d.text(110, 286, 'W > 0', C.green, 23);
        d.text(320, 286, 'W = 0', C.blue, 23);
        d.text(530, 286, 'W < 0', C.orange, 23);
      }
    }],

    'p-ondes': [{
      section: 'Décrire une oscillation',
      title: 'Une période se lit sur l’axe du temps',
      caption: 'Ce graphique suit un seul point au cours du temps. L’amplitude est l’écart maximal à l’équilibre, et la période T sépare deux états identiques successifs, par exemple deux maxima. L’axe horizontal représente une durée, pas une distance de propagation.',
      height: 320,
      draw(d) {
        const C = d.C;
        d.arrow(65, 238, 65, 48, C.muted);
        d.arrow(65, 162, 595, 162, C.muted);
        d.line(65, 97, 570, 97, C.line, 1, '5 5');
        d.line(65, 227, 570, 227, C.line, 1, '5 5');
        sine(d, 65, 162, 500, 65, 2);
        d.text(77, 35, 'Écart à l’équilibre', C.ink, 18, 'start');
        d.text(594, 193, 'Temps t', C.muted, 18, 'end');
        d.arrow(315, 162, 315, 97, C.orange, 3);
        d.text(340, 119, 'A', C.orange, 22);
        d.line(127.5, 97, 127.5, 268, C.purple, 1, '4 4');
        d.line(377.5, 97, 377.5, 268, C.purple, 1, '4 4');
        dimension(d, 127.5, 377.5, 268, 'T : un cycle complet', C.purple);
        d.text(70, 181, '0', C.muted, 16, 'end');
      }
    }, {
      section: 'Utiliser un modèle d’oscillateur',
      title: 'Ressort et pendule : deux modèles différents',
      caption: 'Pour le ressort idéal, la période dépend de m et de k : T = 2π√(m/k). Pour le pendule simple aux petits angles, elle dépend de L et de g : T = 2π√(L/g). Les courbes en pointillé indiquent l’équilibre ou la trajectoire ; le dessin ne compare pas des périodes numériques.',
      height: 340,
      draw(d) {
        const C = d.C;
        d.text(165, 30, 'Ressort idéal', C.blue, 22);
        d.line(85, 57, 245, 57, C.ink, 5);
        d.path('M165 57 V76 L143 87 L187 103 L143 119 L187 135 L143 151 L187 167 L165 180 V194', 'none', C.blue, 3);
        d.rect(132, 194, 66, 54, '#e2ebfb', C.blue, 7);
        d.text(165, 227, 'm', C.blue, 24);
        d.text(220, 126, 'k', C.blue, 23);
        d.arrow(86, 194, 86, 253, C.orange, 3);
        d.arrow(86, 253, 86, 194, C.orange, 3);
        d.text(165, 299, 'm plus grande → T augmente', C.ink, 17);
        d.text(480, 30, 'Pendule : petits angles', C.green, 22);
        d.circle(457, 63, 5, C.ink);
        d.line(457, 63, 457, 256, C.muted, 1, '5 5');
        d.line(457, 63, 505, 246, C.green, 3);
        d.circle(505, 246, 17, '#e1efe8', C.green);
        d.path('M405 246 Q457 272 509 246', 'none', C.orange, 2);
        d.path('M457 113 A50 50 0 0 0 470 111', 'none', C.orange, 2);
        d.text(486, 109, 'θ petit', C.orange, 17);
        d.text(509, 173, 'L', C.green, 23);
        d.text(480, 299, 'L plus grande → T augmente', C.ink, 17);
      }
    }],

    'p-thermodynamique': [{
      section: 'Décrire l’état du gaz',
      title: 'Un même gaz, trois grandeurs d’état',
      caption: 'Les particules occupent le volume V et leurs chocs sur les parois produisent la pression p. L’agitation microscopique est liée à la température T ; les flèches montrent des mouvements dans plusieurs directions. Pour les lois des gaz, on utilise T en kelvins. Dessin microscopique symbolique.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.rect(60, 58, 335, 195, '#f3f6fd', C.ink, 4);
        const particles = [[100, 100, 29, -18], [181, 84, -20, 23], [304, 105, 27, 21], [135, 192, -23, -15], [246, 173, 21, -25], [341, 215, -23, 12], [215, 226, 28, -11]];
        particles.forEach(([x, y, dx, dy]) => { d.circle(x, y, 5, C.blue); d.arrow(x, y, x + dx, y + dy, C.blue); });
        d.text(227, 32, 'Quantité de gaz fixée', C.ink, 21);
        d.text(227, 283, 'V : volume du récipient', C.blue, 20);
        d.arrow(341, 150, 425, 150, C.orange, 3);
        d.words(492, 143, ['p : action', 'sur les parois'], C.orange, 18);
        d.circle(586, 241, 17, '#ffe4d7', C.red);
        d.rect(580, 61, 12, 179, '#ffe4d7', C.red, 6);
        d.line(586, 225, 586, 113, C.red, 5);
        d.text(586, 42, 'T (K)', C.red, 21);
        d.words(502, 266, ['0 °C', '= 273,15 K'], C.red, 16);
      }
    }, {
      section: 'Écrire le bilan d’énergie',
      title: 'Chaleur et travail traversent la frontière du système',
      caption: 'Le gaz est le système délimité. Un transfert reçu est compté positivement : Q > 0 ou W reçu > 0. Si le gaz pousse le piston et fournit du travail, W reçu < 0. L’énergie interne U est une propriété du gaz ; Q et W décrivent des transferts pendant une transformation.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.rect(208, 77, 224, 155, '#eef4ff', C.blue, 7);
        d.rect(218, 66, 204, 20, '#e1e6ef', C.ink, 2);
        d.line(320, 66, 320, 31, C.ink, 5);
        d.dots(261, 106, 12, C.blue, 4, 35, 5);
        d.arrow(43, 153, 203, 153, C.orange, 7);
        d.words(118, 94, ['Chaleur reçue', 'Q > 0'], C.orange, 18);
        d.arrow(320, 31, 320, 62, C.green, 5);
        d.words(509, 59, ['Compression', 'W reçu > 0'], C.green, 18);
        d.line(431, 76, 550, 76, C.green, 1, '4 4');
        d.text(320, 214, 'GAZ : énergie interne U', C.blue, 18);
        d.text(320, 283, 'ΔU = Q + W reçu', C.ink, 25);
      }
    }],

    'p-materiaux': [{
      section: 'Relier structure et comportement',
      title: 'L’organisation des particules explique les propriétés',
      caption: 'Ces trois échantillons distincts illustrent les organisations de la matière. Dans un solide, les particules vibrent autour de positions liées ; dans un liquide elles restent proches mais se réorganisent ; dans un gaz elles sont très espacées. Le nombre de pastilles ne compare pas des quantités et les espacements sont symboliques.',
      height: 300,
      draw(d) {
        const C = d.C;
        [25, 235, 445].forEach(x => d.rect(x, 71, 170, 159, C.light, C.muted, 5));
        d.text(110, 40, 'Solide', C.blue, 22);
        d.text(320, 40, 'Liquide', C.green, 22);
        d.text(530, 40, 'Gaz', C.orange, 22);
        d.dots(59, 112, 16, C.blue, 4, 34, 8);
        for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++)
          d.circle(264 + col * 34 + (row % 2) * 7, 136 + row * 32, 8, C.green);
        [[471, 102], [562, 121], [491, 190], [586, 212], [535, 171]].forEach(([x, y]) => d.circle(x, y, 6, C.orange));
        d.words(110, 262, ['Forme propre', 'Peu compressible'], C.blue, 17);
        d.words(320, 262, ['S’écoule', 'Peu compressible'], C.green, 17);
        d.words(530, 262, ['Occupe le récipient', 'Compressible'], C.orange, 17);
      }
    }, {
      section: 'Mesurer une déformation élastique',
      title: 'L’allongement se compare à la longueur initiale',
      caption: 'La même barre est représentée avant et pendant une traction. L’allongement ΔL donne la déformation relative ε = ΔL/L₀ ; la force divisée par la section S donne la contrainte σ = F/S. La relation σ = Eε vaut seulement dans le domaine élastique linéaire. Déformation exagérée.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.text(70, 47, 'Avant', C.muted, 18, 'start');
        d.rect(152, 64, 280, 38, '#e3eaf5', C.muted, 2);
        dimension(d, 152, 432, 126, 'L₀');
        d.text(70, 192, 'Traction', C.blue, 18, 'start');
        d.rect(152, 209, 364, 30, '#dee9ff', C.blue, 2);
        d.line(432, 51, 432, 289, C.muted, 1, '5 5');
        d.arrow(152, 224, 65, 224, C.orange, 4);
        d.arrow(516, 224, 603, 224, C.orange, 4);
        d.text(76, 197, 'F', C.orange, 21);
        d.text(591, 197, 'F', C.orange, 21);
        dimension(d, 432, 516, 272, 'ΔL', C.blue);
        d.path('M516 209 L531 201 V231 L516 239 Z', '#b9cff5', C.blue, 2);
        d.line(525, 202, 553, 156, C.blue, 1.5);
        d.text(554, 139, 'Section S', C.blue, 18);
      }
    }],

    'p-electrostatique': [{
      section: 'Comprendre charges et champ',
      title: 'Le signe des charges fixe attraction ou répulsion',
      caption: 'Deux charges positives se repoussent ; une charge positive et une charge négative s’attirent. Les flèches représentent les forces sur les charges, avec une même intensité au sein de chaque paire. Les charges sont représentées ponctuelles, à distance et sans autre interaction.',
      height: 300,
      draw(d) {
        const C = d.C;
        d.text(320, 31, 'Même signe : répulsion', C.orange, 22);
        d.text(320, 172, 'Signes opposés : attraction', C.green, 22);
        for (const [y, second, color] of [[92, '+', C.orange], [232, '−', C.green]]) {
          d.circle(220, y, 25, '#fff0df', C.orange);
          d.circle(420, y, 25, second === '+' ? '#fff0df' : '#e5edf9', second === '+' ? C.orange : C.blue);
          d.text(220, y + 8, '+', C.orange, 28);
          d.text(420, y + 8, second, second === '+' ? C.orange : C.blue, 28);
          if (second === '+') {
            d.arrow(191, y, 105, y, color, 4);
            d.arrow(449, y, 535, y, color, 4);
          } else {
            d.arrow(249, y, 309, y, color, 4);
            d.arrow(391, y, 331, y, color, 4);
          }
        }
      }
    }, {
      section: 'Relier champ, force et tension',
      title: 'Une charge négative subit une force opposée au champ',
      caption: 'Entre de grandes plaques idéales, loin des bords, le champ uniforme va de la plaque positive vers la plaque négative. Une charge test positive est poussée dans le sens de E, une charge négative dans l’autre sens. En valeur absolue, E = U/d pour cette configuration.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.line(100, 54, 100, 257, C.orange, 7);
        d.line(540, 54, 540, 257, C.blue, 7);
        for (const y of [81, 145, 210]) {
          d.text(78, y + 7, '+', C.orange, 25);
          d.text(562, y + 7, '−', C.blue, 25);
          d.arrow(131, y, 510, y, C.line, 2);
        }
        d.text(320, 31, 'Champ E →', C.muted, 21);
        d.circle(300, 112, 17, '#fff0df', C.orange);
        d.text(300, 119, '+', C.orange, 23);
        d.arrow(300, 112, 411, 112, C.orange, 4);
        d.text(437, 118, 'F', C.orange, 22);
        d.circle(340, 211, 17, '#e3edff', C.blue);
        d.text(340, 218, '−', C.blue, 23);
        d.arrow(340, 211, 229, 211, C.blue, 4);
        d.text(204, 218, 'F', C.blue, 22);
        dimension(d, 100, 540, 280, 'd : écartement des plaques');
      }
    }],

    'p-courant': [{
      section: 'Définir le courant',
      title: 'À un nœud, la charge ne s’accumule pas',
      caption: 'En régime établi, le courant entrant de 3 A se partage en 1 A et 2 A. Les flèches donnent le sens conventionnel du courant et leurs épaisseurs distinguent les trois intensités. Dans un métal, le déplacement moyen des électrons est opposé à ce sens conventionnel.',
      height: 300,
      draw(d) {
        const C = d.C;
        d.line(65, 153, 315, 153, C.muted, 3);
        d.line(315, 153, 555, 63, C.muted, 3);
        d.line(315, 153, 555, 243, C.muted, 3);
        d.arrow(95, 153, 270, 153, C.blue, 6);
        d.arrow(355, 138, 499, 84, C.green, 2);
        d.arrow(355, 168, 499, 222, C.orange, 4);
        d.circle(315, 153, 9, C.ink);
        d.text(176, 115, '3 A entrent', C.blue, 21);
        d.text(490, 38, '1 A sort', C.green, 21);
        d.text(490, 284, '2 A sortent', C.orange, 21);
        d.text(288, 238, '3 = 1 + 2', C.ink, 22);
      }
    }, {
      section: 'Identifier les porteurs dans la matière',
      title: 'Électrons et ions ne dérivent pas tous dans le même sens',
      caption: 'Le dessin compare les déplacements moyens sous un champ vers la droite. Dans un métal, les électrons dérivent vers la gauche tandis que le réseau positif reste en place. Dans un électrolyte, les cations vont à droite et les anions à gauche ; les deux déplacements contribuent au courant conventionnel vers la droite. Agitation thermique non représentée.',
      height: 340,
      draw(d) {
        const C = d.C;
        d.text(320, 29, 'Champ E et courant conventionnel →', C.ink, 21);
        d.text(95, 75, 'Métal', C.blue, 21);
        d.rect(170, 53, 430, 104, C.light, C.line, 5);
        for (const x of [215, 310, 405, 500, 570]) {
          d.circle(x, 81, 11, '#f0d9b8', C.orange);
          d.text(x, 87, '+', C.orange, 17);
        }
        for (const x of [271, 432, 574]) {
          d.circle(x, 128, 9, '#e0e9fa', C.blue);
          d.text(x, 134, '−', C.blue, 16);
          d.arrow(x - 12, 128, x - 59, 128, C.blue, 2);
        }
        d.text(95, 225, 'Solution', C.green, 21);
        d.rect(170, 196, 430, 112, '#eff7f3', C.line, 5);
        for (const [x, y, sign, dx, color] of [[235, 227, '+', 72, C.orange], [472, 227, '−', -72, C.blue], [350, 280, '+', 72, C.orange], [556, 280, '−', -72, C.blue]]) {
          d.circle(x, y, 13, '#ffffff', color);
          d.text(x, y + 6, sign, color, 19);
          d.arrow(x + Math.sign(dx) * 17, y, x + dx, y, color, 2);
        }
      }
    }],

    'p-induction': [{
      section: 'Faire agir un champ magnétique',
      title: 'Champ, courant et force : trois directions',
      caption: 'Le champ B entre dans la page : chaque croix représente l’arrière d’une flèche. Le courant conventionnel I va vers la droite et la force sur le fil est dirigée vers le haut, selon F = I L × B. Le fil est perpendiculaire au champ uniforme ; la norme de la force vaut BIL.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.rect(90, 42, 460, 209, '#f2f5fc', C.line, 5);
        for (const x of [131, 215, 299, 383, 467, 517]) for (const y of [78, 141, 211]) {
          d.line(x - 5, y - 5, x + 5, y + 5, C.muted, 1.5);
          d.line(x - 5, y + 5, x + 5, y - 5, C.muted, 1.5);
        }
        d.line(49, 176, 594, 176, C.ink, 8);
        d.arrow(158, 176, 431, 176, C.orange, 4);
        d.text(445, 161, 'I', C.orange, 24);
        d.arrow(320, 176, 320, 62, C.green, 5);
        d.text(343, 64, 'F', C.green, 24);
        d.text(320, 285, '× : B entre dans la page', C.muted, 21);
      }
    }, {
      section: 'Mesurer ce qui traverse une spire',
      title: 'L’angle du flux se mesure avec la normale',
      caption: 'La surface plane de la spire est vue de profil. Le vecteur normal n lui est perpendiculaire. Le flux vaut BS cos θ : il est maximal pour B parallèle à la normale (θ = 0°) et nul pour B parallèle au plan (θ = 90°). La représentation est géométrique et ne dessine pas les lignes complètes du champ.',
      height: 340,
      draw(d) {
        const C = d.C;
        d.line(320, 62, 320, 276, C.blue, 8);
        d.text(304, 307, 'Plan de la spire', C.blue, 19);
        d.arrow(320, 173, 569, 173, C.muted, 2);
        d.text(562, 203, 'Normale n', C.muted, 19);
        d.arrow(320, 173, 487, 76, C.green, 4);
        d.text(508, 74, 'B', C.green, 23);
        d.path('M390 173 A70 70 0 0 0 380.6 138', 'none', C.orange, 2);
        d.text(414, 148, 'θ', C.orange, 24);
        d.text(171, 90, 'Vue de profil', C.muted, 18);
        d.text(133, 186, 'Surface S', C.blue, 21);
        d.line(192, 182, 308, 182, C.blue, 1, '4 4');
        d.text(476, 279, 'Φ = BS cos θ', C.ink, 23);
      }
    }],

    'p-alternatif': [{
      section: 'Décrire une alternance',
      title: 'Une tension alternative change de signe',
      caption: 'Le signal sinusoïdal passe successivement par des valeurs positives et négatives, puis recommence après T. Le signe indique la polarité selon les bornes choisies. La période représentée est une durée ; la fréquence vaut 1/T.',
      height: 310,
      draw(d) {
        const C = d.C;
        d.arrow(65, 251, 65, 41, C.muted);
        d.arrow(65, 151, 597, 151, C.muted);
        sine(d, 65, 151, 500, 77, 2);
        d.text(77, 31, 'Tension u(t)', C.ink, 20, 'start');
        d.text(592, 180, 'Temps t', C.muted, 18, 'end');
        d.text(179, 58, '+', C.orange, 26);
        d.text(277, 247, '−', C.blue, 26);
        dimension(d, 65, 315, 274, 'Une période T', C.purple);
        d.line(315, 151, 315, 264, C.purple, 1, '4 4');
      }
    }, {
      section: 'Utiliser une valeur efficace',
      title: 'La valeur efficace mesure le même effet thermique',
      caption: 'Pour une tension sinusoïdale, U efficace = U maximale/√2. Les deux valeurs sont positives et distinctes du signal instantané signé. Appliquée à une même résistance pendant la même durée, une tension continue de valeur U efficace produit la même énergie thermique que la sinusoïde. Les pointillés sont des repères de valeur, pas une moyenne du signal.',
      height: 330,
      draw(d) {
        const C = d.C;
        d.arrow(63, 252, 63, 38, C.muted);
        d.arrow(63, 159, 596, 159, C.muted);
        sine(d, 63, 159, 500, 88, 2);
        d.line(63, 71, 577, 71, C.orange, 2, '6 5');
        d.line(63, 159 - 88 / Math.sqrt(2), 577, 159 - 88 / Math.sqrt(2), C.green, 2, '6 5');
        d.text(569, 51, 'U maximale', C.orange, 18, 'end');
        d.text(569, 125, 'U efficace ≈ 0,707 U maximale', C.green, 17, 'end');
        d.text(56, 165, '0', C.muted, 16, 'end');
        d.text(320, 293, 'Même résistance + même durée → même chaleur', C.ink, 19);
      }
    }],

    'p-optique': [{
      section: 'Choisir le modèle de lumière',
      title: 'Sur un miroir, les deux angles sont égaux',
      caption: 'Les angles d’incidence i et de réflexion r se mesurent entre les rayons et la normale au miroir : ici i = r = 45°. Le modèle géométrique suit les trajets de lumière dans un milieu homogène ; il ne suffit pas pour expliquer les interférences et la diffraction.',
      height: 320,
      draw(d) {
        const C = d.C;
        d.line(61, 260, 579, 260, C.ink, 5);
        for (let x = 70; x < 580; x += 24) d.line(x, 262, x - 13, 276, C.muted);
        d.line(320, 32, 320, 263, C.muted, 2, '6 5');
        d.arrow(129, 69, 320, 260, C.orange, 4);
        d.arrow(320, 260, 511, 69, C.blue, 4);
        d.path('M320 190 A70 70 0 0 0 270.5 210.5', 'none', C.orange, 2);
        d.path('M320 190 A70 70 0 0 1 369.5 210.5', 'none', C.blue, 2);
        d.text(243, 181, 'i = 45°', C.orange, 20);
        d.text(398, 181, 'r = 45°', C.blue, 20);
        d.text(335, 29, 'Normale', C.muted, 18, 'start');
        d.text(97, 49, 'Incident', C.orange, 19);
        d.text(542, 49, 'Réfléchi', C.blue, 19);
        d.text(320, 309, 'Miroir plan', C.ink, 20);
      }
    }],

    'p-microscopique': [{
      section: 'Distinguer atome et noyau',
      title: 'Fission et fusion transforment les noyaux',
      caption: 'La fission sépare un noyau lourd en fragments et peut libérer des neutrons ; la fusion réunit des noyaux légers. En haut, le comptage abstrait conserve 8 pastilles orange (protons) et 8 bleues (neutrons) ; ce n’est pas un isotope réel en fission. En bas, le modèle illustre deutérium + tritium → hélium 4 + neutron : 2 protons et 3 neutrons sont conservés. Une réaction libère de l’énergie lorsque la masse totale diminue.',
      height: 340,
      draw(d) {
        const C = d.C;
        const nucleus = (x, y, count, columns, protons) => {
          for (let i = 0; i < count; i++) d.circle(x + (i % columns) * 14, y + Math.floor(i / columns) * 14, 8, i < protons ? '#f5bc83' : '#c4d6f7', i < protons ? C.orange : C.blue);
        };
        d.text(89, 39, 'Fission', C.purple, 23);
        nucleus(80, 84, 16, 4, 8);
        d.arrow(185, 106, 292, 106, C.purple, 3);
        nucleus(358, 71, 7, 4, 4);
        nucleus(358, 124, 7, 4, 4);
        d.circle(479, 81, 7, '#c4d6f7', C.blue);
        d.circle(508, 120, 7, '#c4d6f7', C.blue);
        d.arrow(445, 96, 473, 82, C.blue);
        d.text(532, 156, 'Neutrons', C.blue, 17);
        d.line(35, 182, 605, 182, C.line);
        d.text(89, 220, 'Fusion', C.green, 23);
        nucleus(90, 258, 2, 2, 1);
        nucleus(172, 258, 3, 2, 1);
        d.text(141, 272, '+', C.muted, 23);
        d.arrow(239, 270, 342, 270, C.green, 3);
        nucleus(408, 251, 4, 2, 2);
        d.circle(510, 270, 7, '#c4d6f7', C.blue);
        d.text(553, 300, 'Neutron', C.blue, 17);
      }
    }]
  });
})(globalThis);
