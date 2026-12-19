'use strict';
// Pruebas del parser de rutas de js/router.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Router = require('../js/router.js');

const CAREERS = { civ: { title: 'Ingeniería Civil' }, sis: { title: 'Ingeniería de Sistemas' } };

test('parse reconoce el menú con hash vacío, "#" o "#/"', () => {
  for (const h of ['', '#', '#/', '/', undefined, null]) {
    assert.deepEqual(Router.parse(h), { id: null, resto: null, compartido: null }, String(h));
  }
});

test('parse extrae el id de la carrera', () => {
  const sinResto = { resto: null, compartido: null };
  assert.deepEqual(Router.parse('#/civ'), { id: 'civ', ...sinResto });
  assert.deepEqual(Router.parse('#/civ/'), { id: 'civ', ...sinResto });
  assert.deepEqual(Router.parse('#civ'), { id: 'civ', ...sinResto });
  assert.deepEqual(Router.parse('/civ'), { id: 'civ', ...sinResto });
});

test('parse entrega los datos de compartir de "#/<id>/c/<datos>" sin interpretarlos (solo deshace los %-escapes)', () => {
  assert.deepEqual(Router.parse('#/civ/c/1AbC-123_x.QW5h'), { id: 'civ', resto: 'c/1AbC-123_x.QW5h', compartido: '1AbC-123_x.QW5h' });
  assert.deepEqual(Router.parse('#/civ/c/AbC%2F'), { id: 'civ', resto: 'c/AbC%2F', compartido: 'AbC/' });
  assert.equal(Router.parse('#/civ/c/%E0%A4%A').compartido, '%E0%A4%A');
  assert.equal(Router.parse('civ/c/xyz').compartido, 'xyz');
});

test('parse ignora otros restos y un "c/" sin datos o sin carrera', () => {
  assert.deepEqual(Router.parse('#/sis/otra/cosa'), { id: 'sis', resto: 'otra/cosa', compartido: null });
  for (const h of ['#/civ/c/', '#/civ/c', '#/civ/C/xyz', '#/civ/cx/xyz', '#//c/xyz', '#/civ/x/c/xyz']) {
    assert.equal(Router.parse(h).compartido, null, h);
  }
  assert.equal(Router.parse('#/civ/c/').id, 'civ');
});

test('parse decodifica el id y tolera escapes mal formados', () => {
  assert.equal(Router.parse('#/c%69v').id, 'civ');
  assert.equal(Router.parse('#/%E0%A4%A').id, '%E0%A4%A');
});

test('resolve devuelve el id solo si la carrera existe', () => {
  assert.equal(Router.resolve('#/civ', CAREERS), 'civ');
  assert.equal(Router.resolve('#/civ/c/datos', CAREERS), 'civ');
  assert.equal(Router.resolve('#/', CAREERS), null);
  assert.equal(Router.resolve('', CAREERS), null);
  for (const h of ['#/xyz', '#/CIV', '#/toString', '#/__proto__', '#/constructor', '#/%E0%A4%A']) {
    assert.equal(Router.resolve(h, CAREERS), null, h);
  }
  assert.equal(Router.resolve('#/civ', null), null);
});

test('format arma el hash y es inverso de parse', () => {
  assert.equal(Router.format(null), '#/');
  assert.equal(Router.format(''), '#/');
  assert.equal(Router.format('civ'), '#/civ');
  for (const id of ['civ', 'sis', 'a b', 'ñ/x']) assert.equal(Router.parse(Router.format(id)).id, id);
});

test('format arma la ruta de compartir y es inversa de parse', () => {
  assert.equal(Router.format('civ', { compartido: '1AbC-_.x' }), '#/civ/c/1AbC-_.x');
  assert.equal(Router.format('civ', { compartido: '' }), '#/civ');
  assert.equal(Router.format('civ', {}), '#/civ');
  assert.equal(Router.format(null, { compartido: 'xyz' }), '#/');
  for (const compartido of ['1AbC-_.x', 'a/b', 'ñ %#?']) {
    const r = Router.parse(Router.format('sis', { compartido }));
    assert.deepEqual([r.id, r.compartido], ['sis', compartido], compartido);
  }
  assert.equal(Router.resolve(Router.format('civ', { compartido: 'xyz' }), CAREERS), 'civ');
});

test('title distingue el menú de una carrera', () => {
  assert.equal(Router.title(null), Router.TITULO);
  assert.equal(Router.title(CAREERS.civ), 'Ingeniería Civil · ' + Router.TITULO);
});

test('todas las carreras reales tienen ruta propia y de compartir', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8');
  const reales = vm.runInNewContext(src + '\nCAREERS');
  for (const k in reales) {
    assert.equal(Router.resolve(Router.format(k), reales), k);
    assert.equal(Router.resolve(Router.format(k, { compartido: '1A' }), reales), k);
  }
});

test('TITULO coincide con el <title> de index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], Router.TITULO);
});
