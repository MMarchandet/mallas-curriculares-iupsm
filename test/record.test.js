'use strict';
// Pruebas de la lógica pura de js/record.js (cursando, notas, índice y electivas). Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../js/rules.js');
const Reg = require('../js/record.js');

const m = (c, uc, p = [], extra = {}) => Object.assign({ c, n: 'Materia ' + c, uc, ht: 2, hp: 1, hl: 0, p }, extra);
// A -> B -> C ; D libre ; X correquisito de Y (X exige A) ; E exige 5 UC ; L1 y L2 electivas ; S de 0 UC.
const carrera = {
  total: 0,
  sem: [
    [m('A', 2), m('D', 2), m('S', 0)],
    [m('B', 3, ['A']), m('X', 1, ['A'])],
    [m('C', 3, ['B']), m('Y', 1, [], { co: ['X'] }), m('E', 2, [], { px: '5 UC' }),
     m('L1', 3, [], { n: 'Electiva I', px: '*' }), m('L2', 2, [], { n: 'Optativa', px: '*' }),
     m('L3', 2, [], { n: 'Electiva III', px: '58 UC' })],
  ],
};
const idx = Rules.buildIndex(carrera);
const nuevo = (aprobadas = [], cursando = []) => {
  const extra = Reg.vacio();
  cursando.forEach(c => extra.cursando.add(c));
  return { passed: new Set(aprobadas), extra };
};

test('escala por defecto: 1 a 20, aprobatoria 10', () => {
  assert.deepEqual({ ...Reg.ESCALA }, { min: 1, max: 20, aprobatoria: 10 });
});

test('parseNota acepta enteros, un decimal con punto o coma, y vacío', () => {
  assert.deepEqual(Reg.parseNota('15'), { ok: true, valor: 15 });
  assert.deepEqual(Reg.parseNota(' 15.5 '), { ok: true, valor: 15.5 });
  assert.deepEqual(Reg.parseNota('12,3'), { ok: true, valor: 12.3 });
  assert.deepEqual(Reg.parseNota('20'), { ok: true, valor: 20 });
  assert.deepEqual(Reg.parseNota('10'), { ok: true, valor: 10 });
  assert.deepEqual(Reg.parseNota(''), { ok: true, valor: null });
  assert.deepEqual(Reg.parseNota('   '), { ok: true, valor: null });
  assert.deepEqual(Reg.parseNota(null), { ok: true, valor: null });
});

test('parseNota rechaza formato, fuera de escala y reprobatorias', () => {
  for (const t of ['15.55', 'abc', '1e1', '-5', '15.', '.5', '100', '15 5', '0x10', 'NaN', 'Infinity']) {
    assert.equal(Reg.parseNota(t).ok, false, t);
  }
  assert.match(Reg.parseNota('21').error, /entre 1 y 20/);
  assert.match(Reg.parseNota('0').error, /entre 1 y 20/);
  assert.match(Reg.parseNota('9.9').error, /menor que 10/);
  assert.match(Reg.parseNota('1').error, /menor que 10/);
});

test('notaValida exige número de 10 a 20 con un decimal como máximo', () => {
  for (const v of [10, 20, 15.5, 12.3]) assert.equal(Reg.notaValida(v), true, String(v));
  for (const v of [9.9, 20.1, 15.55, '15', NaN, Infinity, null, undefined, 0]) assert.equal(Reg.notaValida(v), false, String(v));
});

test('parseElectiva recorta espacios, admite vacío y limita el largo', () => {
  assert.deepEqual(Reg.parseElectiva('  Redes   neuronales \n'), { ok: true, valor: 'Redes neuronales' });
  assert.deepEqual(Reg.parseElectiva(''), { ok: true, valor: null });
  assert.equal(Reg.parseElectiva('x'.repeat(Reg.MAX_ELECTIVA)).ok, true);
  assert.equal(Reg.parseElectiva('x'.repeat(Reg.MAX_ELECTIVA + 1)).ok, false);
  assert.equal(Reg.parseElectiva(5).ok, false);
});

