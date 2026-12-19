'use strict';
// Pruebas de la lógica pura de js/rules.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Rules = require('../js/rules.js');

// Malla mínima: A(2 UC) -> B(3 UC) -> C(3 UC); D sin prelación; E exige 5 UC; F depende de A y D.
const carrera = {
  total: 15,
  sem: [
    [
      { c: 'A', n: 'Materia A', uc: 2, p: [] },
      { c: 'D', n: 'Materia D', uc: 2, p: [] },
    ],
    [
      { c: 'B', n: 'Materia B', uc: 3, p: ['A'] },
      { c: 'F', n: 'Materia F', uc: 1, p: ['A', 'D'] },
    ],
    [
      { c: 'C', n: 'Materia C', uc: 3, p: ['B'] },
      { c: 'E', n: 'Materia E', uc: 2, p: [], px: '5 UC' },
    ],
  ],
};
const nuevo = () => ({ idx: Rules.buildIndex(carrera), passed: new Set() });

test('reqUC extrae las UC exigidas del texto de prelación', () => {
  assert.equal(Rules.reqUC({ px: '138 UC' }), 138);
  assert.equal(Rules.reqUC({ px: 'Hasta 5.º sem. aprob. / 99 UC' }), 99);
  assert.equal(Rules.reqUC({ px: '*' }), 0);
  assert.equal(Rules.reqUC({}), 0);
});

test('buildIndex arma byCode y dependents', () => {
  const { idx } = nuevo();
  assert.equal(idx.byCode.B.n, 'Materia B');
  assert.deepEqual(idx.dependents.A, ['B', 'F']);
  assert.deepEqual(idx.dependents.B, ['C']);
  assert.equal(idx.dependents.C, undefined);
});

test('canPass: sin prelaciones se puede aprobar', () => {
  const { idx, passed } = nuevo();
  assert.deepEqual(Rules.canPass(idx, passed, 'A'), { ok: true, faltan: [], uc: null });
});

test('canPass: informa los nombres de las prelaciones faltantes', () => {
  const { idx, passed } = nuevo();
  passed.add('A');
  const r = Rules.canPass(idx, passed, 'F');
  assert.equal(r.ok, false);
  assert.deepEqual(r.faltan, ['Materia D']);
  assert.equal(r.uc, null);
});

test('canPass: exige UC aprobadas y las informa', () => {
  const { idx, passed } = nuevo();
  passed.add('A');
  let r = Rules.canPass(idx, passed, 'E');
  assert.equal(r.ok, false);
  assert.deepEqual(r.uc, { req: 5, actual: 2 });
  passed.add('D'); passed.add('B');
  r = Rules.canPass(idx, passed, 'E');
  assert.equal(r.ok, true);
});

test('ucApproved suma solo materias existentes', () => {
  const { idx, passed } = nuevo();
  passed.add('A'); passed.add('B'); passed.add('ZZZ');
  assert.equal(Rules.ucApproved(idx, passed), 5);
});

test('unpassCascade desmarca la materia y sus dependientes aprobadas', () => {
  const { idx, passed } = nuevo();
  ['A', 'B', 'C', 'D'].forEach(c => passed.add(c));
  const removed = Rules.unpassCascade(idx, passed, 'A');
  assert.deepEqual(new Set(removed), new Set(['A', 'B', 'C']));
  assert.deepEqual([...passed], ['D']);
});

test('unpassCascade sobre una materia no aprobada no cambia nada', () => {
  const { idx, passed } = nuevo();
  passed.add('D');
  assert.deepEqual(Rules.unpassCascade(idx, passed, 'A'), []);
  assert.deepEqual([...passed], ['D']);
});

test('unpassMany devuelve los desmarcados sin repetir', () => {
  const { idx, passed } = nuevo();
  ['A', 'D', 'B', 'F', 'C'].forEach(c => passed.add(c));
  const removed = Rules.unpassMany(idx, passed, ['A', 'D']);
  assert.equal(new Set(removed).size, removed.length);
  assert.deepEqual(new Set(removed), new Set(['A', 'D', 'B', 'F', 'C']));
  assert.equal(passed.size, 0);
});

