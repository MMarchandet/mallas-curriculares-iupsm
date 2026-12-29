'use strict';
// Pruebas de la parte pura de js/list-view.js: elección de vista y modelo de filas. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../js/rules.js');
const Reg = require('../js/record.js');
const Vista = require('../js/list-view.js');

const m = (c, uc, p = [], extra = {}) => Object.assign({ c, n: 'Materia ' + c, uc, ht: 2, hp: 1, hl: 0, p }, extra);
// A -> B ; D libre ; X correquisito de Y (X exige A) ; E exige 5 UC ; L electiva ; S de 0 UC.
const carrera = {
  total: 0,
  sem: [
    [m('A', 2), m('D', 2), m('S', 0)],
    [m('B', 3, ['A']), m('X', 1, ['A'])],
    [m('Y', 1, [], { co: ['X'] }), m('E', 2, [], { px: '5 UC' }), m('L', 3, [], { n: 'Electiva I', px: '*' })],
  ],
};
const idx = Rules.buildIndex(carrera);
const fila = (mod, code) => mod.flatMap(s => s.filas).find(f => f.codigo === code);

test('elegir: sin preferencia decide el ancho (lista por debajo de 700 px)', () => {
  assert.equal(Vista.elegir(390, null), 'lista');
  assert.equal(Vista.elegir(699, null), 'lista');
  assert.equal(Vista.elegir(700, null), 'tablero');
  assert.equal(Vista.elegir(1280, null), 'tablero');
});

test('elegir: la preferencia guardada manda sobre el ancho', () => {
  assert.equal(Vista.elegir(390, 'tablero'), 'tablero');
  assert.equal(Vista.elegir(1280, 'lista'), 'lista');
});

test('elegir: una preferencia no válida se ignora', () => {
  for (const p of ['', 'grid', 'LISTA', undefined, 'toString']) {
    assert.equal(Vista.elegir(390, p), 'lista', String(p));
    assert.equal(Vista.elegir(1280, p), 'tablero', String(p));
  }
});

test('modelo: un elemento por semestre con sus filas en el orden de la malla', () => {
  const mod = Vista.modelo(carrera, idx, new Set(), Reg.vacio());
  assert.equal(mod.length, 3);
  assert.deepEqual(mod.map(s => s.indice), [0, 1, 2]);
  assert.deepEqual(mod[0].codigos, ['A', 'D', 'S']);
  assert.deepEqual(mod[2].filas.map(f => f.codigo), ['Y', 'E', 'L']);
  assert.deepEqual(mod.map(s => s.uc), [4, 4, 6]);
});

test('modelo: sin nada aprobado, disponibles y bloqueadas según las reglas', () => {
  const mod = Vista.modelo(carrera, idx, new Set(), Reg.vacio());
  assert.equal(fila(mod, 'A').estado, 'disponible');
  assert.equal(fila(mod, 'B').estado, 'bloqueada');
  assert.deepEqual(fila(mod, 'B').bloqueo, { faltan: ['Materia A'], uc: null });
  // El correquisito X no es aprobable (le falta A), así que Y queda bloqueada
  assert.equal(fila(mod, 'Y').estado, 'bloqueada');
  assert.deepEqual(fila(mod, 'E').bloqueo, { faltan: [], uc: { req: 5, actual: 0 } });
  assert.equal(fila(mod, 'A').bloqueo, null);
});

test('modelo: aprobadas, en curso, nota, electiva y totales del semestre', () => {
  const passed = new Set(['A', 'D', 'L']);
  const extra = Reg.vacio();
  extra.cursando.add('B');
  extra.notas.set('A', 15.5);
  extra.electivas.set('L', 'Robótica');
  const mod = Vista.modelo(carrera, idx, passed, extra);
  assert.equal(fila(mod, 'A').estado, 'aprobada');
  assert.equal(fila(mod, 'A').nota, 15.5);
  assert.equal(fila(mod, 'D').nota, null);
  assert.equal(fila(mod, 'B').estado, 'cursando');
  assert.equal(fila(mod, 'X').estado, 'disponible');
  assert.equal(fila(mod, 'E').estado, 'disponible'); // A, D y L suman 7 UC (exige 5)
  assert.equal(fila(mod, 'L').electiva, 'Robótica');
  assert.equal(fila(mod, 'A').electiva, null);
  assert.deepEqual([mod[0].aprobadas, mod[0].materias, mod[0].ucAprobadas, mod[0].completo], [2, 3, 4, false]);
  assert.deepEqual([mod[1].aprobadas, mod[1].ucAprobadas], [0, 0]);
});

