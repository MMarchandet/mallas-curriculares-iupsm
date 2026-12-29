'use strict';
// Pruebas de la lógica pura de js/plan.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../js/rules.js');
const Plan = require('../js/plan.js');

const m = (c, uc, p = [], co = [], extra = {}) => Object.assign({ c, n: 'Materia ' + c, uc, ht: 2, hp: 1, hl: 0, p, co }, extra);
// A -> B -> C ; D sin prelación; E con correquisito D; F exige B y tiene correquisito C.
const carrera = {
  total: 0,
  sem: [
    [m('A', 3), m('D', 2)],
    [m('B', 3, ['A']), m('E', 2, [], ['D'])],
    [m('C', 3, ['B']), m('F', 1, ['B'], ['C'])],
  ],
};
const idx = Rules.buildIndex(carrera);

test('ruta crítica: cadena más larga con todo pendiente', () => {
  const r = Plan.criticalPath(idx, new Set());
  assert.equal(r.semestres, 3);
  assert.deepEqual(r.cadena, ['A', 'B', 'C']);
});

test('ruta crítica: el correquisito comparte semestre', () => {
  const r = Plan.criticalPath(idx, new Set(['A', 'B']));
  assert.equal(r.semestres, 1); // C y F (co de C) caben juntas
  assert.equal(r.nivel.F, r.nivel.C);
});

test('ruta crítica: ignora aprobadas y termina en 0 sin pendientes', () => {
  const r = Plan.criticalPath(idx, new Set(['A', 'B', 'C', 'D', 'E', 'F']));
  assert.equal(r.semestres, 0);
  assert.deepEqual(r.cadena, []);
  assert.equal(Plan.criticalPath(idx, new Set(['A'])).semestres, 2);
});

test('ruta crítica: correquisito mutuo no cuelga ni suma semestres', () => {
  const c2 = { sem: [[m('X', 1, [], ['Y']), m('Y', 1, [], ['X'])]] };
  const r = Plan.criticalPath(Rules.buildIndex(c2), new Set());
  assert.equal(r.semestres, 1);
  assert.equal(r.cadena.length, 2);
});

test('available: solo materias con prelaciones aprobadas', () => {
  assert.deepEqual(Plan.available(idx, new Set()).sort(), ['A', 'D', 'E']);
  assert.deepEqual(Plan.available(idx, new Set(['A'])).sort(), ['B', 'D', 'E']);
});

test('available: respeta las UC exigidas', () => {
  const c = { sem: [[m('A', 3)], [m('Z', 1, [], [], { px: '5 UC' })]] };
  const i = Rules.buildIndex(c);
  assert.deepEqual(Plan.available(i, new Set()), ['A']);
  assert.deepEqual(Plan.available(i, new Set(['A'])), []);
});

test('simulate: totales de UC y horas, sin modificar lo aprobado', () => {
  const passed = new Set(['A']);
  const r = Plan.simulate(idx, passed, ['B', 'D']);
  assert.equal(r.ok, true);
  assert.deepEqual([r.n, r.uc, r.ht, r.hp, r.hl, r.th], [2, 5, 4, 2, 0, 6]);
  assert.deepEqual([...passed], ['A']);
});

test('simulate: una prelación solo elegida (no aprobada) es un problema', () => {
  const r = Plan.simulate(idx, new Set(), ['A', 'B']);
  assert.equal(r.ok, false);
  assert.deepEqual(r.problemas.map(p => p.code), ['B']);
  assert.deepEqual(r.problemas[0].faltan, ['Materia A']);
});

test('simulate: correquisito vale si está elegido o aprobado', () => {
  assert.equal(Plan.simulate(idx, new Set(), ['E']).ok, false);
  assert.equal(Plan.simulate(idx, new Set(), ['E', 'D']).ok, true);
  assert.equal(Plan.simulate(idx, new Set(['D']), ['E']).ok, true);
  assert.equal(Plan.simulate(idx, new Set(['A', 'B']), ['F', 'C']).ok, true);
  assert.equal(Plan.simulate(idx, new Set(['A', 'B']), ['F']).ok, false);
});

test('simulate: un correquisito elegido pero inválido no cubre', () => {
  // F pide C como correquisito; C exige B (sin aprobar): ambas quedan marcadas.
  const r = Plan.simulate(idx, new Set(['A']), ['C', 'F']);
  assert.equal(r.ok, false);
  assert.deepEqual(r.problemas.map(p => p.code).sort(), ['C', 'F']);
});

