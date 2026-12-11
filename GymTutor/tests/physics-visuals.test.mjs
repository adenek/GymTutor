import assert from 'node:assert/strict';
import '../static/physics-visuals.js';
const { compute } = globalThis.GymPhysicsVisuals;
let checked = 0;
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
  checked++;
}

near(compute('motion', { v: 4, t: 5 }).x, 20);
near(compute('motion', { v: -3, t: 2 }).x, -6);
near(compute('motion', { v: 0, t: 10 }).x, 0);

near(compute('forces', { F1: 6, F2: 4 }).resultant, 2);
near(compute('forces', { F1: 1, F2: 9 }).resultant, -8);
near(compute('forces', { F1: 7, F2: 7 }).resultant, 0);

assert.equal(compute('lever', { leftForce: 20, leftArm: 2, rightForce: 20, rightArm: 2 }).equilibrium, true);
near(compute('lever', { leftForce: 10, leftArm: 3, rightForce: 20, rightArm: 0.5 }).netMoment, 20);
near(compute('lever', { leftForce: 5, leftArm: 0.5, rightForce: 10, rightArm: 1 }).netMoment, -7.5);

near(compute('pressure', { depth: 2, density: 1000 }).pressure, 20000);
near(compute('pressure', { depth: 0, density: 1000 }).pressure, 0);
near(compute('pressure', { depth: 5, density: 800 }).pressure, 40000);

near(compute('energy', { h: 0 }).Ep, 0);
near(compute('energy', { h: 0 }).speed, Math.sqrt(200));
near(compute('energy', { h: 10 }).Ec, 0);
near(compute('energy', { h: 2.5 }).Ec, 75);
near(compute('energy', { h: 2.5 }).total, 100);

near(compute('thermal', { energy: 0 }).temperature, -20);
assert.equal(compute('thermal', { energy: 0 }).phase, 'glace');
near(compute('thermal', { energy: 40 }).temperature, 0);
near(compute('thermal', { energy: 207 }).liquidFraction, 0.5);
near(compute('thermal', { energy: 207 }).temperature, 0);
assert.equal(compute('thermal', { energy: 374 }).phase, 'eau liquide');
near(compute('thermal', { energy: 415.8 }).temperature, 10);

near(compute('circuit', { U: 12, R: 6 }).I, 2);
near(compute('circuit', { U: 0, R: 5 }).power, 0);
near(compute('circuit', { U: 24, R: 8 }).power, 72);

near(compute('wave', { amplitude: 1, wavelength: 4 }).frequency, 2);
near(compute('wave', { amplitude: 2, wavelength: 2 }).frequency, 4);
near(compute('wave', { amplitude: 0.5, wavelength: 5 }).frequency, 1.6);
near(compute('wave', { amplitude: 0.5, wavelength: 5 }).amplitude, 0.5);

near(compute('gas', { volume: 4 }).pressure, 30);
near(compute('gas', { volume: 1 }).pressure, 120);
near(compute('gas', { volume: 10 }).pressure, 12);

near(compute('optics', { objectDistance: 200 }).imageDistance, 200);
near(compute('optics', { objectDistance: 150 }).imageDistance, 300);
near(compute('optics', { objectDistance: 150 }).imageHeight, -80);
near(compute('optics', { objectDistance: 400 }).imageDistance, 400 / 3);
near(compute('optics', { objectDistance: 400 }).magnification, -1 / 3);

near(compute('atom', { upperN: 3, lowerN: 2 }).photonEnergy, 17 / 9);
near(compute('atom', { upperN: 3, lowerN: 2 }).wavelength, 1240 / (17 / 9));
near(compute('atom', { upperN: 2, lowerN: 1 }).photonEnergy, 10.2);
near(compute('atom', { upperN: 4, lowerN: 2 }).photonEnergy, 2.55);

near(compute('induction', { Bstart: 0.1, Bend: 0.5, deltaTime: 0.2, turns: 50 }).emf, -2);
near(compute('induction', { Bstart: 0.5, Bend: 0.1, deltaTime: 0.2, turns: 50 }).emf, 2);
near(compute('induction', { Bstart: 0.2, Bend: 0.2, deltaTime: 1, turns: 20 }).emf, 0);

for (const [variant, params] of [ ['circuit', { R: 0 }], ['wave', { wavelength: 0 }],
  ['gas', { volume: 0 }], ['optics', { objectDistance: 100 }],
  ['atom', { upperN: 2, lowerN: 3 }], ['induction', { deltaTime: 0 }] ]) {
  assert.throws(() => compute(variant, params), RangeError);
}
console.log(`12 modèles de physique : ${checked} calculs vérifiés, phases et domaines valides.`);
