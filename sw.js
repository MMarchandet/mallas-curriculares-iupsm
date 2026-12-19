// Service worker: permite abrir el sitio sin conexión. Solo se registra por http(s) (ver js/pwa.js).
// Las rutas son relativas a este archivo, así que funciona igual en la raíz o bajo /mallas-curriculares-iupsm/.
// Estrategia:
// - Precarga: al instalarse guarda en la caché mallas-<VERSION> todo lo que carga index.html.
// - HTML, navegación, js, css y el manifiesto: red primero; si la red falla o tarda más de ESPERA_RED_MS
//   se responde con la copia guardada (y si no hay copia se sigue esperando a la red).
// - Imágenes: caché primero; lo que no está se pide a la red y se guarda.
// - Otros orígenes y lo que queda fuera del alcance: no se interceptan.
// Una versión nueva se instala y queda esperando hasta que la persona pulsa "Recargar" en el aviso (js/pwa.js).
"use strict";

// El despliegue (.github/workflows/ci.yml) reemplaza "dev" por el SHA del commit publicado.
// Mantén esta línea tal cual: el paso de despliegue la busca con sed.
const VERSION = "dev";
// Salida de emergencia (ver README): en true, esta versión se activa sin esperar al aviso, borra las cachés
// de la app, se desregistra y recarga las pestañas, que vuelven a cargar todo de la red sin service worker.
const EMERGENCIA = false;
const PREFIJO_CACHE = "mallas-";
const CACHE = PREFIJO_CACHE + VERSION;
const ESPERA_RED_MS = 3000;
const PAGINA = "index.html";

// Todo lo que pide index.html al abrirse. test/sw.test.js comprueba que no falte nada y que exista.
// img/og.png no se precarga: solo la usan las vistas previas de las redes sociales.
const PRECARGA = [
  PAGINA,
  "manifest.webmanifest",
  "css/styles.css",
  "js/theme.js",
  "js/data.js",
  "js/storage.js",
  "js/rules.js",
  "js/record.js",
  "js/io.js",
  "js/onboarding.js",
  "js/search.js",
  "js/plan.js",
  "js/router.js",
  "js/dom.js",
  "js/toast.js",
  "js/confirm.js",
  "js/state.js",
  "js/progress-ui.js",
  "js/wires.js",
  "js/plan-ui.js",
  "js/actions.js",
  "js/tracker.js",
  "js/menu.js",
  "js/legend.js",
  "js/board.js",
  "js/record-ui.js",
  "js/io-ui.js",
  "js/nav.js",
  "js/pwa.js",
  "img/icon.svg",
  "img/apple-touch-icon.png",
  "img/icon-192.png",
  "img/icon-512.png",
  "img/icon-maskable-512.png",
];

// Para las pruebas de Node (test/sw.test.js); en el navegador `module` no existe.
if (typeof module !== "undefined") module.exports = { VERSION, EMERGENCIA, CACHE, PRECARGA };

// URL absoluta de un recurso relativo al alcance del service worker
function enAlcance(ruta) {
  return new URL(ruta, self.registration.scope).href;
}

function borrarCaches(conservar) {
  return caches.keys().then(nombres => Promise.all(nombres
    .filter(n => n.startsWith(PREFIJO_CACHE) && n !== conservar)
    .map(n => caches.delete(n))));
}

// Solo recarga las pestañas que controlaba: tras la recarga ya no tienen service worker, así que no se repite
function desactivar() {
  return borrarCaches(null)
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: "window" }))
    .then(pestañas => Promise.all(pestañas.map(p => p.navigate(p.url))));
}

self.addEventListener("install", event => {
  if (EMERGENCIA) { self.skipWaiting(); return; }
  // cache: "reload" salta la caché HTTP del navegador (GitHub Pages la fija en 10 minutos)
  const pedidos = PRECARGA.map(ruta => new Request(enAlcance(ruta), { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(pedidos)));
});

self.addEventListener("activate", event => {
  if (EMERGENCIA) { event.waitUntil(desactivar()); return; }
  // Solo se borran las cachés propias: el origen (usuario.github.io) lo comparten otros sitios del mismo usuario
  event.waitUntil(borrarCaches(CACHE).then(() => self.clients.claim()));
});

// js/pwa.js lo envía cuando la persona pulsa "Recargar" en el aviso de versión nueva
self.addEventListener("message", event => {
  if (event.data === "saltar-espera") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const pedido = event.request;
  if (EMERGENCIA || pedido.method !== "GET") return;
  if (!pedido.url.startsWith(self.registration.scope)) return; // otro origen o fuera del alcance
  if (pedido.destination === "image") {
    event.respondWith(cachePrimero(pedido));
  } else {
    event.respondWith(redPrimero(pedido, event));
  }
});

// Guarda una copia solo de respuestas completas y del propio origen
function guardar(pedido, respuesta) {
  if (!respuesta.ok || respuesta.type !== "basic") return Promise.resolve();
  const copia = respuesta.clone();
  return caches.open(CACHE).then(cache => cache.put(pedido, copia));
}

// Copia guardada del pedido; una navegación sin copia propia (p. ej. "./") usa la de index.html
function copiaGuardada(pedido) {
  return caches.open(CACHE)
    .then(cache => cache.match(pedido, { ignoreSearch: true })
      .then(copia => copia || (pedido.mode === "navigate" ? cache.match(enAlcance(PAGINA)) : undefined)));
}

function redPrimero(pedido, event) {
  const red = fetch(pedido);
  event.waitUntil(red.then(res => guardar(pedido, res)).catch(() => { /* sin red: ya se respondió con la copia */ }));
  return new Promise(resolve => {
    let respondido = false;
    const responder = res => { if (!respondido) { respondido = true; clearTimeout(reloj); resolve(res); } };
    const reloj = setTimeout(() => {
      copiaGuardada(pedido).then(copia => { if (copia) responder(copia); });
    }, ESPERA_RED_MS);
    red.then(responder, () => {
      // Sin copia, la página ve el mismo error de red que vería sin service worker
      copiaGuardada(pedido).then(copia => responder(copia || Response.error()));
    });
  });
}

function cachePrimero(pedido) {
  return copiaGuardada(pedido).then(copia => copia || fetch(pedido).then(res => {
    guardar(pedido, res);
    return res;
  }));
}
