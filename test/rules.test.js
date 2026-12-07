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
  Rules.cleanPassed(idx, passed);
  assert.deepEqual([...passed], ['D']);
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