test('modelo: semestre completo', () => {
  const mod = Vista.modelo(carrera, idx, new Set(['A', 'D', 'S']), Reg.vacio());
  assert.equal(mod[0].completo, true);
  assert.equal(mod[1].completo, false);
});

test('partesPrelacion: sin prelaciones es S/P', () => {
  assert.deepEqual(Vista.partesPrelacion(m('A', 2)), { codigos: [], extra: 'S/P', correquisitos: [], nota: '' });
});

test('partesPrelacion: códigos, texto extra, correquisitos y nota', () => {
  assert.deepEqual(Vista.partesPrelacion(m('B', 3, ['A'])), { codigos: ['A'], extra: '', correquisitos: [], nota: '' });
  assert.deepEqual(Vista.partesPrelacion(m('M', 2, ['A'], { px: '97 UC' })).extra, '97 UC');
  assert.deepEqual(Vista.partesPrelacion(m('E', 2, [], { px: '5 UC' })).extra, '5 UC');
  assert.deepEqual(Vista.partesPrelacion(m('Y', 1, [], { co: ['X'] })).correquisitos, ['X']);
  assert.equal(Vista.partesPrelacion(m('N', 2, [], { nt: 'Nota de la materia' })).nota, 'Nota de la materia');
});

test('partesPrelacion: devuelve copias y no toca la materia', () => {
  const cu = m('B', 3, ['A'], { co: ['X'] });
  const pp = Vista.partesPrelacion(cu);
  pp.codigos.push('Z'); pp.correquisitos.push('Z');
  assert.deepEqual(cu.p, ['A']);
  assert.deepEqual(cu.co, ['X']);
});

test('modelo: no modifica el estado que recibe', () => {
  const passed = new Set(['A']);
  const extra = Reg.vacio();
  extra.cursando.add('D');
  Vista.modelo(carrera, idx, passed, extra);
  assert.deepEqual([...passed], ['A']);
  assert.deepEqual([...extra.cursando], ['D']);
});

test('modelo: coincide con Rules.availableNow en todas las carreras reales', () => {
  const { CAREERS } = require('../test-helpers/careers.js');
  for (const k in CAREERS) {
    const C = CAREERS[k], ix = Rules.buildIndex(C);
    const passed = new Set(C.sem[0].map(cu => cu.c));
    const extra = Reg.vacio();
    const mod = Vista.modelo(C, ix, passed, extra);
    const disp = mod.flatMap(s => s.filas).filter(f => f.estado === 'disponible').map(f => f.codigo);
    assert.deepEqual(disp, Rules.availableNow(C, ix, passed), k);
    assert.equal(mod.flatMap(s => s.filas).length, C.sem.flat().length, k);
  }
});

test('relaciones: prelaciones, lo que desbloquea y correquisitos en ambos sentidos', () => {
  assert.deepEqual(Vista.relaciones(idx, 'A'), { prelaciones: [], desbloquea: ['B', 'X'], correquisitos: [] });
  assert.deepEqual(Vista.relaciones(idx, 'B'), { prelaciones: ['A'], desbloquea: [], correquisitos: [] });
  assert.deepEqual(Vista.relaciones(idx, 'X'), { prelaciones: ['A'], desbloquea: [], correquisitos: ['Y'] });
  assert.deepEqual(Vista.relaciones(idx, 'Y'), { prelaciones: [], desbloquea: [], correquisitos: ['X'] });
  assert.deepEqual(Vista.relaciones(idx, 'D'), { prelaciones: [], desbloquea: [], correquisitos: [] });
});

test('relaciones: código inexistente o prelación que no está en la carrera', () => {
  assert.deepEqual(Vista.relaciones(idx, 'ZZ'), { prelaciones: [], desbloquea: [], correquisitos: [] });
  const c = { sem: [[m('P', 2, ['NOEXISTE'])]] };
  assert.deepEqual(Vista.relaciones(Rules.buildIndex(c), 'P'), { prelaciones: [], desbloquea: [], correquisitos: [] });
});

test('relaciones: datos reales coherentes con las prelaciones de cada materia', () => {
  const { CAREERS } = require('../test-helpers/careers.js');
  for (const [k, C] of Object.entries(CAREERS)) {
    const i = Rules.buildIndex(C);
    for (const cu of C.sem.flat()) {
      const r = Vista.relaciones(i, cu.c);
      r.prelaciones.forEach(p => assert.ok(cu.p.includes(p), k + ' ' + cu.c));
      r.desbloquea.forEach(d => assert.ok(i.byCode[d].p.includes(cu.c), k + ' ' + d));
      assert.ok(!r.correquisitos.includes(cu.c), k + ' ' + cu.c);
    }
  }
});
