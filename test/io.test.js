'use strict';
// Pruebas de la validación de importación de js/io.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../js/rules.js');
const IO = require('../js/io.js');

// Carrera mínima: A -> B -> C; D libre; E exige 5 UC; X correquisito de Y.
const careers = {
  t: {
    total: 15,
    sem: [
      [{ c: 'A', n: 'A', uc: 2, p: [] }, { c: 'D', n: 'D', uc: 2, p: [] }],
      [{ c: 'B', n: 'B', uc: 3, p: ['A'] }, { c: 'X', n: 'X', uc: 1, p: ['A'] }],
      [{ c: 'C', n: 'C', uc: 3, p: ['B'] }, { c: 'E', n: 'E', uc: 2, p: [], px: '5 UC' },
       { c: 'Y', n: 'Y', uc: 1, p: [], co: ['X'] }],
    ],
  },
};
const validar = d => IO.validar(careers, Rules, d);
const motivos = r => r.descartes.map(d => d.codigo + ':' + d.motivo.split(' ')[0]);

const vacia = { aprobadas: [], cursando: [], notas: {}, electivas: {} };

test('exportar produce la versión 2 con todas las carreras, incluso vacías', () => {
  const out = IO.exportar({ t: careers.t, u: careers.t }, { t: new Set(['A', 'B']) });
  assert.deepEqual(out, { version: 2, carreras: { t: { ...vacia, aprobadas: ['A', 'B'] }, u: vacia } });
});

test('un export válido se importa sin descartes (ida y vuelta)', () => {
  const r = validar(IO.exportar(careers, { t: new Set(['A', 'B', 'C', 'D']) }));
  assert.deepEqual(r.carreras.t.sort(), ['A', 'B', 'C', 'D']);
  assert.equal(r.descartes.length, 0);
  assert.equal(r.ignoradas.length, 0);
});

test('estructura general inválida devuelve error y no importa nada', () => {
  for (const d of [null, 5, 'x', [], {}, { version: 3, carreras: {} }, { version: '1', carreras: {} }, { version: 1 }, { version: 2 },
                   { version: 1, carreras: [] }, { version: 1, carreras: 'x' }, { version: 2, carreras: [] }]) {
    const r = validar(d);
    assert.ok(r.error, JSON.stringify(d));
    assert.equal(r.carreras, undefined);
  }
});

test('carreras desconocidas se ignoran y se informan; __proto__ no se cuela', () => {
  const data = JSON.parse('{"version":1,"carreras":{"zzz":["A"],"__proto__":["A"],"constructor":["A"],"t":["A"]}}');
  const r = validar(data);
  assert.deepEqual(r.carreras, { t: ['A'] });
  assert.deepEqual(r.ignoradas.sort(), ['__proto__', 'constructor', 'zzz']);
});

test('carrera cuyo valor no es un arreglo se descarta con aviso', () => {
  const r = validar({ version: 1, carreras: { t: 'A' } });
  assert.deepEqual(r.carreras, {});
  assert.equal(r.descartes.length, 1);
});

test('descarta elementos que no son texto, repetidos e inexistentes', () => {
  const r = validar({ version: 1, carreras: { t: ['A', 'A', 7, null, { c: 'A' }, 'ZZ', '__proto__', 'toString'] } });
  assert.deepEqual(r.carreras.t, ['A']);
  assert.equal(r.descartes.length, 7);
  assert.ok(r.descartes.some(d => d.codigo === 'ZZ' && /inexistente/.test(d.motivo)));
  assert.ok(r.descartes.some(d => d.codigo === 'toString' && /inexistente/.test(d.motivo)));
  assert.ok(r.descartes.some(d => d.codigo === 'A' && /repetido/.test(d.motivo)));
  assert.equal(r.descartes.filter(d => /texto/.test(d.motivo)).length, 3);
});

test('descarta materias sin prelaciones aprobadas, en cascada', () => {
  const r = validar({ version: 1, carreras: { t: ['B', 'C', 'D'] } });
  assert.deepEqual(r.carreras.t, ['D']);
  assert.deepEqual(r.descartes.map(d => d.codigo).sort(), ['B', 'C']);
});

test('el orden del arreglo no importa para validar prelaciones', () => {
  const r = validar({ version: 1, carreras: { t: ['C', 'B', 'A'] } });
  assert.deepEqual(r.carreras.t.sort(), ['A', 'B', 'C']);
  assert.equal(r.descartes.length, 0);
});

test('respeta UC exigidas y correquisitos', () => {
  // E exige 5 UC: A(2)+D(2)=4 no alcanza
  assert.deepEqual(validar({ version: 1, carreras: { t: ['A', 'D', 'E'] } }).carreras.t.sort(), ['A', 'D']);
  // con A+B(5 UC) sí
  assert.ok(validar({ version: 1, carreras: { t: ['A', 'B', 'E'] } }).carreras.t.includes('E'));
  // Y con correquisito X: X no aprobada y bloqueada (le falta A) -> Y se descarta
  assert.deepEqual(validar({ version: 1, carreras: { t: ['Y'] } }).carreras.t, []);
  // con A, Y puede aprobarse junto con X
  assert.ok(validar({ version: 1, carreras: { t: ['A', 'Y'] } }).carreras.t.includes('Y'));
});

