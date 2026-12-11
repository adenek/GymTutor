/* Schémas placés auprès des notions de chimie, biologie et physique. */
(function (root) {
  'use strict';

  root.GymSectionDiagrams.register({
    'c-matiere': { modelSection: 'Séparer sans transformer' },
    'c-atome': {
      modelSection: 'Identifier le noyau',
      diagrams: [{
        section: 'Suivre les électrons',
        title: 'Un ion se forme en échangeant des électrons',
        caption: 'Dans chaque ligne, le nombre de protons reste identique : l’élément ne change pas. Les neutrons, également inchangés, ne sont pas représentés. La perte d’un électron donne une charge +1 ; le gain donne −1.',
        height: 300,
        draw(d) {
          const C = d.C;
          d.box(24, 20, 210, 108, ['Na : atome neutre', '11 protons', '11 électrons'], C.light, C.ink);
          d.box(406, 20, 210, 108, ['Na⁺ : cation', '11 protons', '10 électrons'], '#fff0dd', C.orange);
          d.text(320, 52, 'Perd 1 e⁻', C.orange, 18);
          d.arrow(246, 85, 394, 85, C.orange, 3);
          d.box(24, 164, 210, 108, ['Cl : atome neutre', '17 protons', '17 électrons'], C.light, C.ink);
          d.box(406, 164, 210, 108, ['Cl⁻ : anion', '17 protons', '18 électrons'], '#e7f4ed', C.green);
          d.text(320, 196, 'Gagne 1 e⁻', C.green, 18);
          d.arrow(246, 229, 394, 229, C.green, 3);
        }
      }]
    },
    'c-periodique': { modelSection: 'Se repérer dans le tableau' },
    'c-liaisons': { modelSection: 'Combiner liaison et forme' },
    'c-reactions': {
      modelSection: 'Repérer ce qui s’épuise',
      diagrams: [{
        section: 'Équilibrer les coefficients',
        title: 'Les mêmes atomes, de nouveaux assemblages',
        caption: 'Deux molécules de dihydrogène et une molécule de dioxygène forment deux molécules d’eau dans ce bilan. Les couleurs servent à suivre H et O : leur nombre est conservé. Dessins symboliques, sans échelle et sans consigne d’expérience.',
        height: 300,
        draw(d) {
          const C = d.C;
          const atom = (x, y, symbol) => {
            d.circle(x, y, symbol === 'O' ? 21 : 15, symbol === 'O' ? '#ffe4df' : '#e1ecff', symbol === 'O' ? C.red : C.blue);
            d.text(x, y + 6, symbol, symbol === 'O' ? C.red : C.blue, 18);
          };
          const pair = (x, symbol) => {
            const gap = symbol === 'O' ? 44 : 34;
            d.line(x, 130, x + gap, 130, C.ink, 3);
            atom(x, 130, symbol); atom(x + gap, 130, symbol);
          };
          d.text(108, 48, '2 molécules H₂', C.blue, 18);
          d.text(267, 48, '1 molécule O₂', C.red, 18);
          pair(36, 'H'); pair(124, 'H');
          d.text(198, 137, '+', C.muted, 26);
          pair(247, 'O');
          d.arrow(328, 130, 382, 130, C.purple, 3);
          d.text(510, 48, '2 molécules H₂O', C.green, 18);
          for (const x of [442, 560]) {
            d.line(x, 112, x - 30, 151, C.ink, 3);
            d.line(x, 112, x + 30, 151, C.ink, 3);
            atom(x, 112, 'O'); atom(x - 30, 151, 'H'); atom(x + 30, 151, 'H');
          }
          d.box(18, 211, 286, 67, ['Avant : 4 H et 2 O'], C.light, C.ink);
          d.box(390, 211, 232, 67, ['Après : 4 H et 2 O'], '#e7f4ed', C.green);
          d.text(348, 252, '=', C.purple, 28);
        }
      }]
    },
    'c-mole': { modelSection: 'Relier masse et mole' },
    'c-solutions': {
      modelSection: 'Suivre une dilution',
      diagrams: [{
        section: 'Identifier soluté et solution',
        title: 'Soluté + solvant = solution',
        caption: 'Le sel est le soluté ; l’eau est le solvant ; l’eau salée obtenue est la solution. Sans perte de matière, 10 g + 100 g donnent 110 g de solution. Le dessin montre les récipients et leur contenu, sans représenter les particules ni une échelle de volume.',
        height: 310,
        draw(d) {
          const C = d.C;
          const vessel = (x, fill, name) => {
            d.rect(x + 18, 125, 134, 98, fill, 'none', 0);
            d.path(`M${x + 16} 89 V225 H${x + 154} V89`, 'none', C.ink, 3);
            d.text(x + 85, 187, name, C.ink, 18);
          };
          d.text(101, 42, 'Soluté', C.orange, 22);
          d.text(320, 42, 'Solvant', C.blue, 22);
          d.text(539, 42, 'Solution', C.green, 22);
          d.path('M34 224 Q101 252 168 224', '#f4f6fb', C.ink, 3);
          [[75, 186], [94, 186], [113, 186], [85, 170], [104, 170], [95, 154]].forEach(([x, y]) => d.rect(x, y, 13, 13, '#ffdaa5', C.orange, 2));
          d.text(101, 113, 'Sel', C.ink, 20);
          vessel(235, '#e2edff', 'Eau');
          vessel(454, '#d9efe8', 'Eau salée');
          d.text(211, 166, '+', C.muted, 30);
          d.arrow(417, 158, 448, 158, C.green, 3);
          d.text(101, 279, '10 g', C.orange, 24);
          d.text(320, 279, '100 g', C.blue, 24);
          d.text(539, 279, '110 g', C.green, 24);
        }
      }]
    },
    'c-acides-bases': { modelSection: 'Lire une échelle logarithmique' },
    'c-redox': { modelSection: 'Identifier le transfert' },
    'c-organique': { modelSection: 'Repérer les groupes fonctionnels' },
    'c-biochimie': { modelSection: 'Comprendre une enzyme' },

    'b-cellules': {
      modelSection: 'Comparer les organisations',
      diagrams: [{
        section: 'Délimiter et observer',
        title: 'Mesurer avec la barre d’échelle',
        caption: 'La longueur dessinée de cette cellule vaut cinq fois celle de la barre de 5 µm : sa longueur réelle est donc 25 µm. Un agrandissement change les deux longueurs affichées dans la même proportion. Cellule simplifiée pour montrer la mesure.',
        height: 290,
        draw(d) {
          const C = d.C;
          d.text(320, 28, 'Une longueur de 5 barres', C.blue, 21);
          d.line(70, 50, 570, 50, C.blue, 2);
          for (let i = 0; i <= 5; i++) d.line(70 + 100 * i, 42, 70 + 100 * i, 58, C.blue, 2);
          d.rect(70, 79, 500, 101, '#e4f2ee', C.green, 50);
          d.circle(320, 129, 27, '#e6def7', C.purple);
          d.line(70, 214, 170, 214, C.ink, 6);
          d.line(70, 204, 70, 224, C.ink, 2);
          d.line(170, 204, 170, 224, C.ink, 2);
          d.text(120, 252, '5 µm', C.ink, 20);
          d.text(405, 224, '5 × 5 µm = 25 µm', C.green, 24);
        }
      }]
    },
    'b-microorganismes': { modelSection: 'Comparer les organisations' },
    'b-plantes': { modelSection: 'Entrées et circulation' },
    'b-animaux': { modelSection: 'Décrire avant de classer' },
    'b-corps': { modelSection: 'Ventiler et transporter' },
    'b-ecologie': { modelSection: 'Suivre matière et énergie' },
    'b-metabolisme': { modelSection: 'Coupler des transformations' },
    'b-division': {
      modelSection: 'Conserver ou réduire les lots',
      diagrams: [{
        section: 'Copier avant de répartir',
        title: 'L’ADN double ; le nombre de chromosomes reste le même',
        caption: 'On suit ici un seul chromosome, sans dessiner tout le génome. Après la phase S, les deux chromatides sœurs restent associées : on compte encore un chromosome avant leur séparation. La forme en X est une représentation schématique du chromosome répliqué et condensé.',
        height: 310,
        draw(d) {
          const C = d.C;
          d.text(170, 32, 'Avant la phase S', C.blue, 21);
          d.text(470, 32, 'Après la phase S', C.green, 21);
          d.circle(170, 139, 77, C.light, C.line);
          d.circle(470, 139, 77, '#edf6f1', C.line);
          d.line(170, 94, 170, 184, C.blue, 10);
          d.circle(170, 139, 7, C.ink);
          d.path('M447 94 L470 139 L447 184', 'none', C.blue, 9);
          d.path('M493 94 L470 139 L493 184', 'none', C.green, 9);
          d.circle(470, 139, 7, C.ink);
          d.text(320, 110, 'Réplication', C.purple, 18);
          d.arrow(260, 145, 380, 145, C.purple, 3);
          d.words(170, 252, ['1 chromosome', '1 chromatide'], C.blue, 20);
          d.words(470, 252, ['1 chromosome', '2 chromatides sœurs'], C.green, 20);
        }
      }]
    },
    'b-genetique': { modelSection: 'Construire les possibilités' },
    'b-evolution': { modelSection: 'Comparer des mécanismes' },
    'b-regulation': { modelSection: 'Vérifier le sens de la boucle' },
    'b-reproduction': { modelSection: 'Suivre les étapes' },

    'p-mesures': { modelSection: 'Relier masse et volume' },
    'p-terre-univers': { modelSection: 'Mesurer de grandes distances' },
    'p-gravitation': { modelSection: 'Comprendre la force centripète' },
    'p-materiaux': { modelSection: 'Distinguer dilatation et changement d’état' },
    'p-electrostatique': { modelSection: 'Stocker de la charge' },
    'p-courant': { modelSection: 'Réduire un circuit et son générateur' },
    'p-alternatif': { modelSection: 'Transformer une tension et propager une onde' },
    'p-optique': {
      diagrams: [{
        section: 'Comprendre la réfraction',
        title: 'Les angles se mesurent à la normale',
        caption: 'Exemple air–eau : avec n₁ = 1,00 et n₂ = 1,33, un angle incident de 45° donne un angle réfracté d’environ 32°. Le rayon se rapproche de la normale en entrant dans le milieu d’indice supérieur ; sa fréquence reste inchangée. Tracé géométrique sans échelle de distance.',
        height: 360,
        draw(d) {
          const C = d.C;
          d.rect(20, 174, 600, 170, '#e8f1ff', 'none', 0);
          d.line(20, 174, 620, 174, C.muted, 2);
          d.line(320, 27, 320, 342, C.muted, 2, '7 6');
          d.text(337, 25, 'Normale', C.muted, 17, 'start');
          d.text(512, 73, 'Air : n₁ = 1,00', C.ink, 20);
          d.text(139, 280, 'Eau : n₂ = 1,33', C.blue, 20);
          d.arrow(176, 30, 320, 174, C.orange, 4);
          d.arrow(320, 174, 422, 337, C.blue, 4);
          d.path('M320 114 A60 60 0 0 0 277.6 131.6', 'none', C.orange, 2);
          d.path('M320 234 A60 60 0 0 0 351.8 224.9', 'none', C.blue, 2);
          d.text(268, 96, 'i = 45°', C.orange, 20);
          d.text(373, 252, 'r ≈ 32°', C.blue, 20);
        }
      }]
    },
    'p-microscopique': {
      diagrams: [{
        section: 'Suivre une désintégration radioactive',
        title: 'Chaque demi-vie divise encore la quantité restante par deux',
        caption: 'Les hauteurs sont proportionnelles au nombre moyen de noyaux non désintégrés : 800 000, puis 400 000, 200 000 et 100 000. Chaque intervalle T½ agit sur ce qui reste. Pour un grand ensemble de noyaux, il s’agit de valeurs moyennes, pas d’un calendrier individuel.',
        height: 310,
        draw(d) {
          const C = d.C;
          const stages = [
            { x: 80, label: 'N₀', amount: '800 000', height: 144 },
            { x: 240, label: 'N₀/2', amount: '400 000', height: 72 },
            { x: 400, label: 'N₀/4', amount: '200 000', height: 36 },
            { x: 560, label: 'N₀/8', amount: '100 000', height: 18 }
          ];
          for (const [i, stage] of stages.entries()) {
            d.text(stage.x, 61, stage.label, C.blue, 23);
            d.rect(stage.x - 42, 242 - stage.height, 84, stage.height, i === 3 ? C.green : C.blue, 'none', 3);
            d.text(stage.x, 281, stage.amount, i === 3 ? C.green : C.ink, 21);
            if (i < stages.length - 1) {
              d.arrow(stage.x + 52, 48, stage.x + 108, 48, C.purple, 2);
              d.text(stage.x + 80, 24, 'T½', C.purple, 18);
            }
          }
          d.line(21, 243, 619, 243, C.muted, 2);
        }
      }]
    }
  });
})(globalThis);
