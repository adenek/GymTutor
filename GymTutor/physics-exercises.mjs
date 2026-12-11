/** Parameterised, locally corrected physics exercises. No network or model calls. */
const format = value => Number(value.toPrecision(12)).toString().replace('.', ',');
const square = value => value * value;

function roundDecimal(value, decimals) {
  const scale = 10 ** decimals;
  const magnitude = Math.abs(value) * scale;
  // Repair only the few ULPs lost in arithmetic around an exact decimal tie.
  // The correction follows the value's scale, including for tiny quantities.
  const ulpCorrection = 4 * Number.EPSILON * magnitude;
  return Math.sign(value) * Math.round(magnitude + ulpCorrection) / scale;
}

function randomTools(rng) {
  if (typeof rng !== 'function') throw new TypeError('rng doit être une fonction.');
  const integer = (min, max) => {
    const value = rng();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError('rng doit retourner une valeur dans [0, 1).');
    }
    return min + Math.floor(value * (max - min + 1));
  };
  return { integer, pick: values => values[integer(0, values.length - 1)] };
}

function numeric(question, answer, unit, hints, solution, difficulty, decimals = null) {
  const value = decimals === null ? answer : roundDecimal(answer, decimals);
  if (!Number.isFinite(value)) throw new Error('Résultat physique non fini.');
  const rounding = decimals === null ? '' : ` Arrondis à ${decimals} chiffre${decimals > 1 ? 's' : ''} après la virgule.`;
  return {
    kind: 'numeric', question: question + rounding, answer: Object.is(value, -0) ? 0 : value,
    unit, tolerance: Math.max(Math.abs(value) * 1e-10, 1e-12),
    hints, solution, difficulty,
  };
}