test('approveMany encadena materias del mismo grupo y reporta las bloqueadas', () => {
  const { idx, passed } = nuevo();
  // Orden invertido: B solo se puede aprobar después de A
  const r = Rules.approveMany(idx, passed, ['B', 'A']);
  assert.equal(r.added, 2);
  assert.deepEqual(r.blocked, []);
  const r2 = Rules.approveMany(idx, passed, ['F']);
  assert.equal(r2.added, 0);
  assert.deepEqual(r2.blocked, ['F']);
});

test('cleanPassed quita códigos inexistentes y los que incumplen prelaciones, en cadena', () => {
  const { idx } = nuevo();
  const passed = new Set(['ZZZ', 'B', 'C', 'D']); // B sin A -> cae B y luego C
  const quitadas = Rules.cleanPassed(idx, passed);
  assert.deepEqual([...passed], ['D']);
  // Devuelve lo quitado con su motivo, para avisar
  assert.deepEqual(quitadas.map(q => q.codigo).sort(), ['B', 'C', 'ZZZ']);
  assert.match(quitadas.find(q => q.codigo === 'ZZZ').motivo, /inexistente/);
  assert.match(quitadas.find(q => q.codigo === 'C').motivo, /prelaciones/);
});

test('stats cuenta UC y materias aprobadas', () => {
  const s = Rules.stats(carrera, new Set(['A', 'B', 'ZZZ']));
  assert.deepEqual(s, { uc: 5, n: 2, mat: 6, totalUC: 15 });
});

test('con datos reales (Sistemas): aprobar semestre a semestre completa la carrera', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8');
  const { CAREERS } = new Function(src + '\nreturn {CAREERS};')();
  const C = CAREERS.sis;
  const idx = Rules.buildIndex(C);
  const passed = new Set();
  C.sem.forEach(s => {
    const r = Rules.approveMany(idx, passed, s.map(cu => cu.c));
    assert.deepEqual(r.blocked, []);
  });
  assert.equal(Rules.ucApproved(idx, passed), C.total);
  // Y desmarcar la primera materia en cascada deja fuera a todas las que dependen de ella
  const removed = Rules.unpassCascade(idx, passed, C.sem[0][0].c);
  assert.ok(removed.length > 1);
});

// Correquisitos: X1 y X2 son correquisitos entre sí (X2 además exige A); Y exige X1 por prelación
// y tiene a Z como correquisito; Z exige W, que no está aprobada.
const conCarrera = {
  total: 13,
  sem: [
    [
      { c: 'A', n: 'Materia A', uc: 2, p: [] },
      { c: 'W', n: 'Materia W', uc: 2, p: [] },
    ],
    [
      { c: 'X1', n: 'Materia X1', uc: 2, p: [], co: ['X2'] },
      { c: 'X2', n: 'Materia X2', uc: 2, p: ['A'], co: ['X1'] },
    ],
    [
      { c: 'Y', n: 'Materia Y', uc: 3, p: ['X1'], co: ['Z'] },
      { c: 'Z', n: 'Materia Z', uc: 2, p: ['W'] },
    ],
  ],
};
const nuevoCo = () => ({ idx: Rules.buildIndex(conCarrera), passed: new Set() });

test('buildIndex arma coDependents', () => {
  const { idx } = nuevoCo();
  assert.deepEqual(idx.coDependents.X2, ['X1']);
  assert.deepEqual(idx.coDependents.Z, ['Y']);
  assert.deepEqual(idx.dependents.X1, ['Y']);
});

test('canPass: el par de correquisitos se aprueba en cualquier orden', () => {
  let { idx, passed } = nuevoCo();
  passed.add('A');
  // X1 primero, con su correquisito X2 todavía pendiente
  assert.equal(Rules.canPass(idx, passed, 'X1').ok, true);
  passed.add('X1');
  assert.equal(Rules.canPass(idx, passed, 'X2').ok, true);
  // X2 primero
  ({ idx, passed } = nuevoCo());
  passed.add('A');
  assert.equal(Rules.canPass(idx, passed, 'X2').ok, true);
  passed.add('X2');
  assert.equal(Rules.canPass(idx, passed, 'X1').ok, true);
});

test('canPass: un correquisito cuyas prelaciones no se cumplen bloquea y se informa', () => {
  const { idx, passed } = nuevoCo();
  // Sin A, X2 no puede aprobarse junto con X1
  const r = Rules.canPass(idx, passed, 'X1');
  assert.equal(r.ok, false);
  assert.deepEqual(r.faltan, ['Materia X2']);
});

