// Exercices de mathématiques paramétrés, sans service externe.
// La correction est calculée avec les mêmes données exactes que l'énoncé.

function integer(rng, min, max) {
  const value = rng();
  if (!(value >= 0 && value < 1)) throw new RangeError('Le générateur aléatoire doit renvoyer un nombre entre 0 inclus et 1 exclu.');
  return min + Math.floor(value * (max - min + 1));
}
function pick(rng, values) { return values[integer(rng, 0, values.length - 1)]; }
function fmt(value) { return String(Object.is(value, -0) ? 0 : Number(value.toPrecision(12))).replace('.', ','); }
function gcd(a, b) { while (b) [a, b] = [b, a % b]; return Math.abs(a); }
function fraction(a, b) {
  if (b < 0) { a = -a; b = -b; }
  const divisor = gcd(Math.abs(a), b);
  return b / divisor === 1 ? String(a / divisor) : `${a / divisor}/${b / divisor}`;
}
function polynomial(a, b, c) {
  const term = (v, suffix) => `${v < 0 ? '−' : '+'} ${Math.abs(v)}${suffix}`;
  return `${a}x² ${term(b, 'x')} ${term(c, '')}`;
}
function factorial(n) { let product = 1; for (let k = 2; k <= n; k++) product *= k; return product; }
function combinations(n, k) { return factorial(n) / (factorial(k) * factorial(n - k)); }
function numeric(difficulty, question, answer, hints, solution, unit, tolerance = 1e-8) {
  const exercise = { kind: 'numeric', question, answer, tolerance, hints, solution, difficulty };
  if (unit) exercise.unit = unit;
  return exercise;
}
function multiple(difficulty, question, answer, distractors, rng, hints, solution) {
  const choices = [...new Set([answer, ...distractors])];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = integer(rng, 0, i);
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return { kind: 'choice', question, choices, answer, hints, solution, difficulty };
}