test('simulate: ignora códigos aprobados o inexistentes', () => {
  const r = Plan.simulate(idx, new Set(['A']), ['A', 'ZZZ']);
  assert.equal(r.n, 0);
  assert.equal(r.ok, true);
});

test('simulate: UC exigidas', () => {
  const c = { sem: [[m('A', 3)], [m('Z', 1, [], [], { px: '5 UC' })]] };
  const r = Plan.simulate(Rules.buildIndex(c), new Set(['A']), ['Z']);
  assert.equal(r.ok, false);
  assert.match(r.problemas[0].faltan[0], /5 UC/);
});

test('tope de UC: el máximo por semestre es 21', () => {
  assert.equal(Plan.MAX_UC, 21);
});

test('ruta crítica: el mínimo respeta el tope de 21 UC por semestre', () => {
  // Sin prelaciones la cadena es de 1 semestre, pero 45 UC no caben en menos de 3.
  const c = { sem: [[m('A', 15), m('B', 15), m('C', 15)]] };
  const r = Plan.criticalPath(Rules.buildIndex(c), new Set());
  assert.equal(r.porCadena, 1);
  assert.equal(r.ucPendientes, 45);
  assert.equal(r.porUC, 3);
  assert.equal(r.semestres, 3);
  // Solo cuentan las UC pendientes: con A aprobada quedan 30 UC, 2 semestres.
  assert.equal(Plan.criticalPath(Rules.buildIndex(c), new Set(['A'])).semestres, 2);
  // Justo 21 UC caben en un semestre.
  const justo = { sem: [[m('A', 11), m('B', 10)]] };
  assert.equal(Plan.criticalPath(Rules.buildIndex(justo), new Set()).semestres, 1);
});

test('ruta crítica: si la cadena es más larga que el reparto por UC, manda la cadena', () => {
  const r = Plan.criticalPath(idx, new Set());
  assert.equal(r.porUC, 1);
  assert.equal(r.porCadena, 3);
  assert.equal(r.semestres, 3);
});

test('simulate: avisa cuando se pasa de 21 UC', () => {
  const c = { sem: [[m('A', 11), m('B', 10), m('C', 1)]] };
  const i = Rules.buildIndex(c);
  const justo = Plan.simulate(i, new Set(), ['A', 'B']);
  assert.equal(justo.uc, 21);
  assert.equal(justo.excede, false);
  assert.equal(justo.ok, true);
  const pasado = Plan.simulate(i, new Set(), ['A', 'B', 'C']);
  assert.equal(pasado.uc, 22);
  assert.equal(pasado.excede, true);
  assert.equal(pasado.ok, false);
  assert.deepEqual(pasado.problemas, []);
});

test('datos reales: desde cero el mínimo cubre las UC de la carrera a 21 por semestre', () => {
  const { CAREERS } = require('../test-helpers/careers.js');
  const esperado = { sis: 9, arq: 9, civ: 10, ele: 9, eln: 9, ind: 9, mnt: 9, dsi: 9 };
  for (const [k, C] of Object.entries(CAREERS)) {
    const r = Plan.criticalPath(Rules.buildIndex(C), new Set());
    const total = C.sem.flat().reduce((t, cu) => t + cu.uc, 0);
    assert.ok(r.semestres * Plan.MAX_UC >= total, k);
    assert.equal(r.semestres, esperado[k], k);
  }
});

test('datos reales: ningún semestre oficial pasa de 21 UC', () => {
  const { CAREERS } = require('../test-helpers/careers.js');
  for (const [k, C] of Object.entries(CAREERS)) {
    C.sem.forEach((s, i) => {
      const uc = s.reduce((t, cu) => t + cu.uc, 0);
      assert.ok(uc <= Plan.MAX_UC, k + ' semestre ' + (i + 1) + ': ' + uc + ' UC');
    });
  }
});

test('datos reales: la ruta crítica es coherente en cada carrera', () => {
  const { CAREERS } = require('../test-helpers/careers.js');
  for (const [k, C] of Object.entries(CAREERS)) {
    const i = Rules.buildIndex(C);
    const r = Plan.criticalPath(i, new Set());
    assert.ok(r.semestres >= 1 && r.semestres <= C.sem.length, k + ': semestres dentro del plan');
    assert.ok(r.cadena.length >= 1, k);
    for (let n = 1; n < r.cadena.length; n++) {
      const cu = i.byCode[r.cadena[n]];
      assert.ok(cu.p.includes(r.cadena[n - 1]) || (cu.co || []).includes(r.cadena[n - 1]), k + ': eslabón ' + r.cadena[n]);
    }
  }
});