test('esElectiva: nombre que empieza por "Electiva" o prelación "*"', () => {
  assert.equal(Reg.esElectiva(idx.byCode.L1), true);
  assert.equal(Reg.esElectiva(idx.byCode.L2), true);
  assert.equal(Reg.esElectiva(idx.byCode.L3), true);
  assert.equal(Reg.esElectiva(idx.byCode.A), false);
  assert.equal(Reg.esElectiva({ n: 'Electivas generales' }), false);
});

test('estado: pendiente, cursando o aprobada', () => {
  const { passed, extra } = nuevo(['A'], ['B']);
  assert.equal(Reg.estado(passed, extra, 'A'), 'aprobada');
  assert.equal(Reg.estado(passed, extra, 'B'), 'cursando');
  assert.equal(Reg.estado(passed, extra, 'C'), 'pendiente');
});

test('cursando exige los mismos requisitos que aprobar', () => {
  const { passed, extra } = nuevo();
  let r = Reg.cambiarEstado(idx, passed, extra, 'B', 'cursando');
  assert.equal(r.ok, false);
  assert.deepEqual(r.chk.faltan, ['Materia A']);
  assert.equal(extra.cursando.size, 0);
  // UC exigidas
  r = Reg.cambiarEstado(idx, passed, extra, 'E', 'cursando');
  assert.equal(r.ok, false);
  assert.ok(r.chk.uc);
  // Una prelación en curso no basta: debe estar aprobada
  assert.equal(Reg.cambiarEstado(idx, passed, extra, 'A', 'cursando').ok, true);
  assert.equal(Reg.cambiarEstado(idx, passed, extra, 'B', 'cursando').ok, false);
});

test('un correquisito puede cursarse a la vez', () => {
  const { passed, extra } = nuevo(['A']);
  assert.equal(Reg.cambiarEstado(idx, passed, extra, 'X', 'cursando').ok, true);
  assert.equal(Reg.cambiarEstado(idx, passed, extra, 'Y', 'cursando').ok, true);
  assert.deepEqual([...extra.cursando].sort(), ['X', 'Y']);
  // Sin A aprobada, Y no puede cursarse (su correquisito X está bloqueado)
  const s = nuevo();
  assert.equal(Reg.cambiarEstado(idx, s.passed, s.extra, 'Y', 'cursando').ok, false);
});

test('aprobar una materia en curso la pasa a aprobada', () => {
  const { passed, extra } = nuevo(['A'], ['B']);
  const r = Reg.cambiarEstado(idx, passed, extra, 'B', 'aprobada');
  assert.equal(r.ok, true);
  assert.ok(passed.has('B'));
  assert.equal(extra.cursando.has('B'), false);
  assert.deepEqual(r.depurado, { cursando: [], notas: [] });
});

test('quitar una materia en curso la deja pendiente', () => {
  const { passed, extra } = nuevo(['A'], ['B']);
  const r = Reg.cambiarEstado(idx, passed, extra, 'B', 'pendiente');
  assert.equal(r.ok, true);
  assert.equal(Reg.estado(passed, extra, 'B'), 'pendiente');
  assert.ok(passed.has('A'));
});

test('cascada: desmarcar una aprobada quita las aprobadas y las en curso que dependen de ella', () => {
  const { passed, extra } = nuevo(['A', 'B', 'D'], ['C', 'X']);
  extra.notas.set('A', 18).set('B', 15).set('D', 12);
  const r = Reg.cambiarEstado(idx, passed, extra, 'A', 'pendiente');
  assert.equal(r.ok, true);
  assert.deepEqual(r.quitadas, ['B']);
  assert.deepEqual(r.depurado.cursando.sort(), ['C', 'X']);
  assert.deepEqual(r.depurado.notas.map(n => n.codigo).sort(), ['A', 'B']);
  assert.deepEqual([...passed], ['D']);
  assert.equal(extra.cursando.size, 0);
  assert.deepEqual([...extra.notas], [['D', 12]]);
});

test('cascada: perder UC también quita en curso que las exigían', () => {
  const { passed, extra } = nuevo(['A', 'B'], ['E']); // 5 UC justas
  const r = Reg.cambiarEstado(idx, passed, extra, 'B', 'pendiente');
  assert.deepEqual(r.depurado.cursando, ['E']);
});