const handlers = {
  'm-nombres'(level, rng) {
    if (level === 1) {
      const a = integer(rng, -20, 20), b = pick(rng, [-15, -12, -7, -3, 4, 8, 13]);
      return numeric(level, `Calculer ${a} − (${b}).`, a - b,
        ['Soustraire revient à ajouter l’opposé.', `L’opposé de ${b} est ${-b}.`],
        [`${a} − (${b}) = ${a} + (${-b}) = ${a - b}.`]);
    }
    const a = integer(rng, 1, 9), b = integer(rng, 2, 9), c = integer(rng, 1, 9), d = integer(rng, 2, 9);
    if (level === 2) return numeric(level, `Calculer ${a}/${b} + ${c}/${d}. Une fraction est acceptée.`, a / b + c / d,
      [`Le dénominateur ${b * d} est commun aux deux fractions.`, `Les nouveaux numérateurs sont ${a * d} et ${c * b}.`],
      [`La somme est (${a * d} + ${c * b})/${b * d} = ${fraction(a * d + c * b, b * d)}.`]);
    const e = integer(rng, 1, 5), f = integer(rng, 2, 8), numerator = (a * d - c * b) * f, denominator = b * d * e;
    return numeric(level, `Calculer (${a}/${b} − ${c}/${d}) ÷ (${e}/${f}). Une fraction est acceptée.`, numerator / denominator,
      ['Calcule d’abord la différence avec un dénominateur commun.', `Diviser par ${e}/${f} revient à multiplier par ${f}/${e}.`],
      [`La différence vaut ${fraction(a * d - c * b, b * d)}.`, `Après multiplication par l’inverse : ${fraction(numerator, denominator)}.`]);
  },
  'm-proportions'(level, rng) {
    const initial = integer(rng, 4, 20) * 100, p = integer(rng, 1, 6) * 5;
    if (level === 1) return numeric(level, `Calculer ${p} % de ${initial}.`, initial * p / 100,
      ['Un pourcentage est une fraction de 100.', `Multiplie ${initial} par ${fmt(p / 100)}.`],
      [`${initial} × ${p}/100 = ${initial * p / 100}.`]);
    const q = integer(rng, 1, 5) * 5, final = initial * (100 + p) * (100 - q) / 10000;
    if (level === 2) return numeric(level, `Un prix de ${initial} Kč augmente de ${p} %, puis baisse de ${q} %. Quel est le prix final en Kč ?`, final,
      [`La hausse multiplie par ${fmt(1 + p / 100)}.`, `La baisse suivante multiplie le nouveau prix par ${fmt(1 - q / 100)}.`],
      [`Prix final = ${initial} × ${fmt(1 + p / 100)} × ${fmt(1 - q / 100)} = ${fmt(final)} Kč.`], 'Kč');
    return numeric(level, `Après une hausse de ${p} % puis une baisse de ${q} %, un prix vaut ${fmt(final)} Kč. Quel était le prix initial en Kč ?`, initial,
      ['Les coefficients des deux variations se multiplient.', `Divise le prix final par (${fmt(1 + p / 100)} × ${fmt(1 - q / 100)}).`],
      [`Coefficient global = ${fmt((100 + p) * (100 - q) / 10000)}.`, `Prix initial = ${fmt(final)} / ce coefficient = ${initial} Kč.`], 'Kč');
  },
  'm-puissances'(level, rng) {
    const a = integer(rng, 2, 6), m = integer(rng, 2, 5);
    if (level === 1) return numeric(level, `Calculer ${a}^${m}.`, a ** m,
      [`Multiplie ${m} facteurs égaux à ${a}.`, 'L’exposant n’est pas un multiplicateur de la base.'], [`${a}^${m} = ${a ** m}.`]);
    const n = integer(rng, 1, 4);
    if (level === 2) return numeric(level, `Calculer ${a}^${m} / ${a}^${n}. Une fraction est acceptée.`, a ** (m - n),
      ['Les puissances ont la même base non nulle.', 'Dans un quotient, soustrais les exposants.'],
      [`Le quotient vaut ${a}^(${m} − ${n}) = ${fmt(a ** (m - n))}.`]);
    const b = integer(rng, 2, 12);
    return numeric(level, `Calculer √((${ -b })²) + 2^(−${n}). Une fraction est acceptée.`, b + 2 ** -n,
      ['La racine carrée d’un carré donne la valeur absolue.', `2^(−${n}) = 1/${2 ** n}.`],
      [`√((${ -b })²) = ${b}.`, `La somme vaut ${b} + 1/${2 ** n} = ${fraction(b * 2 ** n + 1, 2 ** n)}.`]);
  },
  'm-expressions'(level, rng) {
    const a = integer(rng, 2, 9), x = integer(rng, -5, 8), b = integer(rng, -9, 9);
    if (level === 1) return numeric(level, `Pour x = ${x}, calculer ${a}x + (${b}).`, a * x + b,
      ['Remplace chaque x par la valeur donnée.', 'Effectue la multiplication avant l’addition.'], [`${a} × (${x}) + (${b}) = ${a * x + b}.`]);
    if (level === 2) {
      const value = x === a ? x + 1 : x;
      return numeric(level, `Pour x = ${value}, calculer (x² − ${a * a})/(x − ${a}).`, value + a,
        [`Factorise x² − ${a * a} en (x − ${a})(x + ${a}).`, `La valeur ${value} respecte x ≠ ${a}.`],
        [`Sur le domaine x ≠ ${a}, l’expression vaut x + ${a}.`, `Pour x = ${value}, le résultat est ${value + a}.`]);
    }
    const answer = `x + ${a}, avec x ≠ ${a}`;
    return multiple(level, `Quelle simplification de (x² − ${a * a})/(x − ${a}) conserve exactement le domaine initial ?`, answer,
      [`x + ${a}, pour tout réel x`, `x − ${a}, avec x ≠ ${a}`, `x + ${a}, avec x ≠ ${-a}`], rng,
      ['Le dénominateur initial impose une exclusion.', 'Une simplification retire des facteurs, pas les conditions initiales.'],
      [`x² − ${a * a} = (x − ${a})(x + ${a}).`, `Le résultat est ${answer}.`]);
  },
  'm-equations'(level, rng) {
    const x = integer(rng, -6, 9), a = integer(rng, 2, 7), b = integer(rng, -8, 8);
    if (level === 1) return numeric(level, `Résoudre ${a}x + (${b}) = ${a * x + b}. Donner x.`, x,
      [`Soustrais ${b} aux deux membres.`, `Divise par ${a}, qui est non nul.`], [`${a}x = ${a * x}, donc x = ${x}.`]);
    if (level === 2) {
      const y = integer(rng, -5, 8);
      return numeric(level, `Le système est x + y = ${x + y} et ${a}x − y = ${a * x - y}. Quelle est la valeur de x ?`, x,
        ['Additionne les équations pour éliminer y.', `Tu obtiens ${a + 1}x = ${(a + 1) * x}.`],
        [`x = ${x}.`, `En remplaçant, y = ${y} ; ce couple vérifie les deux équations.`]);
    }
    const p = integer(rng, -5, 8), q = integer(rng, 2, 7);
    return multiple(level, `Pour quelle valeur du paramètre a l’équation (a − (${p}))x = ${q}(a − (${p})) possède-t-elle une infinité de solutions ?`, String(p),
      [String(p + 1), String(p - 1), String(p + q)], rng,
      ['Le coefficient de x doit s’annuler en même temps que le membre de droite.', 'Cherche la valeur qui transforme l’équation en 0 = 0.'],
      [`Pour a = ${p}, les deux membres sont nuls pour tout x.`, `Sinon, on peut diviser et l’unique solution est x = ${q}.`]);
  },
  'm-geometrie-plane'(level, rng) {
    if (level === 1) {
      const a = integer(rng, 4, 14) * 5, b = integer(rng, 4, 14) * 5;
      return numeric(level, `Un triangle a deux angles de ${a}° et ${b}°. Quel est le troisième angle, en degrés ?`, 180 - a - b,
        ['Les angles d’un triangle totalisent 180°.', 'Soustrais les deux angles connus.'], [`180 − ${a} − ${b} = ${180 - a - b}°.`], '°');
    }
    if (level === 2) {
      const triple = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]]), k = integer(rng, 1, 4);
      const [a, b, c] = triple.map(v => v * k);
      return numeric(level, `Un triangle rectangle a une hypoténuse de ${c} cm et un côté de l’angle droit de ${a} cm. Trouver l’autre côté en cm.`, b,
        ['Le côté demandé est un côté de l’angle droit.', `Son carré vaut ${c}² − ${a}².`], [`b² = ${c * c - a * a}, donc b = ${b} cm.`], 'cm');
    }
    const area = integer(rng, 2, 20) * 4, numerator = integer(rng, 3, 7);
    return numeric(level, `Deux triangles sont semblables. Les longueurs du grand sont ${numerator}/2 fois celles du petit, dont l’aire vaut ${area} cm². Donner l’aire du grand en cm².`, area * numerator ** 2 / 4,
      ['Le rapport des aires est le carré du rapport des longueurs.', `Multiplie l’aire par (${numerator}/2)².`],
      [`Aire = ${area} × ${numerator ** 2}/4 = ${area * numerator ** 2 / 4} cm².`], 'cm²');
  },
  'm-constructions'(level, rng) {
    const x = integer(rng, -8, 8), y = integer(rng, -8, 8);
    if (level === 1) return numeric(level, `A(${x} ; ${y}) subit la symétrie centrale de centre O(0 ; 0). Quelle est l’abscisse de son image ?`, -x,
      ['Le centre O doit être le milieu de [AA′].', 'Les deux coordonnées deviennent leurs opposés.'], [`A′(${-x} ; ${-y}) : l’abscisse est ${-x}.`]);
    if (level === 2) {
      const dx = integer(rng, -7, 7), dy = pick(rng, [-6, -4, -2, 2, 3, 5]);
      return numeric(level, `A(${x} ; ${y}) subit la translation de vecteur (${dx} ; ${dy}). Quelle est l’ordonnée de son image ?`, y + dy,
        ['Additionne les composantes correspondantes.', `L’ordonnée devient ${y} + (${dy}).`], [`A′(${x + dx} ; ${y + dy}), donc l’ordonnée est ${y + dy}.`]);
    }
    const h = integer(rng, -4, 4), k = integer(rng, -4, 4), ratio = -integer(rng, 2, 4);
    return numeric(level, `L’homothétie de centre O(${h} ; ${k}) et de rapport ${ratio} transforme A(${x} ; ${y}). Quelle est l’abscisse de A′ ?`, h + ratio * (x - h),
      ['Multiplie le déplacement depuis le centre, pas la coordonnée toute seule.', `x′ = ${h} + (${ratio}) × (${x} − (${h})).`],
      [`La composante horizontale de OA vaut ${x - h}.`, `L’abscisse de l’image est ${h + ratio * (x - h)}.`]);
  },
  'm-solides'(level, rng) {
    if (level === 1) {
      const a = integer(rng, 2, 8), b = integer(rng, 2, 8), c = integer(rng, 2, 8);
      return numeric(level, `Un pavé droit mesure ${a} cm × ${b} cm × ${c} cm. Donner son volume en cm³.`, a * b * c,
        ['Le volume d’un pavé est le produit des trois dimensions.', 'Les trois dimensions utilisent déjà la même unité.'], [`V = ${a} × ${b} × ${c} = ${a * b * c} cm³.`], 'cm³');
    }
    if (level === 2) {
      const r = integer(rng, 2, 7), h = integer(rng, 2, 6) * 3, answer = 3.14 * r ** 2 * h / 3;
      return numeric(level, `Un cône droit a un rayon de ${r} cm et une hauteur de ${h} cm. Avec π = 3,14, calculer son volume en cm³.`, answer,
        ['L’aire de base vaut πr².', 'Le cône a le tiers du volume du cylindre de même base et hauteur.'], [`V = 3,14 × ${r}² × ${h}/3 = ${fmt(answer)} cm³.`], 'cm³');
    }
    const volume = integer(rng, 1, 9) * 1000, n = pick(rng, [3, 5, 7]), answer = volume * (n / 2) ** 3 / 1000;
    return numeric(level, `Un récipient a un volume de ${volume} cm³. Toutes ses longueurs sont multipliées par ${n}/2. Quelle est sa nouvelle capacité en litres ?`, answer,
      ['Les volumes sont multipliés par le cube du rapport des longueurs.', 'Convertis ensuite avec 1 000 cm³ = 1 L.'],
      [`Nouveau volume = ${volume} × (${n}/2)³ = ${volume * (n / 2) ** 3} cm³.`, `Cela représente ${fmt(answer)} L.`], 'L');
  },
  'm-donnees'(level, rng) {
    const m = integer(rng, 8, 30);
    if (level === 1) {
      const delta = integer(rng, 1, 6), values = [m - delta, m, m + delta, m];
      return numeric(level, `Calculer la moyenne de ${values.join(' ; ')}.`, m,
        ['Additionne les quatre valeurs.', 'Divise la somme par 4.'], [`Somme = ${4 * m} ; moyenne = ${4 * m}/4 = ${m}.`]);
    }
    if (level === 2) {
      const n1 = integer(rng, 2, 6), n2 = integer(rng, 2, 6), m2 = m + integer(rng, 2, 8), numerator = n1 * m + n2 * m2;
      return numeric(level, `Un groupe de ${n1} élèves a une moyenne de ${m} ; un autre de ${n2} élèves a une moyenne de ${m2}. Quelle est la moyenne globale ? Une fraction est acceptée.`, numerator / (n1 + n2),
        ['Multiplie chaque moyenne par l’effectif correspondant.', 'Divise la somme obtenue par l’effectif total.'], [`Moyenne = (${n1} × ${m} + ${n2} × ${m2})/${n1 + n2} = ${fraction(numerator, n1 + n2)}.`]);
    }
    const values = [m - 2, m, m + 1, m + 3, m + 18], target = m + 5, answer = 6 * target - values.reduce((a, b) => a + b, 0);
    return numeric(level, `La série ${values.join(' ; ')} doit être complétée par une sixième valeur pour avoir une moyenne de ${target}. Quelle valeur faut-il ajouter ?`, answer,
      ['La somme finale doit être six fois la moyenne visée.', 'Soustrais la somme des cinq valeurs déjà connues.'], [`Somme finale = 6 × ${target} = ${6 * target}.`, `Les cinq valeurs totalisent ${5 * m + 20} ; il manque ${answer}.`]);
  },
};

