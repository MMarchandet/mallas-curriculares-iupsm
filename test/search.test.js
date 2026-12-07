'use strict';
// Pruebas de las funciones puras de js/search.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Busqueda = require('../js/search.js');

test('normalizar quita tildes y mayúsculas', () => {
  assert.equal(Busqueda.normalizar('  Cálculo Diferencial '), 'calculo diferencial');
  assert.equal(Busqueda.normalizar('INGENIERÍA'), 'ingenieria');
  assert.equal(Busqueda.normalizar('Programación Ñandú'), 'programacion nandu');
});

test('coincide busca por nombre o por código', () => {
  const cu = { c: 'MAT-101', n: 'Matemáticas I' };
  assert.equal(Busqueda.coincide(cu, ''), true);
  assert.equal(Busqueda.coincide(cu, 'matematicas'), true);
  assert.equal(Busqueda.coincide(cu, 'mat-101'), true);
  assert.equal(Busqueda.coincide(cu, '101'), true);
  assert.equal(Busqueda.coincide(cu, 'fisica'), false);
});