test('pasar de aprobada a cursando desmarca en cascada y borra su nota', () => {
  const { passed, extra } = nuevo(['A', 'B']);
  extra.notas.set('A', 14);
  const r = Reg.cambiarEstado(idx, passed, extra, 'A', 'cursando');
  assert.equal(r.ok, true);
  assert.deepEqual(r.quitadas, ['B']);
  assert.equal(Reg.estado(passed, extra, 'A'), 'cursando');
  assert.deepEqual(r.depurado.notas, [{ codigo: 'A', nota: 14 }]);
});

test('cambiar al mismo estado no hace nada', () => {
  const { passed, extra } = nuevo(['A']);
  const r = Reg.cambiarEstado(idx, passed, extra, 'A', 'aprobada');
  assert.deepEqual(r, { ok: true, quitadas: [], depurado: { cursando: [], notas: [] } });
});

test('depurar: en curso que pasaron a aprobadas salen sin contarse como pérdida', () => {
  const { passed, extra } = nuevo(['A'], ['A', 'B', 'C']);
  extra.notas.set('Z', 15);
  const d = Reg.depurar(idx, passed, extra);
  assert.deepEqual(d.cursando, ['C']);
  assert.deepEqual(d.notas, [{ codigo: 'Z', nota: 15 }]);
  assert.deepEqual([...extra.cursando], ['B']);
});

test('índice académico ponderado por UC, solo aprobadas con nota', () => {
  const { passed, extra } = nuevo(['A', 'D', 'B', 'S']);
  assert.deepEqual(Reg.indice(idx, passed, extra.notas), { valor: null, n: 0, uc: 0 });
  extra.notas.set('A', 20).set('B', 10); // (20*2 + 10*3) / 5 = 14
  assert.deepEqual(Reg.indice(idx, passed, extra.notas), { valor: 14, n: 2, uc: 5 });
  // Una materia de 0 UC no lleva nota: si la tuviera, no cuenta ni pesa
  extra.notas.set('S', 11);
  assert.deepEqual(Reg.indice(idx, passed, extra.notas), { valor: 14, n: 2, uc: 5 });
  // Notas de materias no aprobadas o inválidas se ignoran
  extra.notas.set('C', 20).set('D', 9);
  assert.deepEqual(Reg.indice(idx, passed, extra.notas), { valor: 14, n: 2, uc: 5 });
  extra.notas.set('D', 15.5); // (40 + 30 + 31) / 7
  assert.equal(Reg.indice(idx, passed, extra.notas).valor.toFixed(2), '14.43');
});

test('resumenCursando cuenta materias y UC en curso', () => {
  const { extra } = nuevo([], ['A', 'B', 'S', 'ZZ']);
  assert.deepEqual(Reg.resumenCursando(idx, extra), { n: 3, uc: 5 });
});

test('serializar y validarExtra hacen ida y vuelta', () => {
  const { passed, extra } = nuevo(['A'], ['B', 'X']);
  extra.notas.set('A', 16.5);
  extra.electivas.set('L1', 'Inteligencia artificial');
  const ser = Reg.serializar(extra);
  assert.deepEqual(ser, { cursando: ['B', 'X'], notas: { A: 16.5 }, electivas: { L1: 'Inteligencia artificial' } });
  const r = Reg.validarExtra(idx, passed, JSON.parse(JSON.stringify(ser)));
  assert.deepEqual(r.descartes, []);
  assert.deepEqual(Reg.serializar(r.extra), ser);
  assert.equal(Reg.tieneDatos(r.extra), true);
  assert.equal(Reg.tieneDatos(Reg.vacio()), false);
});

test('validarExtra: ausente es vacío; formato general inválido se descarta con aviso', () => {
  for (const raw of [null, undefined]) {
    const r = Reg.validarExtra(idx, new Set(), raw);
    assert.deepEqual(r.descartes, []);
    assert.equal(Reg.tieneDatos(r.extra), false);
  }
  for (const raw of [5, 'x', [], true]) {
    const r = Reg.validarExtra(idx, new Set(), raw);
    assert.equal(r.descartes.length, 1, JSON.stringify(raw));
    assert.equal(r.descartes[0].codigo, null);
  }
  const r = Reg.validarExtra(idx, new Set(), { cursando: 'A', notas: [], electivas: 'x' });
  assert.equal(r.descartes.length, 3);
});