Object.assign(handlers, {
  'm-logique'(level, rng) {
    if (level === 1) {
      const a = integer(rng, 1, 20), answer = `{${a + 1}, ${a + 2}}`;
      return multiple(level, `A = {${a}, ${a + 1}, ${a + 2}} et B = {${a + 1}, ${a + 2}, ${a + 3}}. Quelle est leur intersection ?`, answer,
        [`{${a}, ${a + 1}, ${a + 2}, ${a + 3}}`, `{${a}, ${a + 3}}`, '{}'], rng,
        ['L’intersection ne garde que les éléments communs.', 'Lis les éléments qui figurent dans les deux ensembles.'], [`A ∩ B = ${answer}.`]);
    }
    if (level === 2) {
      const a = integer(rng, 15, 30), b = integer(rng, 10, 25), shared = integer(rng, 3, 8);
      return numeric(level, `Dans un groupe, ${a} élèves étudient le français, ${b} l’allemand et ${shared} les deux. Combien étudient au moins une de ces langues ?`, a + b - shared,
        ['Les élèves des deux groupes sont comptés deux fois par l’addition.', 'Soustrais une fois l’effectif commun.'], [`|F ∪ A| = ${a} + ${b} − ${shared} = ${a + b - shared}.`]);
    }
    const threshold = integer(rng, 5, 18), answer = `Il existe un élève dont le score est inférieur ou égal à ${threshold}.`;
    return multiple(level, `Quelle est la négation de « Tous les élèves ont un score strictement supérieur à ${threshold} » ?`, answer,
      [`Tous les élèves ont un score inférieur ou égal à ${threshold}.`, `Il existe un élève dont le score est strictement supérieur à ${threshold}.`, `Aucun élève n’a un score supérieur à ${threshold}.`], rng,
      ['Nier « tous » donne « il existe au moins un ».', 'La négation de > est ≤.'],
      ['On change le quantificateur et on nie la propriété, sans dire que tous échouent.', answer]);
  },
  'm-inequations'(level, rng) {
    if (level === 1) {
      const a = integer(rng, 2, 7), boundary = integer(rng, -6, 8), answer = `x < ${boundary}`;
      return multiple(level, `Résoudre −${a}x > ${-a * boundary}.`, answer,
        [`x > ${boundary}`, `x < ${-boundary - 1}`, `x ≥ ${boundary}`], rng,
        ['Divise les deux membres par le coefficient de x.', 'Ce coefficient est négatif : il faut inverser le sens.'], [`La division par −${a} donne ${answer}.`]);
    }
    const r = integer(rng, -7, 3), s = r + integer(rng, 2, 8);
    if (level === 2) {
      const answer = `[${r} ; ${s}]`;
      return multiple(level, `Résoudre (x − (${r}))(x − (${s})) ≤ 0.`, answer,
        [`]${r} ; ${s}[`, `]−∞ ; ${r}] ∪ [${s} ; +∞[`, 'ℝ'], rng,
        [`Les zéros sont ${r} et ${s}.`, 'Le produit est négatif entre les racines ; ≤ inclut les zéros.'], [`L’ensemble des solutions est ${answer}.`]);
    }
    const answer = `]−∞ ; ${r}] ∪ ]${s} ; +∞[`;
    return multiple(level, `Résoudre (x − (${r}))/(x − (${s})) ≥ 0.`, answer,
      [`[${r} ; ${s}]`, `]−∞ ; ${r}] ∪ [${s} ; +∞[`, `]${r} ; ${s}[`], rng,
      [`x = ${s} est interdit ; le numérateur s’annule en ${r}.`, 'Le quotient est non négatif lorsque ses facteurs ont le même signe ou lorsque seul le numérateur est nul.'],
      [`Pour x ≤ ${r}, les deux facteurs sont négatifs ou le numérateur est nul.`, `Pour x > ${s}, les deux sont positifs. La valeur ${s} reste exclue.`, `Solution : ${answer}.`]);
  },
  'm-quadratique'(level, rng) {
    if (level === 1) {
      const a = integer(rng, 1, 4), b = integer(rng, -9, 9), c = integer(rng, -8, 8);
      return numeric(level, `Calculer le discriminant de ${polynomial(a, b, c)}.`, b * b - 4 * a * c,
        ['Le discriminant vaut b² − 4ac.', `Ici a = ${a}, b = ${b} et c = ${c}.`], [`Δ = (${b})² − 4 × ${a} × (${c}) = ${b * b - 4 * a * c}.`]);
    }
    const r = integer(rng, -6, 4), s = r + integer(rng, 2, 7), a = integer(rng, 1, 3);
    if (level === 2) return numeric(level, `Quelle est la plus grande solution réelle de ${polynomial(a, -a * (r + s), a * r * s)} = 0 ?`, s,
      ['Calcule les racines ou recherche une factorisation.', `Le trinôme se factorise en ${a}(x − (${r}))(x − (${s})).`],
      [`Les racines sont ${r} et ${s}.`, `La plus grande est ${s}.`]);
    const leading = -a, answer = `[${r} ; ${s}]`;
    return multiple(level, `Résoudre ${polynomial(leading, -leading * (r + s), leading * r * s)} ≥ 0.`, answer,
      [`]${r} ; ${s}[`, `]−∞ ; ${r}] ∪ [${s} ; +∞[`, 'ℝ'], rng,
      [`Les racines sont ${r} et ${s}.`, 'Le coefficient de x² est négatif : le trinôme est positif entre les racines.'],
      [`La factorisation est ${leading}(x − (${r}))(x − (${s})).`, `L’inégalité large inclut les racines : ${answer}.`]);
  },
  'm-equations-domaines'(level, rng) {
    const p = integer(rng, -6, 8);
    if (level === 1) return numeric(level, `Quelle valeur de x est interdite dans ${integer(rng, 2, 9)}/(x − (${p})) ?`, p,
      ['Le dénominateur ne doit pas être nul.', `Résous x − (${p}) = 0.`], [`La valeur interdite est x = ${p}.`]);
    if (level === 2) {
      const r = integer(rng, 2, 8), c = r * r - r;
      return numeric(level, `Résoudre √(x + ${c}) = x. Donner l’unique solution réelle.`, r,
        ['Le membre de gauche est non négatif, donc il faut x ≥ 0.', `L’élévation au carré donne x² − x − ${c} = 0.`],
        [`Les racines de (x − ${r})(x − (${1 - r})) sont ${r} et ${1 - r}.`, `Seule ${r} respecte x ≥ 0 ; √(${r} + ${c}) = ${r}.`]);
    }
    const q = integer(rng, 2, 9);
    return multiple(level, `Pour quelle valeur de a l’équation (a − (${p}))x = ${q} n’a-t-elle aucune solution réelle ?`, String(p),
      [String(p + 1), String(p - 1), String(p + q)], rng,
      ['Si le coefficient de x est non nul, on peut diviser et obtenir une solution.', `Aucune solution apparaît si l’équation devient 0x = ${q}.`],
      [`Pour a = ${p}, le coefficient s’annule alors que ${q} ≠ 0.`, 'Pour toute autre valeur de a, une unique solution existe.']);
  },
  'm-fonctions'(level, rng) {
    if (level === 1) {
      const a = pick(rng, [-5, -3, -2, 2, 3, 5]), b = integer(rng, -7, 7), x = integer(rng, -5, 6);
      return numeric(level, `Pour f(x) = ${a}x + (${b}), calculer f(${x}).`, a * x + b,
        ['Remplace l’entrée x dans la formule.', 'Le résultat est l’ordonnée du point du graphe.'], [`f(${x}) = ${a} × (${x}) + (${b}) = ${a * x + b}.`]);
    }
    if (level === 2) {
      const a = pick(rng, [-4, -2, -1, 1, 2, 4]), b = integer(rng, -5, 5), x1 = integer(rng, -5, 2), x2 = x1 + integer(rng, 2, 6);
      return numeric(level, `Une droite passe par (${x1} ; ${a * x1 + b}) et (${x2} ; ${a * x2 + b}). Quelle est sa pente ?`, a,
        ['La pente est variation verticale / variation horizontale.', `Calcule (${a * x2 + b} − (${a * x1 + b}))/(${x2} − (${x1})).`],
        [`La variation verticale vaut ${a * (x2 - x1)} et l’horizontale ${x2 - x1}.`, `La pente vaut ${a}.`]);
    }
    const q = integer(rng, -5, 3), p = q + integer(rng, 2, 8), answer = `]−∞ ; ${q}[ ∪ ]${q} ; ${p}]`;
    return multiple(level, `Quel est le domaine de f(x) = √(${p} − x)/(x − (${q})) ?`, answer,
      [`]−∞ ; ${p}]`, `]−∞ ; ${q}] ∪ [${q} ; ${p}]`, `[${p} ; +∞[`], rng,
      ['Le radicand doit être non négatif et le dénominateur non nul.', `La racine impose x ≤ ${p} ; le dénominateur exclut ${q}.`],
      [`On intersecte x ≤ ${p} avec x ≠ ${q}.`, `Domaine : ${answer}.`]);
  },
  'm-fonctions-quadratiques'(level, rng) {
    const h = integer(rng, -6, 6), k = integer(rng, -10, 10), a = pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (level === 1) return numeric(level, `Quelle est l’abscisse du sommet de f(x) = ${a}(x − (${h}))² + (${k}) ?`, h,
      ['Compare à la forme a(x − h)² + k.', 'Le carré s’annule lorsque x = h.'], [`Le sommet est (${h} ; ${k}), donc son abscisse est ${h}.`]);
    if (level === 2) return numeric(level, `Sur ℝ, quelle est la valeur ${a > 0 ? 'minimale' : 'maximale'} de f(x) = ${polynomial(a, -2 * a * h, a * h * h + k)} ?`, k,
      ['Calcule l’abscisse du sommet : −b/(2a).', `Le sommet a pour abscisse ${h} ; calcule la valeur de f à cet endroit.`],
      [`La forme canonique est ${a}(x − (${h}))² + (${k}).`, `Comme a ${a > 0 ? '>' : '<'} 0, le sommet donne un ${a > 0 ? 'minimum' : 'maximum'} égal à ${k}.`]);
    const side = integer(rng, 3, 12);
    return numeric(level, `Un rectangle a un périmètre de ${4 * side} cm. Quelle est son aire maximale en cm² ?`, side ** 2,
      [`Si un côté vaut x, l’autre vaut ${2 * side} − x.`, `A(x) = x(${2 * side} − x) ; cherche le sommet dans 0 < x < ${2 * side}.`],
      [`A(x) = −(x − ${side})² + ${side ** 2}.`, `Le maximum est atteint pour le carré de côté ${side} cm, d’aire ${side ** 2} cm².`], 'cm²');
  },
  'm-fonctions-rationnelles'(level, rng) {
    if (level === 1) {
      const h = integer(rng, -5, 6), root = integer(rng, 2, 9);
      return numeric(level, `Pour f(x) = √(x − (${h})), calculer f(${h + root ** 2}).`, root,
        ['Remplace x, puis calcule le radicand.', `Le radicand vaut ${root ** 2}.`], [`f(${h + root ** 2}) = √${root ** 2} = ${root}.`]);
    }
    if (level === 2) {
      const A = integer(rng, 2, 12), h = integer(rng, -5, 5), k = integer(rng, -5, 5), delta = pick(rng, [-4, -3, -2, 2, 3, 4]);
      return numeric(level, `Pour f(x) = ${A}/(x − (${h})) + (${k}), calculer f(${h + delta}). Une fraction est acceptée.`, A / delta + k,
        ['L’entrée donnée n’est pas égale à la valeur interdite.', `Le dénominateur vaut ${delta}.`], [`f(${h + delta}) = ${A}/${delta} + (${k}) = ${fraction(A + k * delta, delta)}.`]);
    }
    const p = integer(rng, -5, 3), q = p + integer(rng, 2, 7), answer = `[${p} ; ${q}[ ∪ ]${q} ; +∞[`;
    return multiple(level, `Déterminer le domaine de f(x) = √(x − (${p}))/(x − (${q})).`, answer,
      [`[${p} ; +∞[`, `]${p} ; ${q}[ ∪ ]${q} ; +∞[`, `]−∞ ; ${p}]`], rng,
      [`La racine impose x ≥ ${p}.`, `Le dénominateur interdit x = ${q}.`], [`Les deux conditions doivent être respectées ensemble.`, `Domaine : ${answer}.`]);
  },
  'm-exp-log'(level, rng) {
    if (level === 1) {
      const base = integer(rng, 2, 5), power = integer(rng, 2, 5);
      return numeric(level, `Calculer le logarithme en base ${base} de ${base ** power}.`, power,
        ['Un logarithme demande quel exposant donne la valeur.', `${base}^${power} = ${base ** power}.`], [`log en base ${base} de ${base ** power} = ${power}.`]);
    }
    if (level === 2) {
      const base = integer(rng, 2, 5), power = integer(rng, 2, 5), p = integer(rng, -4, 5);
      return numeric(level, `Résoudre ${base}^(x + (${p})) = ${base ** power}. Donner x.`, power - p,
        [`Écris le membre de droite comme ${base}^${power}.`, 'Une exponentielle de base > 1 est injective : les exposants sont égaux.'],
        [`x + (${p}) = ${power}, donc x = ${power - p}.`]);
    }
    const p = integer(rng, -3, 4), q = p + integer(rng, 1, 4), gap = integer(rng, 1, 4), x = q + gap, base = (x - p) * (x - q);
    return numeric(level, `Résoudre log en base ${base} de (x − (${p})) + log en base ${base} de (x − (${q})) = 1. Donner l’unique solution réelle.`, x,
      [`Les arguments positifs imposent x > ${q}.`, `Regroupe en un logarithme : (x − (${p}))(x − (${q})) = ${base}.`],
      [`L’équation quadratique a pour racines ${x} et ${p + q - x}.`, `Seule ${x} respecte x > ${q} ; les arguments positifs ont un produit égal à la base.`]);
  },
  'm-trigonometrie'(level, rng) {
    if (level === 1) {
      const opposite = integer(rng, 2, 12), hypotenuse = opposite + integer(rng, 3, 15);
      return numeric(level, `Dans un triangle rectangle, le côté opposé à l’angle α mesure ${opposite} cm et l’hypoténuse ${hypotenuse} cm. Calculer sin α. Une fraction est acceptée.`, opposite / hypotenuse,
        ['Le sinus est un rapport de deux longueurs.', 'Divise le côté opposé par l’hypoténuse.'], [`sin α = ${opposite}/${hypotenuse} = ${fraction(opposite, hypotenuse)}.`]);
    }
    if (level === 2) {
      const a = integer(rng, 2, 15);
      return numeric(level, `Dans un triangle, le côté opposé à 30° mesure ${a} cm. Quelle est la longueur du côté opposé à 90°, en cm ? Prends sin 30° = 1/2.`, 2 * a,
        ['Le théorème du sinus relie côtés et angles opposés.', `${a}/sin 30° = b/sin 90° et sin 90° = 1.`],
        [`b = ${a}/(1/2) = ${2 * a} cm.`], 'cm');
    }
    const scale = integer(rng, 1, 6);
    return numeric(level, `Deux côtés d’un triangle mesurent ${5 * scale} cm et ${8 * scale} cm ; l’angle compris vaut 60°. Quelle est la longueur du troisième côté en cm ? Prends cos 60° = 1/2.`, 7 * scale,
      ['L’angle est compris entre les côtés connus : applique le théorème du cosinus.', `c² = ${5 * scale}² + ${8 * scale}² − 2 × ${5 * scale} × ${8 * scale} × 1/2.`],
      [`c² = ${49 * scale ** 2}.`, `La longueur positive est c = ${7 * scale} cm.`], 'cm');
  },
});

