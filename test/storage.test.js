'use strict';
// Pruebas de js/storage.js con un localStorage en memoria. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');

// Doble en memoria con la parte de la API de localStorage que usa Progreso
function memoria(inicial = {}, { bloqueado = false } = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem(k) { if (bloqueado) throw new Error('bloqueado'); return datos.has(k) ? datos.get(k) : null; },
    setItem(k, v) { if (bloqueado) throw new Error('bloqueado'); datos.set(k, String(v)); },
  };
}
const Progreso = require('../js/storage.js');
const usar = ls => { globalThis.localStorage = ls; return ls; };

test('load: sin datos devuelve un Set vacío sin error', () => {
  usar(memoria());
  const r = Progreso.load('sis');
  assert.deepEqual([...r.passed], []);
  assert.equal(r.error, undefined);
});

test('load: lee el formato original (arreglo de códigos)', () => {
  usar(memoria({ 'iupsm-passed-sis': '["A","B"]' }));
  const r = Progreso.load('sis');
  assert.deepEqual([...r.passed], ['A', 'B']);
  assert.equal(r.error, undefined);
});

test('load: datos dañados, de otro formato o bloqueados devuelven error y no tocan lo guardado', () => {
  for (const malo of ['{malo', '{"a":1}', '5', 'null']) {
    const ls = usar(memoria({ 'iupsm-passed-sis': malo }));
    const r = Progreso.load('sis');
    assert.equal(r.passed.size, 0, malo);
    assert.ok(r.error, malo);
    assert.equal(ls.datos.get('iupsm-passed-sis'), malo);
  }
  usar(memoria({}, { bloqueado: true }));
  assert.ok(Progreso.load('sis').error);
});

test('loadExtra: ausente, válido y dañado', () => {
  usar(memoria({ 'iupsm-extra-a': '{"cursando":["X"]}', 'iupsm-extra-b': '{malo' }));
  assert.deepEqual(Progreso.loadExtra('z'), { raw: null });
  assert.deepEqual(Progreso.loadExtra('a'), { raw: { cursando: ['X'] } });
  const r = Progreso.loadExtra('b');
  assert.equal(r.raw, null);
  assert.ok(r.error);
});

test('save y saveExtra escriben en claves separadas y avisan si fallan', () => {
  const ls = usar(memoria());
  assert.equal(Progreso.save('sis', new Set(['A'])), true);
  assert.equal(Progreso.saveExtra('sis', { cursando: [], notas: {}, electivas: {} }), true);
  assert.equal(ls.datos.get('iupsm-passed-sis'), '["A"]');
  assert.equal(ls.datos.get('iupsm-extra-sis'), '{"cursando":[],"notas":{},"electivas":{}}');
  usar(memoria({}, { bloqueado: true }));
  assert.equal(Progreso.save('sis', new Set()), false);
  assert.equal(Progreso.saveExtra('sis', {}), false);
});

test('erroresLectura reúne los errores de las dos claves', () => {
  usar(memoria({ 'iupsm-passed-a': '["X"]', 'iupsm-extra-a': '{}', 'iupsm-extra-b': '{malo', 'iupsm-passed-c': '{malo', 'iupsm-extra-c': '{malo' }));
  assert.deepEqual(Progreso.erroresLectura('a'), []);
  assert.deepEqual(Progreso.erroresLectura('z'), []);
  assert.equal(Progreso.erroresLectura('b').length, 1);
  assert.equal(Progreso.erroresLectura('c').length, 2);
});