test('los motivos quedan registrados por cada descarte', () => {
  const r = validar({ version: 1, carreras: { t: ['B', 'ZZ'] } });
  assert.deepEqual(motivos(r).sort(), ['B:no', 'ZZ:código']);
  assert.ok(r.descartes.every(d => d.carrera === 't'));
});

test('con datos reales: un progreso completo de cada carrera se importa sin descartes', () => {
  const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8');
  const CAREERS = vm.runInNewContext(src + '\nCAREERS');
  const progreso = {};
  for (const k in CAREERS) progreso[k] = CAREERS[k].sem.flat().map(cu => cu.c);
  const r = IO.validar(CAREERS, Rules, IO.exportar(CAREERS, progreso));
  assert.deepEqual(r.descartes, []);
  for (const k in CAREERS) assert.equal(r.carreras[k].length, progreso[k].length);
});

// ---------- Versión 2: cursando, notas y electivas ----------
const Reg = require('../js/record.js');
const careers2 = {
  t: {
    total: 0,
    sem: [
      [{ c: 'A', n: 'A', uc: 2, p: [] }, { c: 'D', n: 'D', uc: 2, p: [] }],
      [{ c: 'B', n: 'B', uc: 3, p: ['A'] }, { c: 'L', n: 'Electiva I', uc: 3, p: [], px: '*' }],
    ],
  },
};
const validar2 = d => IO.validar(careers2, Rules, d);

test('v2: exportar incluye cursando, notas y electivas (desde el estado de Registro o ya serializado)', () => {
  const ex = Reg.vacio();
  ex.cursando.add('B');
  ex.notas.set('A', 17.5);
  ex.electivas.set('L', 'Robótica');
  const esperado = { aprobadas: ['A'], cursando: ['B'], notas: { A: 17.5 }, electivas: { L: 'Robótica' } };
  assert.deepEqual(IO.exportar(careers2, { t: new Set(['A']) }, { t: ex }).carreras.t, esperado);
  assert.deepEqual(IO.exportar(careers2, { t: ['A'] }, { t: Reg.serializar(ex) }).carreras.t, esperado);
});

test('v2: ida y vuelta sin descartes', () => {
  const ex = Reg.vacio();
  ex.cursando.add('B');
  ex.notas.set('A', 20).set('D', 10);
  ex.electivas.set('L', 'Robótica');
  const json = JSON.parse(JSON.stringify(IO.exportar(careers2, { t: new Set(['A', 'D']) }, { t: ex })));
  const r = validar2(json);
  assert.equal(r.version, 2);
  assert.deepEqual(r.descartes, []);
  assert.deepEqual(r.carreras.t.sort(), ['A', 'D']);
  assert.deepEqual(r.extras.t, { cursando: ['B'], notas: { A: 20, D: 10 }, electivas: { L: 'Robótica' } });
});

test('v2: descarta con motivo lo inválido de cursando, notas y electivas', () => {
  const r = validar2({ version: 2, carreras: { t: {
    aprobadas: ['A', 'ZZ'],
    cursando: ['A', 'B', 'B', 'X'],
    notas: { A: 8, D: 15 },
    electivas: { L: '<b>Robótica</b>', A: 'x' },
  } } });
  assert.deepEqual(r.carreras.t, ['A']);
  assert.deepEqual(r.extras.t, { cursando: ['B'], notas: {}, electivas: { L: '<b>Robótica</b>' } });
  assert.equal(r.descartes.length, 7);
  assert.ok(r.descartes.every(d => d.carrera === 't' && d.motivo));
});

test('v2: carrera con datos mal formados se descarta con aviso; bloques opcionales pueden faltar', () => {
  for (const item of [['A'], 'A', null, { cursando: [] }, { aprobadas: 'A' }]) {
    const r = validar2({ version: 2, carreras: { t: item } });
    assert.deepEqual(r.carreras, {}, JSON.stringify(item));
    assert.equal(r.descartes.length, 1);
    assert.equal(r.descartes[0].codigo, null);
  }
  const r = validar2({ version: 2, carreras: { t: { aprobadas: ['A'] } } });
  assert.deepEqual(r.descartes, []);
  assert.deepEqual(r.extras.t, { cursando: [], notas: {}, electivas: {} });
});

test('v2: una materia en curso cuyo requisito se descarta también se descarta', () => {
  const r = validar2({ version: 2, carreras: { t: { aprobadas: ['ZZ'], cursando: ['B'] } } });
  assert.deepEqual(r.extras.t.cursando, []);
  assert.ok(r.descartes.some(d => d.codigo === 'B' && /en curso/.test(d.motivo)));
});

test('v1 sigue aceptándose: extras es null', () => {
  const r = validar2({ version: 1, carreras: { t: ['A', 'B'] } });
  assert.equal(r.version, 1);
  assert.deepEqual(r.carreras.t, ['A', 'B']);
  assert.equal(r.extras, null);
  assert.deepEqual(r.descartes, []);
});