test('validarExtra descarta, con motivo, lo que no cuadra', () => {
  const passed = new Set(['A', 'B']);
  const raw = JSON.parse(JSON.stringify({
    cursando: ['C', 'C', 'A', 'E', 'ZZ', 7, '__proto__', 'X'],
    notas: { A: 15, B: 9, C: 15, ZZ: 12, D: 20.5 },
    electivas: { L1: 'IA', A: 'No', L2: '   ', ZZ: 'x', L3: 'y'.repeat(81) },
  }));
  raw.notas.toString = 12;
  const r = Reg.validarExtra(idx, passed, raw);
  assert.deepEqual([...r.extra.cursando].sort(), ['C', 'E', 'X']);
  assert.deepEqual([...r.extra.notas], [['A', 15]]);
  assert.deepEqual([...r.extra.electivas], [['L1', 'IA']]);
  const motivo = c => r.descartes.filter(d => d.codigo === c).map(d => d.motivo.split(' (')[0]);
  assert.deepEqual(motivo('C'), ['materia en curso repetida', 'nota de una materia no aprobada']);
  assert.deepEqual(motivo('B'), ['nota inválida']);
  assert.deepEqual(motivo('A'), ['materia en curso que ya está aprobada', 'la materia no es una electiva']);
  assert.ok(motivo('toString')[0].includes('inexistente'));
  assert.ok(motivo('__proto__')[0].includes('inexistente'));
  assert.equal(motivo('D')[0], 'nota de una materia no aprobada');
  assert.equal(motivo('L2')[0], 'nombre de electiva inválido');
  assert.equal(motivo('L3')[0], 'nombre de electiva inválido');
  assert.equal(r.descartes.length, 14);
});

test('validarExtra descarta en curso que no cumplen requisitos', () => {
  const r = Reg.validarExtra(idx, new Set(), { cursando: ['B', 'Y', 'A'] });
  assert.deepEqual([...r.extra.cursando], ['A']);
  assert.deepEqual(r.descartes.map(d => d.codigo), ['B', 'Y']);
});

test('desdeGuardado valida lo leído y suma el error de lectura como descarte', () => {
  const ok = Reg.desdeGuardado(idx, new Set(['A']), { raw: { notas: { A: 12 } } });
  assert.deepEqual(ok.descartes, []);
  assert.equal(ok.extra.notas.get('A'), 12);
  const mal = Reg.desdeGuardado(idx, new Set(), { raw: null, error: 'dañado' });
  assert.deepEqual(mal.descartes, [{ codigo: null, motivo: 'dañado' }]);
  assert.equal(Reg.tieneDatos(mal.extra), false);
});

test('un rechazo no deja cambios a medias (aprobada sin las UC que hoy exige, a cursando)', () => {
  // E exige 5 UC; quedó aprobada con datos antiguos teniendo solo A (2 UC) y E (2 UC)
  const { passed, extra } = nuevo(['A', 'E']);
  extra.notas.set('E', 15);
  const r = Reg.cambiarEstado(idx, passed, extra, 'E', 'cursando');
  assert.equal(r.ok, false);
  assert.ok(r.chk.uc);
  assert.deepEqual([...passed].sort(), ['A', 'E']);
  assert.equal(extra.notas.get('E'), 15);
  assert.deepEqual(r.quitadas, []);
});

test('materias de 0 UC no admiten nota: validarExtra la descarta con aviso', () => {
  assert.equal(Reg.admiteNota(idx.byCode.S), false);
  assert.equal(Reg.admiteNota(idx.byCode.A), true);
  const r = Reg.validarExtra(idx, new Set(['S', 'A']), { notas: { S: 15, A: 12 } });
  assert.deepEqual([...r.extra.notas], [['A', 12]]);
  assert.deepEqual(r.descartes.map(d => d.codigo), ['S']);
  assert.match(r.descartes[0].motivo, /sin UC/);
});
