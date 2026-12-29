'use strict';
// Pruebas del uso sin conexión: lo que precarga sw.js frente a lo que pide index.html y el manifiesto,
// y que el despliegue publique el service worker con su versión. Uso: node --test
// No prueba el comportamiento en el navegador (estrategias de caché, aviso de versión nueva): eso está en e2e/pwa.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..');
const leer = archivo => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
const vm = require('node:vm');

// sw.js se ejecuta aparte con un `self` mínimo: solo registra escuchas, que aquí no se disparan
function cargarSw() {
  const modulo = { exports: {} };
  vm.runInNewContext(leer('sw.js'), { module: modulo, self: { addEventListener() {} } }, { filename: 'sw.js' });
  const { VERSION, EMERGENCIA, CACHE, PRECARGA } = modulo.exports;
  return { VERSION, EMERGENCIA, CACHE, PRECARGA: Array.from(PRECARGA) }; // arreglo de este contexto, para deepEqual
}
const SW = cargarSw();
const INDEX = leer('index.html');
const MANIFIESTO = JSON.parse(leer('manifest.webmanifest'));
const CI = leer('.github/workflows/ci.yml');

// Rutas locales de <script src> y <link href> (se ignoran las absolutas, data: y las de otro origen)
function recursosLocales(html) {
  const rutas = [];
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)) rutas.push(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*\bhref="([^"]+)"/gi)) rutas.push(m[1]);
  return rutas.filter(r => !/^([a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(r));
}

test('index.html carga recursos locales (la expresión los encuentra)', () => {
  const rutas = recursosLocales(INDEX);
  assert.ok(rutas.includes('css/styles.css'));
  assert.ok(rutas.includes('js/theme.js'));
  assert.ok(rutas.includes('js/pwa.js'));
  assert.ok(rutas.includes('manifest.webmanifest'));
});

test('sw.js precarga todo <script src> y <link href> local de index.html', () => {
  const faltan = recursosLocales(INDEX).filter(r => !SW.PRECARGA.includes(r));
  assert.deepEqual(faltan, [], 'agrégalos a PRECARGA en sw.js');
});

test('sw.js precarga los iconos del manifiesto', () => {
  assert.ok(MANIFIESTO.icons.length > 0);
  const faltan = MANIFIESTO.icons.map(i => i.src).filter(r => !SW.PRECARGA.includes(r));
  assert.deepEqual(faltan, [], 'agrégalos a PRECARGA en sw.js');
});

test('todo lo que precarga sw.js existe en disco y no se repite', () => {
  assert.ok(SW.PRECARGA.includes('index.html'));
  const noExisten = SW.PRECARGA.filter(r => !fs.statSync(path.join(RAIZ, r), { throwIfNoEntry: false })?.isFile());
  assert.deepEqual(noExisten, []);
  assert.equal(new Set(SW.PRECARGA).size, SW.PRECARGA.length);
});

test('sw.js define la constante VERSION en la línea que reemplaza el despliegue y nombra la caché con ella', () => {
  assert.equal(SW.VERSION, 'dev');
  assert.equal(SW.CACHE, 'mallas-iupsm-dev');
  assert.match(leer('sw.js'), /^const VERSION = "dev";\r?$/m);
});

test('sw.js tiene la salida de emergencia en una constante booleana', () => {
  assert.equal(typeof SW.EMERGENCIA, 'boolean');
  assert.match(leer('sw.js'), /^const EMERGENCIA = (false|true);\r?$/m);
});

test('la precarga y la búsqueda de versiones nuevas no usan la caché HTTP del navegador', () => {
  assert.match(leer('sw.js'), /new Request\(enAlcance\(ruta\), \{ cache: "reload" \}\)/);
  assert.match(leer('js/pwa.js'), /register\("sw\.js", \{ updateViaCache: "none" \}\)/);
});

test('el manifiesto se abre en la raíz del sitio, con alcance relativo e iconos de 192 y 512', () => {
  assert.equal(MANIFIESTO.start_url, './');
  assert.equal(MANIFIESTO.scope, './');
  assert.equal(MANIFIESTO.display, 'standalone');
  const tamaños = MANIFIESTO.icons.map(i => i.sizes);
  assert.ok(tamaños.includes('192x192') && tamaños.includes('512x512'));
});

test('ci.yml publica sw.js y manifest.webmanifest y pone el SHA del commit en VERSION', () => {
  const copia = CI.match(/^\s*cp -r (.+) _site\/\s*$/m);
  assert.ok(copia, 'falta el cp al preparar _site');
  const publicados = copia[1].trim().split(/\s+/);
  for (const archivo of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'img']) {
    assert.ok(publicados.includes(archivo), archivo);
  }
  assert.match(CI, /VERSION: \$\{\{ github\.sha \}\}/);
  assert.match(CI, /sed -i "s\/\^const VERSION = \\"dev\\";\$\/const VERSION = \\"\$VERSION\\";\/" _site\/sw\.js/);
});

test('el despliegue depende de los tests y de las pruebas en el navegador', () => {
  assert.match(CI, /deploy:[\s\S]*needs: \[test, e2e\]/);
  assert.match(CI, /e2e:[\s\S]*working-directory: e2e[\s\S]*npm ci[\s\S]*npx playwright test/);
});