const factories = {
  'p-mesures'(level, { integer: r, pick }) {
    if (level === 1) {
      const cm = 10 * r(10, 99);
      return numeric(`Une règle indique ${cm} cm. Exprime cette longueur en m.`, cm / 100, 'm',
        ['1 m contient 100 cm.', 'Divise le nombre de centimètres par 100.'],
        [`Longueur = ${cm}/100 = ${format(cm / 100)} m.`], level);
    }
    if (level === 2) {
      const volume = 10 * r(2, 20), density = r(1, 9), mass = volume * density;
      return numeric(`Un solide homogène a une masse m = ${mass} g et un volume V = ${volume} cm³. Calcule sa masse volumique en g/cm³.`, density, 'g/cm³',
        ['La masse volumique compare masse et volume.', 'Utilise ρ = m/V ; les unités sont déjà compatibles.'],
        [`ρ = ${mass}/${volume} = ${density} g/cm³.`], level);
    }
    const density = 100 * r(10, 90), volumeL = r(1, 9) / 10, massG = density * volumeL;
    return numeric(`Un solide homogène de masse m = ${format(massG)} g occupe V = ${format(volumeL)} L. Calcule sa masse volumique en kg/m³.`, density, 'kg/m³',
      ['Convertis la masse en kg et le volume en m³.', '1 L = 0,001 m³, puis ρ = m/V.'],
      [`m = ${format(massG / 1000)} kg ; V = ${format(volumeL / 1000)} m³.`, `ρ = m/V = ${density} kg/m³.`], level);
  },

  'p-mouvement'(level, { integer: r }) {
    if (level === 1) {
      const speed = r(2, 12), time = 5 * r(2, 12), distance = speed * time;
      return numeric(`Un mobile parcourt s = ${distance} m en Δt = ${time} s. Quelle est sa vitesse moyenne en m/s ?`, speed, 'm/s',
        ['Relie la distance parcourue à la durée totale.', 'v moyenne = s/Δt.'], [`v moyenne = ${distance}/${time} = ${speed} m/s.`], level);
    }
    if (level === 2) {
      const speed = r(5, 25), kmh = speed * 3.6, time = r(10, 60);
      return numeric(`Un tram roule à vitesse constante v = ${format(kmh)} km/h pendant Δt = ${time} s. Quelle distance parcourt-il en m ?`, speed * time, 'm',
        ['Convertis d’abord les km/h en m/s.', 'Divise v par 3,6, puis utilise s = vΔt.'],
        [`v = ${format(kmh)}/3,6 = ${speed} m/s.`, `s = ${speed} × ${time} = ${speed * time} m.`], level);
    }
    const t1 = 10 * r(2, 9), t2 = 10 * r(2, 9), pause = 10 * r(1, 6);
    const d1 = t1 * r(2, 7), d2 = t2 * r(2, 7), answer = (d1 + d2) / (t1 + t2 + pause);
    return numeric(`Un coureur parcourt ${d1} m en ${t1} s, s’arrête ${pause} s, puis parcourt ${d2} m en ${t2} s. Quelle est sa vitesse moyenne sur toute la sortie, en m/s ?`, answer, 'm/s',
      ['Additionne les deux distances et toutes les durées.', 'La pause compte dans la durée totale.'],
      [`Distance totale : ${d1 + d2} m ; durée totale : ${t1 + pause + t2} s.`, `v moyenne = ${d1 + d2}/${t1 + pause + t2} ≈ ${format(roundDecimal(answer, 2))} m/s.`], level, 2);
  },

  'p-forces'(level, { integer: r }) {
    if (level === 1) {
      const mass = r(2, 20);
      return numeric(`Un objet a une masse m = ${mass} kg. Avec g = 10 N/kg, calcule son poids en N.`, mass * 10, 'N',
        ['Le poids est une force.', 'P = mg.'], [`P = ${mass} × 10 = ${mass * 10} N.`], level);
    }
    if (level === 2) {
      const left = r(5, 30), right = left + r(5, 40);
      return numeric(`Une caisse reçoit deux forces horizontales : ${right} N vers la droite et ${left} N vers la gauche. Quelle est l’intensité de la résultante, en N ?`, right - left, 'N',
        ['Les forces agissent sur le même objet et sont opposées.', 'Soustrais la plus petite intensité de la plus grande.'],
        [`Résultante = ${right} − ${left} = ${right - left} N, vers la droite.`], level);
    }
    const mass = r(2, 12), leftArm = 10 * r(1, 5), rightArm = 10 * r(2, 8);
    const answer = mass * 10 * leftArm / rightArm;
    return numeric(`Un levier horizontal de masse négligeable pivote autour d’un axe. Une masse m = ${mass} kg est suspendue à ${leftArm} cm à gauche du pivot. Une force verticale vers le bas agit à ${rightArm} cm à droite. Avec g = 10 N/kg, quelle force en N équilibre le levier ?`, answer, 'N',
      ['Calcule d’abord le poids de la masse suspendue.', 'Égalise les moments : mg × bras gauche = F × bras droit.'],
      [`Poids = ${mass} × 10 = ${mass * 10} N.`, `F = ${mass * 10} × ${leftArm}/${rightArm} ≈ ${format(roundDecimal(answer, 2))} N.`], level, 2);
  },

  'p-fluides'(level, { integer: r }) {
    if (level === 1) {
      const area = r(1, 5) / 10, pressure = 100 * r(1, 9), force = area * pressure;
      return numeric(`Une force normale F = ${format(force)} N est répartie sur S = ${format(area)} m². Calcule la pression moyenne en Pa.`, pressure, 'Pa',
        ['Une petite surface donne une forte pression à force égale.', 'p = F/S.'], [`p = ${format(force)}/${format(area)} = ${pressure} Pa.`], level);
    }
    if (level === 2) {
      const depth = r(1, 12);
      return numeric(`À la profondeur h = ${depth} m dans de l’eau au repos, calcule le supplément de pression en Pa. Données : ρ = 1 000 kg/m³ et g = 10 N/kg.`, 10000 * depth, 'Pa',
        ['La question porte uniquement sur la pression due à l’eau.', 'Δp = ρgh.'], [`Δp = 1 000 × 10 × ${depth} = ${10000 * depth} Pa.`], level);
    }
    const volumeL = r(2, 8), mass = volumeL * r(2, 8) / 10, answer = 10 * (volumeL - mass);
    return numeric(`Un objet de masse m = ${format(mass)} kg et de volume V = ${volumeL} L est totalement immergé dans l’eau. Données : ρ eau = 1 000 kg/m³ et g = 10 N/kg. Calcule la résultante verticale des seules forces poids et poussée, positive vers le haut, en N.`, answer, 'N',
      ['Convertis les litres en m³, puis calcule la poussée.', 'Soustrais le poids mg de la poussée ρgV.'],
      [`V = ${format(volumeL / 1000)} m³ ; poussée = ${volumeL * 10} N.`, `Poids = ${format(mass * 10)} N.`, `Résultante = ${volumeL * 10} − ${format(mass * 10)} = ${format(answer)} N, vers le haut.`], level);
  },

  'p-energie'(level, { integer: r }) {
    if (level === 1) {
      const force = 5 * r(2, 20), distance = r(2, 12);
      return numeric(`Une force constante F = ${force} N déplace une caisse de d = ${distance} m dans sa direction et son sens. Calcule son travail en J.`, force * distance, 'J',
        ['La force est parallèle et de même sens que le déplacement.', 'W = Fd.'], [`W = ${force} × ${distance} = ${force * distance} J.`], level);
    }
    if (level === 2) {
      const time = 5 * r(2, 20), power = 10 * r(2, 30), energy = time * power;
      return numeric(`Un appareil transfère E = ${energy} J en Δt = ${time} s. Calcule sa puissance moyenne en W.`, power, 'W',
        ['La puissance est une énergie par unité de temps.', 'P = E/Δt.'], [`P = ${energy}/${time} = ${power} W.`], level);
    }
    const power = r(2, 12) / 4, minutes = 15 * r(2, 12), price = r(4, 9), answer = power * minutes / 60 * price;
    return numeric(`Un radiateur de puissance constante P = ${format(power)} kW fonctionne pendant ${minutes} min. Le tarif est ${price} Kč/kWh. Quel est le coût en Kč ?`, answer, 'Kč',
      ['Convertis les minutes en heures puis calcule les kWh.', 'Coût = puissance en kW × durée en h × tarif.'],
      [`Durée = ${format(minutes / 60)} h ; énergie = ${format(power * minutes / 60)} kWh.`, `Coût = ${format(power * minutes / 60)} × ${price} = ${format(answer)} Kč.`], level);
  },

  'p-chaleur'(level, { integer: r }) {
    if (level === 1) {
      const start = r(5, 25), rise = r(5, 35);
      return numeric(`La température d’un liquide passe de ${start} °C à ${start + rise} °C. Quelle est sa hausse en K ?`, rise, 'K',
        ['Calcule une différence de températures.', 'Une différence de 1 °C vaut 1 K.'], [`ΔT = ${start + rise} − ${start} = ${rise} K.`], level);
    }
    if (level === 2) {
      const mass = r(1, 6) / 2, rise = 5 * r(1, 6), answer = mass * 4200 * rise;
      return numeric(`On chauffe m = ${format(mass)} kg d’eau de ΔT = ${rise} K, sans pertes ni changement d’état. Donnée : c = 4 200 J/(kg × K). Calcule l’énergie reçue en J.`, answer, 'J',
        ['L’eau reste dans le même état.', 'Q = mcΔT.'], [`Q = ${format(mass)} × 4 200 × ${rise} = ${answer} J.`], level);
    }
    const mass = r(1, 5) / 10, below = 5 * r(2, 6), warm = mass * 2100 * below, melt = mass * 334000;
    return numeric(`On chauffe m = ${format(mass)} kg de glace de −${below} °C à 0 °C, puis on la fait fondre entièrement à 0 °C, sans pertes. Données : c glace = 2 100 J/(kg × K), L fusion = 334 000 J/kg. Quelle énergie totale faut-il en J ?`, warm + melt, 'J',
      ['Sépare le chauffage de la glace et sa fusion.', 'Additionne mcΔT et mL ; la température reste constante pendant la fusion.'],
      [`Chauffage : Q₁ = ${format(mass)} × 2 100 × ${below} = ${format(warm)} J.`, `Fusion : Q₂ = ${format(mass)} × 334 000 = ${format(melt)} J.`, `Q total = ${format(warm + melt)} J.`], level);
  },

  'p-circuits'(level, { integer: r }) {
    if (level === 1) {
      const resistance = 5 * r(2, 12), current = r(1, 8) / 10, voltage = resistance * current;
      return numeric(`Une résistance ohmique R = ${resistance} Ω est soumise à U = ${format(voltage)} V. À température constante, calcule le courant en A.`, current, 'A',
        ['Applique la loi d’Ohm.', 'I = U/R.'], [`I = ${format(voltage)}/${resistance} = ${format(current)} A.`], level);
    }
    if (level === 2) {
      const r1 = 5 * r(1, 10), r2 = 5 * r(1, 10), current = r(1, 6) / 10, voltage = (r1 + r2) * current;
      return numeric(`Deux résistances ohmiques R₁ = ${r1} Ω et R₂ = ${r2} Ω sont en série sous une tension constante U = ${format(voltage)} V. Calcule le courant en A.`, current, 'A',
        ['Additionne les résistances en série.', 'Applique ensuite I = U/R équivalente.'],
        [`R équivalente = ${r1 + r2} Ω.`, `I = ${format(voltage)}/${r1 + r2} = ${format(current)} A.`], level);
    }
    const voltage = 6 * r(1, 4), r1 = 6 * r(1, 5), r2 = 6 * r(1, 5), time = 10 * r(2, 12);
    const power = square(voltage) / r1 + square(voltage) / r2, energy = power * time;
    return numeric(`Deux résistances ohmiques R₁ = ${r1} Ω et R₂ = ${r2} Ω sont en parallèle sous U = ${voltage} V constants pendant Δt = ${time} s. Quelle énergie électrique totale reçoivent-elles en J ?`, energy, 'J',
      ['Chaque branche reçoit la même tension U.', 'Additionne les puissances U²/R, puis utilise E = P totale × Δt.'],
      [`P totale = ${voltage}²/${r1} + ${voltage}²/${r2} = ${format(power)} W.`, `E = ${format(power)} × ${time} = ${format(energy)} J.`], level);
  },

  'p-son-lumiere'(level, { integer: r }) {
    if (level === 1) {
      const angle = 5 * r(1, 16);
      return numeric(`Un rayon arrive sur un miroir avec un angle d’incidence de ${angle}°, mesuré par rapport à la normale. Quel est l’angle réfléchi, mesuré à la normale, en degrés ?`, angle, '°',
        ['Les deux angles ont la même référence : la normale.', 'La réflexion conserve cet angle.'], [`Angle réfléchi = angle incident = ${angle}°.`], level);
    }
    if (level === 2) {
      const time = r(2, 12) / 10, answer = 340 * time / 2;
      return numeric(`Un écho revient après Δt = ${format(time)} s. Avec v son = 340 m/s et un mur immobile, quelle est la distance au mur en m ?`, answer, 'm',
        ['Le son fait un aller et un retour.', 'd = vΔt/2.'], [`d = 340 × ${format(time)}/2 = ${format(answer)} m.`], level);
    }
    const first = r(2, 8) / 10, delay = r(1, 6) / 10, answer = 340 * (first + delay) / 2;
    return numeric(`Après une émission sonore, un premier écho arrive après ${format(first)} s. Un second écho arrive ${format(delay)} s après le premier. Les deux murs sont immobiles et v son = 340 m/s. À quelle distance est le second mur, en m ?`, answer, 'm',
      ['Calcule le temps entre l’émission et le second écho.', 'Ce temps total est un aller-retour vers le second mur.'],
      [`Temps du second écho : ${format(first)} + ${format(delay)} = ${format(first + delay)} s.`, `Distance = 340 × ${format(first + delay)}/2 = ${format(answer)} m.`], level);
  },

  'p-terre-univers'(level, { integer: r }) {
    if (level === 1) {
      const protons = r(2, 30);
      return numeric(`Un atome neutre possède ${protons} protons. Combien possède-t-il d’électrons ?`, protons, 'électrons',
        ['La charge totale d’un atome neutre vaut zéro.', 'Un électron compense la charge d’un proton.'], [`L’atome neutre possède ${protons} électrons.`], level);
    }
    if (level === 2) {
      const seconds = 50 * r(2, 15);
      return numeric(`La lumière parcourt un trajet simple dans le vide en Δt = ${seconds} s. Avec c = 300 000 km/s, calcule la distance en km.`, 300000 * seconds, 'km',
        ['Le trajet est un aller simple.', 'd = cΔt.'], [`d = 300 000 × ${seconds} = ${300000 * seconds} km.`], level);
    }
    const seconds = 100 * r(2, 20), answer = 300000 * seconds / 2 / 1000000;
    return numeric(`Un signal radio fait l’aller-retour Terre–sonde dans le vide en Δt = ${seconds} s. On néglige leurs déplacements pendant la mesure et on prend c = 300 000 km/s. Calcule la distance Terre–sonde en millions de km.`, answer, 'millions de km',
      ['Divise la durée par deux pour obtenir un aller simple.', 'Calcule la distance en km puis divise par un million.'],
      [`Temps d’aller = ${seconds / 2} s ; distance = ${300000 * seconds / 2} km.`, `Distance en millions de km : ${format(answer)}.`], level);
  },

  'p-cinematique'(level, { integer: r }) {
    if (level === 1) {
      const time = r(2, 8), start = r(2, 10), acceleration = r(1, 6), finish = start + acceleration * time;
      return numeric(`Sur un axe, une vitesse passe de v₀ = ${start} m/s à v = ${finish} m/s en Δt = ${time} s. Calcule l’accélération moyenne en m/s².`, acceleration, 'm/s²',
        ['Soustrais la vitesse initiale de la vitesse finale.', 'a moyenne = (v − v₀)/Δt.'], [`a = (${finish} − ${start})/${time} = ${acceleration} m/s².`], level);
    }
    if (level === 2) {
      const acceleration = r(1, 5), time = r(3, 10), answer = 0.5 * acceleration * square(time);
      return numeric(`Un mobile part du repos sur une droite et garde une accélération a = ${acceleration} m/s² pendant Δt = ${time} s. Quelle distance parcourt-il en m ?`, answer, 'm',
        ['La vitesse initiale est nulle.', 's = ½aΔt².'], [`s = ½ × ${acceleration} × ${time}² = ${format(answer)} m.`], level);
    }
    const acceleration = r(2, 5), time = r(3, 10), start = acceleration * time, distance = 0.5 * start * time;
    return numeric(`Une voiture roule à v₀ = ${start} m/s et freine sur une droite avec une accélération constante a = −${acceleration} m/s² jusqu’à l’arrêt. L’axe positif suit la vitesse initiale. Calcule la distance de freinage en m.`, distance, 'm',
      ['Trouve la durée avec 0 = v₀ + aΔt.', 'La vitesse moyenne du freinage uniforme est v₀/2.'],
      [`Durée de freinage : Δt = ${start}/${acceleration} = ${time} s.`, `Distance = (${start}/2) × ${time} = ${format(distance)} m.`], level);
  },

  'p-dynamique'(level, { integer: r }) {
    if (level === 1) {
      const mass = r(2, 12), acceleration = r(1, 8), force = mass * acceleration;
      return numeric(`Dans un référentiel inertiel, une masse constante m = ${mass} kg reçoit une résultante ΣF = ${force} N. Calcule la valeur de son accélération en m/s².`, acceleration, 'm/s²',
        ['La donnée est déjà la résultante des forces.', 'a = ΣF/m.'], [`a = ${force}/${mass} = ${acceleration} m/s².`], level);
    }
    if (level === 2) {
      const mass = r(3, 12), mu = r(1, 4) / 10, acceleration = r(1, 6), force = mass * (mu * 10 + acceleration), friction = mu * mass * 10;
      return numeric(`Une caisse de masse m = ${mass} kg glisse sur un sol horizontal. Une traction horizontale F = ${format(force)} N agit dans le sens du mouvement ; μ = ${format(mu)} et g = 10 N/kg. Le modèle de frottement donne Ff = μmg. Calcule l’accélération dans le sens de la traction en m/s².`, acceleration, 'm/s²',
        ['Calcule le frottement, opposé au mouvement.', 'La résultante vaut F − μmg ; divise-la par m.'],
        [`Ff = ${format(mu)} × ${mass} × 10 = ${format(friction)} N.`, `a = (${format(force)} − ${format(friction)})/${mass} = ${acceleration} m/s².`], level);
    }
    const m1 = r(1, 5), m2 = r(1, 5), v1 = r(2, 8), v2 = -r(0, 4), answer = (m1 * v1 + m2 * v2) / (m1 + m2);
    return numeric(`Deux chariots se heurtent puis restent attachés. L’axe positif va vers la droite : m₁ = ${m1} kg, v₁ = ${v1} m/s, m₂ = ${m2} kg, v₂ = ${v2} m/s. L’impulsion des forces extérieures est négligeable pendant le choc. Calcule leur vitesse commune signée, en m/s.`, answer, 'm/s',
      ['Conserve la quantité de mouvement, avec les signes.', 'v commune = (m₁v₁ + m₂v₂)/(m₁ + m₂).'],
      [`Quantité de mouvement initiale = ${m1 * v1 + m2 * v2} kg × m/s.`, `Masse totale = ${m1 + m2} kg ; v commune ≈ ${format(roundDecimal(answer, 2))} m/s.`], level, 2);
  },

  'p-gravitation'(level, { integer: r, pick }) {
    if (level === 1) {
      const mass = r(2, 20), gravity = pick([1.6, 3.7, 10]);
      return numeric(`Sur un astre où g = ${format(gravity)} N/kg, un objet a une masse m = ${mass} kg. Calcule son poids en N.`, mass * gravity, 'N',
        ['La masse ne change pas avec l’astre.', 'P = mg.'], [`P = ${mass} × ${format(gravity)} = ${format(mass * gravity)} N.`], level);
    }
    if (level === 2) {
      const factor = r(2, 5), finalForce = 10 * r(1, 12), initial = finalForce * square(factor);
      return numeric(`Deux masses ponctuelles s’attirent avec une force F = ${initial} N. Leurs masses restent constantes et la distance qui les sépare est multipliée par ${factor}. Quelle est la nouvelle force en N ?`, finalForce, 'N',
        ['La gravitation varie comme l’inverse du carré de la distance.', `Divise la force initiale par ${factor}².`], [`F nouvelle = ${initial}/${factor}² = ${finalForce} N.`], level);
    }
    const mass = r(2, 8), speed = r(3, 12), radius = r(2, 8), answer = mass * square(speed) / radius;
    return numeric(`Un mobile de masse m = ${mass} kg décrit un cercle de rayon r = ${radius} m à vitesse de valeur constante v = ${speed} m/s. Calcule l’intensité de la résultante centripète en N.`, answer, 'N',
      ['Calcule d’abord l’accélération centripète v²/r.', 'La résultante vaut m fois cette accélération.'],
      [`a centripète = ${speed}²/${radius} = ${format(square(speed) / radius)} m/s².`, `F = ma ≈ ${format(roundDecimal(answer, 2))} N, vers le centre.`], level, 2);
  },

  'p-conservation'(level, { integer: r }) {
    if (level === 1) {
      const mass = r(2, 12), speed = r(2, 10), energy = 0.5 * mass * square(speed);
      return numeric(`Dans le référentiel choisi, un objet de masse m = ${mass} kg a une vitesse de valeur v = ${speed} m/s. Calcule son énergie cinétique en J.`, energy, 'J',
        ['L’énergie cinétique dépend du carré de la vitesse.', 'Ec = ½mv².'], [`Ec = ½ × ${mass} × ${speed}² = ${format(energy)} J.`], level);
    }
    if (level === 2) {
      const force = 10 * r(1, 8), distance = r(2, 10), initial = 10 * r(2, 15), work = force * distance * 0.5;
      return numeric(`Un mobile possède initialement Ec = ${initial} J. Sur un déplacement rectiligne d = ${distance} m, la seule force qui fournit un travail est constante, d’intensité F = ${force} N et fait un angle de 60° avec le déplacement. Prends cos 60° = 0,5. Quelle est l’énergie cinétique finale en J ?`, initial + work, 'J',
        ['Calcule le travail W = Fd cos 60°.', 'Le travail total s’ajoute à l’énergie cinétique initiale.'],
        [`W = ${force} × ${distance} × 0,5 = ${work} J.`, `Ec finale = ${initial} + ${work} = ${initial + work} J.`], level);
    }
    const mass = r(2, 8), height = 5 * r(2, 6), finalSpeed = 2 * r(2, 5), initial = mass * 10 * height;
    const loss = initial - 0.5 * mass * square(finalSpeed);
    return numeric(`Un objet de masse m = ${mass} kg part du repos à h = ${height} m au-dessus de l’arrivée. Pendant la descente, les frottements dissipent ${format(loss)} J d’énergie mécanique. Prends g = 10 N/kg et aucune autre perte ni apport d’énergie. Quelle vitesse atteint-il à l’arrivée, en m/s ?`, finalSpeed, 'm/s',
      ['Calcule mgh, puis retranche l’énergie dissipée.', 'À l’arrivée, l’énergie restante est ½mv².'],
      [`Énergie disponible au départ : ${initial} J.`, `Ec finale = ${initial} − ${format(loss)} = ${format(initial - loss)} J.`, `v = √(2Ec/m) = ${finalSpeed} m/s.`], level);
  },

  'p-ondes'(level, { integer: r, pick }) {
    if (level === 1) {
      const period = pick([0.05, 0.1, 0.2, 0.25, 0.5, 2]);
      return numeric(`Un oscillateur périodique a une période T = ${format(period)} s. Calcule sa fréquence en Hz.`, 1 / period, 'Hz',
        ['La fréquence compte les cycles par seconde.', 'f = 1/T.'], [`f = 1/${format(period)} = ${format(1 / period)} Hz.`], level);
    }
    if (level === 2) {
      const wavelength = r(1, 12) / 2, frequency = 10 * r(1, 12), speed = wavelength * frequency;
      return numeric(`Une onde périodique a une fréquence f = ${frequency} Hz et se propage à v = ${format(speed)} m/s dans le milieu étudié. Calcule sa longueur d’onde en m.`, wavelength, 'm',
        ['Relie vitesse de propagation, fréquence et longueur d’onde.', 'λ = v/f.'], [`λ = ${format(speed)}/${frequency} = ${format(wavelength)} m.`], level);
    }
    const length = r(2, 8) / 4, frequency = 25 * r(2, 12), speed = 2 * length * frequency;
    return numeric(`Une corde de longueur L = ${format(length)} m est fixée aux deux extrémités. Les ondes s’y propagent à v = ${format(speed)} m/s. Dans le modèle idéal, quelle est la fréquence fondamentale en Hz ?`, frequency, 'Hz',
      ['Au mode fondamental, une demi-longueur d’onde occupe la corde.', 'λ = 2L puis f = v/λ.'],
      [`λ fondamentale = 2 × ${format(length)} = ${format(2 * length)} m.`, `f fondamentale = ${format(speed)}/${format(2 * length)} = ${frequency} Hz.`], level);
  },

  'p-thermodynamique'(level, { integer: r }) {
    if (level === 1) {
      const temperature = 5 * r(-4, 16);
      return numeric(`Un gaz est à θ = ${temperature} °C. Convertis cette température en K en utilisant T = θ + 273,15.`, temperature + 273.15, 'K',
        ['Les lois de gaz utilisent la température absolue.', 'Ajoute 273,15 à la température Celsius.'], [`T = ${temperature} + 273,15 = ${format(temperature + 273.15)} K.`], level);
    }
    if (level === 2) {
      const pressure = 50 * r(2, 6), initialT = 300, finalT = 150 * r(2, 5), answer = pressure * finalT / initialT;
      return numeric(`Une quantité fixe de gaz parfait passe de p₁ = ${pressure} kPa et T₁ = ${initialT} K à T₂ = ${finalT} K, à volume constant. Calcule la pression finale en kPa.`, answer, 'kPa',
        ['À volume et quantité fixes, p/T reste constant.', 'p₂ = p₁ × T₂/T₁.'], [`p₂ = ${pressure} × ${finalT}/${initialT} = ${format(answer)} kPa.`], level);
    }
    const pressure = 50000 * r(2, 6), initialV = r(2, 8), change = r(1, 5), work = pressure * change / 1000, increase = 100 * r(1, 15), heat = work + increase;
    return numeric(`Un gaz reçoit Q = ${heat} J et se détend à pression constante p = ${pressure} Pa, de V₁ = ${initialV} L à V₂ = ${initialV + change} L. Le travail fourni vaut p(V₂ − V₁). Calcule ΔU en J, avec Q positif s’il est reçu et ΔU = Q − travail fourni.`, increase, 'J',
      ['Convertis la variation de volume en m³.', 'Calcule le travail pΔV puis soustrais-le à Q.'],
      [`ΔV = ${change} L = ${format(change / 1000)} m³.`, `Travail fourni = ${pressure} × ${format(change / 1000)} = ${work} J.`, `ΔU = ${heat} − ${work} = ${increase} J.`], level);
  },

  'p-materiaux'(level, { integer: r, pick }) {
    if (level === 1) {
      const stiffness = 50 * r(1, 8), extension = r(1, 8) / 100;
      return numeric(`Un ressort idéal a une raideur k = ${stiffness} N/m et un allongement x = ${format(extension)} m, dans son domaine élastique. Calcule l’intensité de la force de rappel en N.`, stiffness * extension, 'N',
        ['La force de rappel est proportionnelle à l’allongement.', 'Son intensité vaut F = kx.'], [`F = ${stiffness} × ${format(extension)} = ${format(stiffness * extension)} N.`], level);
    }
    if (level === 2) {
      const force = 100 * r(1, 12), area = r(1, 10), answer = force / area;
      return numeric(`Une tige subit une force normale F = ${force} N répartie sur une section S = ${area} mm². Calcule la contrainte normale en MPa. Données : 1 mm² = 0,000001 m² et 1 MPa = 1 000 000 Pa.`, answer, 'MPa',
        ['Convertis la section avant d’utiliser σ = F/S.', 'Une division par une aire en mm² donne une valeur égale en MPa à celle en N/mm².'],
        [`σ = ${force}/(${area} × 0,000001) Pa.`, `En MPa : σ = ${force}/${area} ≈ ${format(roundDecimal(answer, 2))} MPa.`], level, 2);
    }
    const length = r(1, 5), coefficient = pick([10, 12, 20, 24]), rise = 10 * r(1, 8);
    const extensionMm = coefficient * 1e-6 * length * rise * 1000, finalMm = length * 1000 + extensionMm;
    return numeric(`Une barre de longueur initiale L₀ = ${length} m est chauffée de ΔT = ${rise} K. Son coefficient de dilatation est α = ${coefficient} × 10⁻⁶ K⁻¹, supposé constant. Calcule sa longueur finale en mm.`, finalMm, 'mm',
      ['Calcule d’abord ΔL = αL₀ΔT puis convertis en mm.', 'La longueur finale est la longueur initiale plus cet allongement.'],
      [`Allongement = ${format(extensionMm)} mm.`, `Longueur finale = ${length * 1000} + ${format(extensionMm)} = ${format(finalMm)} mm.`], level, 3);
  },

  'p-electrostatique'(level, { integer: r }) {
    if (level === 1) {
      const microC = r(1, 9), field = 1000 * r(1, 9), answer = microC * 1e-6 * field;
      return numeric(`Une charge positive q = ${microC} μC est placée dans un champ uniforme E = ${field} N/C. Avec 1 μC = 0,000001 C, calcule l’intensité de la force en N.`, answer, 'N',
        ['Convertis les microcoulombs en coulombs.', 'F = qE.'], [`F = ${microC} × 0,000001 × ${field} = ${format(answer)} N, dans le sens du champ.`], level);
    }
    if (level === 2) {
      const voltage = 50 * r(1, 8), cm = r(1, 10), answer = voltage / (cm / 100);
      return numeric(`Deux plaques idéales sont séparées de d = ${cm} cm et soumises à une tension de valeur U = ${voltage} V. Le champ est uniforme. Calcule son intensité en V/m.`, answer, 'V/m',
        ['Convertis la distance en mètres.', 'E = U/d.'], [`d = ${format(cm / 100)} m.`, `E = ${voltage}/${format(cm / 100)} ≈ ${format(roundDecimal(answer, 2))} V/m.`], level, 2);
    }
    const microF = 50 * r(1, 8), initialU = 2 * r(2, 8), factor = r(2, 3), finalU = initialU * factor;
    const changeMilliJ = 0.5 * microF * 1e-6 * (square(finalU) - square(initialU)) * 1000;
    return numeric(`Un condensateur de capacité constante C = ${microF} μF est initialement chargé sous U₁ = ${initialU} V. Sa tension est ensuite multipliée par ${factor}. Calcule l’augmentation d’énergie stockée en mJ. Données : 1 μF = 0,000001 F ; 1 J = 1 000 mJ.`, changeMilliJ, 'mJ',
      ['Trouve la tension finale puis les deux énergies ½CU².', 'Soustrais l’énergie initiale de l’énergie finale et convertis en mJ.'],
      [`U₂ = ${finalU} V ; C = ${format(microF * 1e-6)} F.`, `ΔE = ½C(U₂² − U₁²) = ${format(changeMilliJ / 1000)} J.`, `L’augmentation vaut ${format(changeMilliJ)} mJ.`], level);
  },

  'p-courant'(level, { integer: r }) {
    if (level === 1) {
      const time = r(2, 20), current = r(1, 8), charge = time * current;
      return numeric(`Une charge ΔQ = ${charge} C traverse une section de fil en Δt = ${time} s. Calcule le courant moyen en A.`, current, 'A',
        ['Le courant compare charge et durée.', 'I moyenne = ΔQ/Δt.'], [`I = ${charge}/${time} = ${current} A.`], level);
    }
    if (level === 2) {
      const r1 = r(2, 12), r2 = r(2, 12), answer = r1 * r2 / (r1 + r2);
      return numeric(`Deux résistances ohmiques R₁ = ${r1} Ω et R₂ = ${r2} Ω sont en parallèle. Calcule leur résistance équivalente en Ω.`, answer, 'Ω',
        ['Les inverses des résistances en parallèle s’ajoutent.', 'R équivalente = R₁R₂/(R₁ + R₂).'], [`R équivalente = ${r1} × ${r2}/(${r1} + ${r2}) ≈ ${format(roundDecimal(answer, 2))} Ω.`], level, 2);
    }
    const resistance = r(2, 12), internal = r(1, 4), current = r(1, 4), emf = current * (resistance + internal), power = square(current) * resistance;
    return numeric(`Un générateur réel de force électromotrice ℰ = ${emf} V et de résistance interne r = ${internal} Ω alimente une résistance extérieure R = ${resistance} Ω. En régime continu établi, calcule la puissance reçue par la résistance extérieure, en W.`, power, 'W',
      ['Le courant dépend de R + r.', 'Calcule I = ℰ/(R + r), puis P extérieure = RI².'],
      [`I = ${emf}/(${resistance} + ${internal}) = ${current} A.`, `P extérieure = ${resistance} × ${current}² = ${power} W.`], level);
  },

  'p-induction'(level, { integer: r }) {
    if (level === 1) {
      const field = r(1, 8) / 10, current = r(1, 6), length = r(1, 8) / 10, force = field * current * length;
      return numeric(`Un fil de longueur L = ${format(length)} m porte un courant I = ${current} A perpendiculairement à un champ uniforme B = ${format(field)} T. Calcule la force magnétique en N.`, force, 'N',
        ['Le fil est perpendiculaire au champ.', 'F = BIL.'], [`F = ${format(field)} × ${current} × ${format(length)} = ${format(force)} N.`], level);
    }
    if (level === 2) {
      const field = r(1, 8) / 10, area = r(1, 8) / 100, flux = field * area;
      return numeric(`Une spire plane de surface S = ${format(area)} m² est placée dans un champ uniforme B = ${format(field)} T, perpendiculaire à son plan. Calcule la valeur absolue du flux magnétique en Wb.`, flux, 'Wb',
        ['Le champ est parallèle à la normale à la spire.', 'Le flux vaut Φ = BS.'], [`Φ = ${format(field)} × ${format(area)} = ${format(flux)} Wb.`], level);
    }
    const turns = 50 * r(1, 8), areaCm = 10 * r(2, 10), startB = r(1, 3) / 10, changeB = r(1, 4) / 10, finalB = startB + changeB, time = r(1, 5) / 10;
    const fluxChange = changeB * areaCm * 1e-4, voltage = turns * fluxChange / time;
    return numeric(`Une bobine de N = ${turns} spires identiques, chacune de surface S = ${areaCm} cm², reste perpendiculaire à un champ uniforme qui passe de B₁ = ${format(startB)} T à B₂ = ${format(finalB)} T en Δt = ${format(time)} s. Avec 1 cm² = 0,0001 m², calcule la valeur absolue de la tension induite moyenne en V.`, voltage, 'V',
      ['Calcule la variation de flux par spire : ΔΦ = (B₂ − B₁)S.', 'Convertis la surface en m², puis |U| = N|ΔΦ|/Δt.'],
      [`S = ${format(areaCm * 1e-4)} m² ; ΔΦ = ${format(fluxChange)} Wb par spire.`, `|U| = ${turns} × ${format(fluxChange)}/${format(time)} ≈ ${format(roundDecimal(voltage, 3))} V.`], level, 3);
  },

  'p-alternatif'(level, { integer: r, pick }) {
    if (level === 1) {
      const periodMs = pick([5, 10, 20, 25, 40, 50, 100]);
      return numeric(`Une tension alternative périodique a une période T = ${periodMs} ms. Avec 1 ms = 0,001 s, calcule sa fréquence en Hz.`, 1000 / periodMs, 'Hz',
        ['Convertis la période en secondes.', 'f = 1/T.'], [`T = ${format(periodMs / 1000)} s ; f = ${format(1000 / periodMs)} Hz.`], level);
    }
    if (level === 2) {
      const factor = r(2, 6), primary = 100 * factor, secondary = 100, voltage = 20 * r(3, 12);
      return numeric(`Un transformateur idéal alimenté en alternatif reçoit U₁ = ${voltage} V efficaces. Il a N₁ = ${primary} spires au primaire et N₂ = ${secondary} au secondaire. Calcule la tension efficace secondaire en V.`, voltage / factor, 'V',
        ['Le rapport des tensions est celui des nombres de spires.', 'U₂ = U₁N₂/N₁.'], [`U₂ = ${voltage} × ${secondary}/${primary} ≈ ${format(roundDecimal(voltage / factor, 2))} V.`], level, 2);
    }
    const factor = r(2, 5), primary = factor * 100, secondary = 100, voltage = 20 * r(5, 15), initialI = r(1, 4), finalU = voltage / factor, finalI = initialI * factor;
    return numeric(`Un transformateur idéal reçoit U₁ = ${voltage} V efficaces et I₁ = ${initialI} A efficaces. Il possède N₁ = ${primary} spires et N₂ = ${secondary} spires. La charge est résistive et les pertes sont négligeables. Calcule le courant secondaire efficace en A.`, finalI, 'A',
      ['Calcule U₂ avec le rapport des spires.', 'La puissance se conserve : U₁I₁ = U₂I₂.'],
      [`U₂ = ${voltage} × ${secondary}/${primary} = ${format(finalU)} V.`, `Puissance = ${voltage * initialI} W ; I₂ = ${voltage * initialI}/${format(finalU)} = ${finalI} A.`], level);
  },

  'p-optique'(level, { integer: r, pick }) {
    if (level === 1) {
      const speedMillion = pick([150, 180, 200, 225, 240, 250]), answer = 300 / speedMillion;
      return numeric(`La lumière se propage dans un milieu transparent à v = ${speedMillion} millions de m/s. Prends c = 300 millions de m/s dans le vide. Calcule l’indice n du milieu, sans unité.`, answer, 'sans unité',
        ['L’indice compare les deux vitesses.', 'n = c/v ; les facteurs « million » se simplifient.'], [`n = 300/${speedMillion} ≈ ${format(roundDecimal(answer, 3))}.`], level, 3);
    }
    if (level === 2) {
      const focal = 2 * r(3, 12), distance = focal * r(2, 4), image = 1 / (1 / focal - 1 / distance);
      return numeric(`Une lentille mince convergente a une focale f = ${focal} cm. Un objet réel est situé à d objet = ${distance} cm, au-delà du foyer. Avec des distances positives pour cette configuration, calcule la distance de l’image réelle en cm.`, image, 'cm',
        ['Utilise 1/f = 1/d objet + 1/d image.', 'Isole l’inverse de la distance d’image, puis inverse le résultat.'], [`1/d image = 1/${focal} − 1/${distance}.`, `d image ≈ ${format(roundDecimal(image, 2))} cm, de l’autre côté.`], level, 2);
    }
    const speedMillion = pick([180, 200, 225, 240]), sinI = pick([0.3, 0.5, 0.6, 0.75]), sinR = sinI * speedMillion / 300;
    return numeric(`La lumière passe de l’air d’indice n₁ = 1 à un milieu où sa vitesse est v = ${speedMillion} millions de m/s. Prends c = 300 millions de m/s et sin i = ${format(sinI)}. Les angles sont mesurés à la normale. Calcule sin r, sans unité.`, sinR, 'sans unité',
      ['Déduis d’abord n₂ = c/v.', 'La réfraction donne sin r = n₁ sin i/n₂.'],
      [`n₂ = 300/${speedMillion}.`, `sin r = ${format(sinI)} × ${speedMillion}/300 = ${format(sinR)}.`, 'Le rayon se rapproche de la normale, car son indice augmente.'], level);
  },

  'p-microscopique'(level, { integer: r }) {
    if (level === 1) {
      const frequency = r(2, 12), answer = 0.6626 * frequency;
      return numeric(`Un photon a une fréquence f = ${frequency} × 10¹⁴ Hz. Prends h = 6,626 × 10⁻³⁴ J × s. Donne son énergie en unités de 10⁻¹⁹ J : saisir 2 signifie 2 × 10⁻¹⁹ J.`, answer, '× 10⁻¹⁹ J',
        ['Utilise E = hf.', 'Multiplie les coefficients, puis regroupe les puissances de dix.'],
        [`E = 6,626 × ${frequency} × 10⁻²⁰ J.`, `E = ${format(answer)} × 10⁻¹⁹ J.`], level, 4);
    }
    if (level === 2) {
      const halves = r(2, 5), remaining = 50 * r(2, 20), initial = remaining * (2 ** halves);
      return numeric(`Un échantillon contient initialement N₀ = ${initial} noyaux radioactifs. Combien en reste-t-il en moyenne après ${halves} demi-vies ?`, remaining, 'noyaux',
        ['Chaque demi-vie divise la quantité restante par deux.', `Divise N₀ par 2 à la puissance ${halves}.`], [`N = ${initial}/2^${halves} = ${remaining} noyaux en moyenne.`], level);
    }
    const lower = r(1, 3), upper = lower + r(2, 7), delta = upper - lower, nm = 1987.8 / delta;
    return numeric(`Un atome émet un photon en passant de E haut = ${upper} × 10⁻¹⁹ J à E bas = ${lower} × 10⁻¹⁹ J. Prends h = 6,626 × 10⁻³⁴ J × s et c = 3 × 10⁸ m/s. Calcule la longueur d’onde du photon en nm, avec 1 nm = 10⁻⁹ m.`, nm, 'nm',
      ['L’énergie du photon est E haut − E bas.', 'Combine E = hf et c = λf : λ = hc/E, puis convertis en nm.'],
      [`Énergie du photon = ${delta} × 10⁻¹⁹ J.`, `λ = (6,626 × 10⁻³⁴ × 3 × 10⁸)/(${delta} × 10⁻¹⁹) m.`, `λ ≈ ${format(roundDecimal(nm, 1))} nm.`], level, 1);
  },
};

export const supportedPhysicsChapters = Object.freeze(Object.keys(factories));

export function generate(chapterId, difficulty, rng = Math.random) {
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) {
    throw new RangeError('La difficulté doit être 1, 2 ou 3.');
  }
  if (!Object.hasOwn(factories, chapterId)) throw new RangeError('Chapitre de physique inconnu.');
  return factories[chapterId](difficulty, randomTools(rng));
}