Object.assign(handlers, {
  'm-suites'(level, rng) {
    if (level === 1) {
      const first = integer(rng, -5, 10), difference = pick(rng, [-4, -3, -2, 2, 3, 4]), n = integer(rng, 4, 10);
      return numeric(level, `Une suite arithmétique commence par u₀ = ${first} et ajoute ${difference} à chaque étape. Calculer u${n}.`, first + n * difference,
        ['L’indice de départ est 0 : il faut n étapes.', 'Utilise uₙ = u₀ + nr.'], [`u${n} = ${first} + ${n} × (${difference}) = ${first + n * difference}.`]);
    }
    if (level === 2) {
      const first = integer(rng, 2, 7), ratio = integer(rng, 2, 3), n = integer(rng, 3, 6);
      return numeric(level, `Une suite géométrique vérifie u₀ = ${first} et uₙ₊₁ = ${ratio}uₙ. Calculer u${n}.`, first * ratio ** n,
        ['Chaque étape multiplie par le même rapport.', `Depuis le rang 0, il faut ${n} multiplications.`], [`u${n} = ${first} × ${ratio}^${n} = ${first * ratio ** n}.`]);
    }
    const capital = integer(rng, 2, 20) * 1000, rate = integer(rng, 2, 7), years = integer(rng, 2, 5);
    const denominator = 100n ** BigInt(years);
    const numerator = BigInt(capital) * BigInt(100 + rate) ** BigInt(years) * 100n;
    const answer = Number((numerator + denominator / 2n) / denominator) / 100;
    return numeric(level, `Un capital de ${capital} Kč rapporte ${rate} % par an avec intérêts composés, sans frais ni versement supplémentaire. Quel est le capital après ${years} ans, en Kč ? Arrondir au centime.`, answer,
      ['Les intérêts de chaque année sont ajoutés au capital.', `Calcule ${capital} × ${fmt(1 + rate / 100)}^${years}, puis arrondis seulement à la fin.`],
      [`Capital = ${capital} × (${1 + rate / 100})^${years}.`, `Après arrondi au centime : ${fmt(answer)} Kč.`], 'Kč', 1e-6);
  },
  'm-espace'(level, rng) {
    if (level === 1) {
      const k = integer(rng, 1, 6);
      return numeric(level, `Un pavé droit a des arêtes de ${2 * k} cm, ${3 * k} cm et ${6 * k} cm. Quelle est sa diagonale de l’espace en cm ?`, 7 * k,
        ['La diagonale utilise les trois dimensions perpendiculaires.', 'Applique d² = a² + b² + c².'], [`d² = ${4 * k * k} + ${9 * k * k} + ${36 * k * k} = ${49 * k * k}.`, `d = ${7 * k} cm.`], 'cm');
    }
    if (level === 2) {
      const offset = integer(rng, 1, 8), answer = 'Gauches : ni sécantes ni parallèles.';
      return multiple(level, `Dans l’espace, D₁ contient les points (t ; 0 ; 0) et D₂ les points (0 ; ${offset} ; s), avec t et s réels. Quelle est leur position relative ?`, answer,
        ['Sécantes.', 'Parallèles.', 'Confondues.'], rng,
        [`La coordonnée y vaut toujours 0 sur D₁ et ${offset} sur D₂ : aucun point commun.`, 'Leurs directions (1 ; 0 ; 0) et (0 ; 0 ; 1) ne sont pas colinéaires.'],
        ['Les droites ne sont ni parallèles ni sécantes ; elles sont donc gauches.']);
    }
    const denominator = integer(rng, 3, 5), numerator = integer(rng, 1, denominator - 1), coefficient = integer(rng, 2, 8), heightUnit = integer(rng, 2, 7);
    const volume = denominator ** 3 * coefficient, answer = numerator ** 3 * coefficient;
    return numeric(level, `Une pyramide de volume ${volume} cm³ et de hauteur ${denominator * heightUnit} cm est coupée parallèlement à sa base, à ${numerator * heightUnit} cm du sommet. Quel est le volume de la petite pyramide près du sommet, en cm³ ?`, answer,
      [`Le rapport des longueurs est ${numerator}/${denominator}.`, 'Le rapport des volumes est le cube du rapport des longueurs.'],
      [`V petit = ${volume} × (${numerator}/${denominator})³ = ${answer} cm³.`], 'cm³');
  },
  'm-vecteurs'(level, rng) {
    if (level === 1) {
      const k = integer(rng, 1, 7), sign = pick(rng, [-1, 1]);
      return numeric(level, `Dans un repère orthonormé, quelle est la norme du vecteur (${sign * 3 * k} ; ${4 * k}) ?`, 5 * k,
        ['La norme est √(x² + y²).', 'Les carrés éliminent le signe des composantes.'], [`Norme = √(${9 * k * k} + ${16 * k * k}) = ${5 * k}.`]);
    }
    if (level === 2) {
      const a = integer(rng, 1, 5), b = integer(rng, 1, 5), x = integer(rng, -5, 5), y = integer(rng, -5, 5), c = -a * x - b * y;
      return numeric(level, `Une droite d’équation ${a}x + ${b}y + c = 0 passe par A(${x} ; ${y}). Calculer c.`, c,
        ['Les coordonnées de A doivent vérifier l’équation.', 'Remplace x et y, puis isole c.'], [`${a} × (${x}) + ${b} × (${y}) + c = 0.`, `c = ${c}.`]);
    }
    const x = integer(rng, -5, 5), y = integer(rng, -5, 5), c = integer(rng, -12, 12), numerator = Math.abs(3 * x + 4 * y + c);
    return numeric(level, `Dans un repère orthonormé, quelle est la distance de M(${x} ; ${y}) à la droite 3x + 4y + (${c}) = 0 ? Une fraction est acceptée.`, numerator / 5,
      ['Utilise |ax₀ + by₀ + c|/√(a² + b²).', 'Le dénominateur vaut √(3² + 4²) = 5.'],
      [`Le numérateur vaut |3 × (${x}) + 4 × (${y}) + (${c})| = ${numerator}.`, `Distance = ${fraction(numerator, 5)}.`]);
  },
  'm-coniques'(level, rng) {
    if (level === 1) {
      const h = integer(rng, -7, 7), k = integer(rng, -7, 7), r = integer(rng, 2, 9);
      return numeric(level, `Quelle est l’abscisse du centre du cercle (x − (${h}))² + (y − (${k}))² = ${r * r} ?`, h,
        ['Compare à (x − h)² + (y − k)² = r².', 'Lis h sans oublier le signe à l’intérieur de la parenthèse.'], [`Le centre est (${h} ; ${k}), donc son abscisse est ${h}.`]);
    }
    if (level === 2) {
      const triple = pick(rng, [[3, 4, 5], [5, 12, 13]]), scale = integer(rng, 1, 3), b = triple[0] * scale, c = triple[1] * scale, a = triple[2] * scale;
      return numeric(level, `L’ellipse x²/${a * a} + y²/${b * b} = 1 a pour foyers (−c ; 0) et (c ; 0), avec c > 0. Calculer c.`, c,
        ['Pour une ellipse, c² = a² − b².', 'Les dénominateurs sont déjà les carrés des demi-axes.'], [`c² = ${a * a} − ${b * b} = ${c * c}, donc c = ${c}.`]);
    }
    const h = integer(rng, -5, 5), k = integer(rng, -5, 5), scale = integer(rng, 1, 4), radius = 5 * scale, ordinate = k + 3 * scale;
    return numeric(level, `Le cercle (x − (${h}))² + (y − (${k}))² = ${radius * radius} coupe la droite y = ${ordinate}. Quelle est la plus grande abscisse d’un point d’intersection ?`, h + 4 * scale,
      ['Remplace y par la valeur de la droite.', `Le carré (x − (${h}))² vaut ${radius * radius} − ${9 * scale * scale}.`],
      [`(x − (${h}))² = ${16 * scale * scale}.`, `Les abscisses sont ${h - 4 * scale} et ${h + 4 * scale} ; la plus grande est ${h + 4 * scale}.`]);
  },
  'm-combinatoire'(level, rng) {
    if (level === 1) {
      const n = integer(rng, 3, 7);
      return numeric(level, `De combien de façons peut-on ranger ${n} livres tous différents sur une étagère ?`, factorial(n),
        ['Chaque livre n’est utilisé qu’une fois et l’ordre compte.', `Calcule ${n}!.`], [`Nombre de rangements = ${n}! = ${factorial(n)}.`]);
    }
    if (level === 2) {
      const n = integer(rng, 5, 10), roles = integer(rng, 2, 3), answer = factorial(n) / factorial(n - roles), names = roles === 2 ? 'un président et un secrétaire' : 'un président, un secrétaire et un trésorier';
      return numeric(level, `Parmi ${n} élèves, on choisit ${names}, avec une personne différente pour chaque rôle. Combien de choix sont possibles ?`, answer,
        ['L’ordre compte parce que les rôles sont distincts.', 'Après chaque choix, il reste une personne de moins.'], [`Nombre d’arrangements = ${n}!/(${n} − ${roles})! = ${answer}.`]);
    }
    const nA = integer(rng, 2, 6), nB = integer(rng, 3, 7), answer = combinations(nA, 2) * nB;
    return numeric(level, `Un groupe contient ${nA} élèves de la classe A et ${nB} de la classe B. Combien de comités sans rôles peut-on former avec exactement 2 élèves de A et 1 de B ?`, answer,
      ['Choisis les deux élèves de A sans les ordonner.', 'Multiplie par le nombre de choix pour l’élève de B.'],
      [`Choix dans A : C(${nA},2) = ${combinations(nA, 2)}.`, `Total = ${combinations(nA, 2)} × ${nB} = ${answer}.`]);
  },
  'm-probabilites'(level, rng) {
    const red = integer(rng, 2, 8), blue = integer(rng, 2, 8), total = red + blue;
    if (level === 1) return numeric(level, `Un sac contient ${red} boules rouges et ${blue} bleues, toutes équiprobables au tirage. Quelle est la probabilité de tirer une rouge ? Donner un nombre entre 0 et 1, ou une fraction.`, red / total,
      ['Compte les issues favorables et toutes les issues possibles.', 'La probabilité est une proportion.'], [`P(rouge) = ${red}/${total} = ${fraction(red, total)}.`]);
    if (level === 2) return numeric(level, `Un sac contient ${red} boules rouges et ${blue} bleues. On tire deux boules au hasard sans remise. Quelle est la probabilité de deux rouges ? Une fraction est acceptée.`, red * (red - 1) / (total * (total - 1)),
      [`La première rouge a une probabilité de ${red}/${total}.`, `Après cette rouge, il reste ${red - 1} rouges parmi ${total - 1} boules.`],
      [`P = (${red}/${total}) × (${red - 1}/${total - 1}) = ${fraction(red * (red - 1), total * (total - 1))}.`]);
    const p = integer(rng, 2, 7) / 10, q = integer(rng, 2, 7) / 10, answer = p + q - p * q;
    return numeric(level, `A et B sont indépendants, avec P(A) = ${fmt(p)} et P(B) = ${fmt(q)}. Calculer la probabilité d’au moins l’un des deux événements.`, answer,
      ['Calcule d’abord P(A ∩ B) avec l’indépendance.', 'Pour l’union, additionne les probabilités puis soustrais l’intersection.'],
      [`P(A ∩ B) = ${fmt(p)} × ${fmt(q)} = ${fmt(p * q)}.`, `P(A ∪ B) = ${fmt(p)} + ${fmt(q)} − ${fmt(p * q)} = ${fmt(answer)}.`]);
  },
  'm-statistiques'(level, rng) {
    if (level === 1) {
      const x = integer(rng, 5, 15), y = x + integer(rng, 3, 8), a = integer(rng, 2, 5), b = integer(rng, 2, 5), numerator = a * x + b * y;
      return numeric(level, `La valeur ${x} a un effectif de ${a}, la valeur ${y} un effectif de ${b}. Quelle est la moyenne pondérée ? Une fraction est acceptée.`, numerator / (a + b),
        ['Multiplie chaque valeur par son effectif.', 'Divise la somme par l’effectif total.'], [`Moyenne = (${a} × ${x} + ${b} × ${y})/${a + b} = ${fraction(numerator, a + b)}.`]);
    }
    if (level === 2) {
      const m = integer(rng, 5, 20), delta = integer(rng, 2, 7), answer = 2 * delta * delta / 3;
      return numeric(level, `Pour la population ${m - delta} ; ${m} ; ${m + delta}, calculer la variance descriptive en divisant par n, et non par n − 1. Une fraction est acceptée.`, answer,
        [`La moyenne est ${m}.`, 'Calcule les carrés des écarts à la moyenne, puis leur moyenne.'],
        [`Les carrés des écarts sont ${delta * delta}, 0 et ${delta * delta}.`, `Variance = ${2 * delta * delta}/3 = ${fraction(2 * delta * delta, 3)}.`]);
    }
    const base = integer(rng, 1, 10), step = integer(rng, 1, 4), values = Array.from({ length: 9 }, (_, i) => base + i * step);
    values[8] = base + 20 * step;
    const q1 = base + 1.5 * step, q3 = base + 6.5 * step;
    return numeric(level, `Série triée : ${values.join(' ; ')}. Exclure la médiane centrale, puis définir Q1 et Q3 comme les médianes des deux groupes restants de 4 valeurs. Calculer Q3 − Q1.`, 5 * step,
      ['Le cinquième nombre est la médiane centrale ; exclue-le.', 'Dans chaque groupe de quatre, fais la moyenne des deux valeurs centrales.'],
      [`Q1 = (${values[1]} + ${values[2]})/2 = ${fmt(q1)}.`, `Q3 = (${values[6]} + ${values[7]})/2 = ${fmt(q3)}.`, `Écart interquartile = ${fmt(q3)} − ${fmt(q1)} = ${5 * step}.`]);
  },
});

export function generate(chapterId, difficulty, rng = Math.random) {
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) throw new RangeError('La difficulté doit être 1, 2 ou 3.');
  if (typeof rng !== 'function') throw new TypeError('Le générateur aléatoire doit être une fonction.');
  if (!Object.hasOwn(handlers, chapterId)) throw new RangeError('Ce chapitre de mathématiques n’existe pas.');
  const handler = handlers[chapterId];
  return handler(difficulty, rng);
}

export const chapterIds = Object.freeze(Object.keys(handlers));