test('approveMany aprueba un semestre completo con correquisitos mutuos', () => {
  const { idx, passed } = nuevoCo();
  Rules.approveMany(idx, passed, ['A', 'W']);
  const r = Rules.approveMany(idx, passed, ['X1', 'X2']);
  assert.equal(r.added, 2);
  assert.deepEqual(r.blocked, []);
  const r2 = Rules.approveMany(idx, passed, ['Y', 'Z']);
  assert.deepEqual(r2.blocked, []);
});

test('unpassCascade no arrastra por correquisito, solo por prelación', () => {
  const { idx, passed } = nuevoCo();
  ['A', 'W', 'X1', 'X2', 'Y', 'Z'].forEach(c => passed.add(c));
  // Z es correquisito de Y: quitar Z no desmarca Y
  assert.deepEqual(Rules.unpassCascade(idx, passed, 'Z'), ['Z']);
  assert.ok(passed.has('Y'));
  // X2 es correquisito de X1: quitarlo no desmarca X1
  assert.deepEqual(Rules.unpassCascade(idx, passed, 'X2'), ['X2']);
  assert.ok(passed.has('X1'));
  // X1 es prelación de Y: quitarlo sí arrastra a Y
  assert.deepEqual(new Set(Rules.unpassCascade(idx, passed, 'X1')), new Set(['X1', 'Y']));
});

test('cleanPassed no depura por correquisitos pendientes', () => {
  const { idx } = nuevoCo();
  const passed = new Set(['A', 'X2']); // X1 (su correquisito) no está aprobado
  assert.deepEqual(Rules.cleanPassed(idx, passed), []);
  assert.deepEqual([...passed].sort(), ['A', 'X2']);
});

test('depurarAprobadas quita en cadena por prelaciones, UC y correquisitos, y lo informa', () => {
  const { idx } = nuevo();
  const passed = new Set(['B', 'C', 'D', 'E']); // B sin A -> cae B, luego C; E exige 5 UC y queda D (2)
  const quitadas = Rules.depurarAprobadas(idx, passed);
  assert.deepEqual([...passed], ['D']);
  assert.deepEqual(quitadas.map(q => q.codigo).sort(), ['B', 'C', 'E']);
  assert.ok(quitadas.every(q => /prelaciones, correquisitos o UC/.test(q.motivo)));
  const co = nuevoCo();
  const conCo = new Set(['X1']); // X1 sin prelaciones, pero su correquisito X2 exige A -> cae
  assert.deepEqual(Rules.depurarAprobadas(co.idx, conCo).map(q => q.codigo), ['X1']);
});

test('depurarAprobadas no toca un progreso válido, incluido un par de correquisitos', () => {
  const { idx } = nuevoCo();
  const passed = new Set(['A', 'X1', 'X2']);
  assert.deepEqual(Rules.depurarAprobadas(idx, passed), []);
  assert.deepEqual([...passed].sort(), ['A', 'X1', 'X2']);
});

test('availableNow: sin aprobadas solo están disponibles las materias sin requisitos', () => {
  const { idx, passed } = nuevo();
  // E exige 5 UC, así que no está disponible
  assert.deepEqual(Rules.availableNow(carrera, idx, passed), ['A', 'D']);
});

test('availableNow: excluye aprobadas y suma las que se habilitan', () => {
  const { idx, passed } = nuevo();
  passed.add('A');
  assert.deepEqual(Rules.availableNow(carrera, idx, passed), ['D', 'B']);
  passed.add('D');
  // con 4 UC aún no alcanza para E (5 UC); F ya cumple A y D
  assert.deepEqual(Rules.availableNow(carrera, idx, passed), ['B', 'F']);
  passed.add('B');
  assert.deepEqual(Rules.availableNow(carrera, idx, passed), ['F', 'C', 'E']);
});

test('availableNow: un correquisito aprobable no bloquea a su pareja', () => {
  const { idx, passed } = nuevoCo();
  // Sin A, X1 y X2 quedan bloqueados (X2 exige A y es correquisito de X1)
  assert.ok(!Rules.availableNow(conCarrera, idx, passed).includes('X1'));
  passed.add('A');
  const disp = Rules.availableNow(conCarrera, idx, passed);
  assert.ok(disp.includes('X1') && disp.includes('X2'));
  assert.ok(!disp.includes('A'));
});
