'use strict';
// Pruebas de la parte pura de js/share-ui.js: enlace público, texto del mensaje y enlace de WhatsApp.
// El diálogo y el envío se prueban en el navegador (e2e/compartir.spec.js). Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Router = require('../js/router.js');
const Msg = require('../js/share-ui.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const OG_URL = /<meta property="og:url" content="([^"]+)">/.exec(html)[1];

test('el enlace usa la dirección pública del sitio y la ruta de compartir de Router', () => {
  assert.equal(OG_URL, 'https://mmarchandet.github.io/mallas-curriculares-iupsm/');
  const url = Msg.enlace(OG_URL, 'civ', '1rCqq.QW5h');
  assert.equal(url, 'https://mmarchandet.github.io/mallas-curriculares-iupsm/#/civ/c/1rCqq.QW5h');
  assert.deepEqual(Router.parse(new URL(url).hash), { id: 'civ', resto: 'c/1rCqq.QW5h', compartido: '1rCqq.QW5h' });
  // Base sin "/" final, o con consulta o hash: siempre la misma forma
  assert.equal(Msg.enlace('https://ejemplo.org/sitio', 'sis', '1x'), 'https://ejemplo.org/sitio/#/sis/c/1x');
  assert.equal(Msg.enlace('https://ejemplo.org/sitio/?a=1#/arq', 'sis', '1x'), 'https://ejemplo.org/sitio/#/sis/c/1x');
});

test('index.html tiene og:url como dirección https absoluta (base del enlace para compartir)', () => {
  assert.match(OG_URL, /^https:\/\/[^/\s]+\//, 'og:url debe ser https absoluto');
  assert.equal(Msg.basePublica(OG_URL), OG_URL);
});

test('basePublica rechaza direcciones que no son https absolutas', () => {
  for (const malo of [null, undefined, '', '   ', '/mallas/', 'index.html', 'file:///C:/repo/', 'http://ejemplo.org/', 'https://', 'https:///x', 'javascript:alert(1)']) {
    assert.equal(Msg.basePublica(malo), null, String(malo));
  }
  assert.equal(Msg.basePublica(' https://ejemplo.org/sitio/ '), 'https://ejemplo.org/sitio/');
  assert.equal(Msg.basePublica('https://ejemplo.org'), 'https://ejemplo.org');
});

test('la dirección corta quita el protocolo y la barra final', () => {
  assert.equal(Msg.corta(OG_URL), 'mmarchandet.github.io/mallas-curriculares-iupsm');
});

test('texto del mensaje con el porcentaje, la carrera y las UC', () => {
  const t = Msg.texto({ title: 'Ingeniería Civil' }, { pct: 45, uc: 86, totalUC: 190 });
  assert.equal(t, 'Llevo 45 % de Ingeniería Civil (86/190 UC). Mira mi malla:');
});

test('enlace de WhatsApp con el texto y el enlace codificados', () => {
  const url = 'https://mmarchandet.github.io/mallas-curriculares-iupsm/#/civ/c/1ab';
  const wa = Msg.whatsapp('Llevo 45 % & más', url);
  assert.ok(wa.startsWith('https://wa.me/?text='));
  assert.equal(new URL(wa).searchParams.get('text'), 'Llevo 45 % & más ' + url);
  assert.equal(/[ #&%](?![0-9A-F]{2})/.test(wa.slice('https://wa.me/?text='.length)), false, 'sin caracteres sin escapar');
});

test('nombre del archivo de la imagen', () => {
  assert.equal(Msg.archivo('civ'), 'progreso-civ.png');
});
