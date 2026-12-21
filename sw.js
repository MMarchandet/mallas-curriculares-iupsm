// Service worker: permite abrir el sitio sin conexión. Solo se registra por http(s) (ver js/pwa.js).
// Las rutas son relativas a este archivo, así que funciona igual en la raíz o bajo /mallas-curriculares-iupsm/.
// Estrategia: la página ejecuta siempre una sola versión, la del service worker activo.
// - Precarga: al instalarse guarda en la caché mallas-iupsm-<VERSION> todo lo que carga index.html.
// - Lo precargado (y la navegación a la raíz o a index.html): caché primero, desde la caché de esta versión.
//   Nunca se mezcla con archivos de la red de otra versión, con o sin conexión.
// - Lo demás del mismo origen y dentro del alcance: red, con respaldo a la caché de esta versión.
// - Otros orígenes, fuera del alcance o lo que no es GET: no se intercepta.
// Una versión nueva se instala aparte y queda esperando: el cambio solo ocurre cuando la persona pulsa
// "Recargar" en el aviso (js/pwa.js) o al cerrar todas las pestañas de la app y volver a abrirla.
// La primera visita (todavía sin service worker) se carga de la red.
"use strict";

// El despliegue (.github/workflows/ci.yml) reemplaza "dev" por el SHA del commit publicado.
// Mantén esta línea tal cual: el paso de despliegue la busca con sed.
const VERSION = "dev";
// Salida de emergencia (ver README): en true, esta versión se activa sin esperar al aviso, borra las cachés
// de la app, se desregistra y recarga las pestañas, que vuelven a cargar todo de la red sin service worker.
const EMERGENCIA = false;
// Prefijo propio: el origen (usuario.github.io) lo comparten otros sitios del mismo usuario, que pueden tener sus cachés
const PREFIJO_CACHE = "mallas-iupsm-";
const CACHE = PREFIJO_CACHE + VERSION;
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
  "js/share-codec.js",
  "js/share-image.js",
  "js/dom.js",
  "js/toast.js",
  "js/confirm.js",
  "js/state.js",
  "js/progress-ui.js",
  "js/wires.js",
  "js/selection.js",
  "js/plan-ui.js",
  "js/actions.js",
  "js/tracker.js",
  "js/menu.js",
  "js/legend.js",
  "js/board.js",
  "js/record-ui.js",
  "js/list-view.js",
  "js/view-switch.js",
  "js/io-ui.js",
  "js/share-ui.js",
  "js/share-view.js",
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

// Solo el service worker activo recibe fetch, así que CACHE es siempre la caché de la versión activa
self.addEventListener("fetch", event => {
  const pedido = event.request;
  if (EMERGENCIA || pedido.method !== "GET") return;
  if (!pedido.url.startsWith(self.registration.scope)) return; // otro origen o fuera del alcance
  const precargada = urlPrecargada(pedido.url);
  event.respondWith(precargada ? desdeLaPrecarga(precargada, pedido) : redConRespaldo(pedido, event));
});

let precargadas = null;
// URL de la copia precargada que corresponde al pedido (sin ?búsqueda ni #hash), o null si no se precargó.
// La raíz del alcance ("./") es index.html, como en GitHub Pages.
function urlPrecargada(url) {
  if (!precargadas) precargadas = new Set(PRECARGA.map(enAlcance));
  const limpia = new URL(url);
  limpia.search = "";
  limpia.hash = "";
  if (limpia.href === self.registration.scope) return enAlcance(PAGINA);
  return precargadas.has(limpia.href) ? limpia.href : null;
}

// Si faltara la copia (caché borrada a mano), se pide a la red sin guardarla, para no mezclar versiones
function desdeLaPrecarga(url, pedido) {
  return caches.open(CACHE)
    .then(cache => cache.match(url))
    .then(copia => copia || fetch(url, { cache: "no-cache" }));
}

// Lo no precargado: red, y si falla, la copia que se guardó antes en la caché de esta versión
// Las navegaciones revalidan con el servidor (no-cache) para no traer una copia de la caché HTTP de Pages
function redConRespaldo(pedido, event) {
  const red = pedido.mode === "navigate" ? new Request(pedido, { cache: "no-cache" }) : pedido;
  return fetch(red).then(res => {
    event.waitUntil(guardar(pedido, res));
    return res;
  }, () => caches.open(CACHE)
    .then(cache => cache.match(pedido, { ignoreSearch: true }))
    // Sin copia, la página ve el mismo error de red que vería sin service worker
    .then(copia => copia || Response.error()));
}

// Guarda una copia solo de respuestas completas y del propio origen, y solo si la caché de esta versión
// sigue existiendo: la versión nueva la borra al activarse, y una respuesta que llega tarde no debe recrearla.
// (Se mira la caché y no self.serviceWorker porque no todos los navegadores lo tienen, y scriptURL es igual en
// todas las versiones.)
function guardar(pedido, respuesta) {
  if (!respuesta.ok || respuesta.type !== "basic") return Promise.resolve();
  const copia = respuesta.clone();
  return caches.has(CACHE).then(sigue => sigue && caches.open(CACHE).then(cache => cache.put(pedido, copia)));
}
