// Servidor estático mínimo para las pruebas E2E (solo módulos de Node, sin dependencias).
// Imita GitHub Pages: sirve el sitio bajo /mallas-curriculares-iupsm/ y solo lo que publica
// .github/workflows/ci.yml (index.html, manifest.webmanifest, sw.js, css/, js/, img/); todo lo demás responde 404.
// Uso: node serve.js [puerto]   (por defecto 4173)
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const BASE = "/mallas-curriculares-iupsm/";
const RAIZ = path.resolve(__dirname, "..");
// Lo mismo que copia el paso "Preparar sitio" de ci.yml
const PUBLICADO = ["index.html", "manifest.webmanifest", "sw.js", "css", "js", "img"];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

// Traduce la ruta pedida a un archivo publicado, o null si no corresponde a ninguno
function resolverArchivo(pathname) {
  if (!pathname.startsWith(BASE)) return null;
  let relativa;
  try { relativa = decodeURIComponent(pathname.slice(BASE.length)); } catch (e) { return null; }
  if (relativa === "") relativa = "index.html";
  const archivo = path.resolve(RAIZ, relativa);
  const primerSegmento = path.relative(RAIZ, archivo).split(path.sep)[0];
  if (!PUBLICADO.includes(primerSegmento)) return null; // también descarta "..", rutas absolutas y lo no publicado
  return archivo;
}

// Solo para pruebas (playwright.config.js pone E2E_SW_COOKIES=1), para simular despliegues sin tocar archivos:
// - la cookie e2e-sw-version=<v> reemplaza la VERSION de sw.js, como hace el despliegue con el SHA, y marca
//   cada archivo con esa versión: index.html con <meta name="e2e-version"> y cada js/*.js con
//   window.__e2eVersiones["js/<archivo>"], para comprobar que la página ejecuta una sola versión;
// - la cookie e2e-sw-emergencia=1 publica la salida de emergencia (EMERGENCIA = true);
// - la cookie e2e-lento=<archivo de js/ sin .js> retrasa ese archivo RETRASO_LENTO_MS (red lenta).
// Las cookies son de cada contexto del navegador, así que dos pruebas en paralelo no se pisan.
const SW_POR_COOKIE = process.env.E2E_SW_COOKIES === "1";
const ARCHIVO_SW = path.join(RAIZ, "sw.js");
const ARCHIVO_INDEX = path.join(RAIZ, "index.html");
const CARPETA_JS = path.join(RAIZ, "js");
const RETRASO_LENTO_MS = 4500;

function cookie(req, nombre) {
  const m = new RegExp(`(?:^|;\\s*)${nombre}=([A-Za-z0-9_-]+)`).exec(req.headers.cookie || "");
  return m ? m[1] : null;
}

// Devuelve cómo cambiar el archivo según las cookies, o null si se sirve tal cual
function cambiosDePrueba(req, archivo) {
  const version = cookie(req, "e2e-sw-version");
  const emergencia = cookie(req, "e2e-sw-emergencia") === "1";
  if (archivo === ARCHIVO_SW && (version || emergencia)) {
    return texto => {
      if (version) texto = texto.replace(/^const VERSION = "dev";(?=\r?$)/m, `const VERSION = "${version}";`);
      if (emergencia) texto = texto.replace(/^const EMERGENCIA = false;(?=\r?$)/m, "const EMERGENCIA = true;");
      return texto;
    };
  }
  if (!version) return null;
  if (archivo === ARCHIVO_INDEX) return texto => texto.replace("<head>", `<head>\n<meta name="e2e-version" content="${version}">`);
  if (path.dirname(archivo) === CARPETA_JS && archivo.endsWith(".js")) {
    const clave = "js/" + path.basename(archivo);
    return texto => `${texto}\n;(window.__e2eVersiones = window.__e2eVersiones || {})[${JSON.stringify(clave)}] = ${JSON.stringify(version)};\n`;
  }
  return null;
}

function retrasoDePrueba(req, archivo) {
  const lento = cookie(req, "e2e-lento");
  return lento && archivo === path.join(CARPETA_JS, lento + ".js") ? RETRASO_LENTO_MS : 0;
}

function responderCambiado(req, res, archivo, cambiar) {
  fs.readFile(archivo, "utf8", (err, texto) => {
    if (err) return responder404(res);
    const cuerpo = Buffer.from(cambiar(texto));
    const tipo = MIME[path.extname(archivo).toLowerCase()];
    res.writeHead(200, { "Content-Type": tipo, "Content-Length": cuerpo.length, "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : cuerpo);
  });
}

function responder404(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 · No encontrado");
}

const servidor = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  // Como Pages: la subruta sin barra final redirige a la que la lleva
  if (pathname === BASE.slice(0, -1)) {
    res.writeHead(301, { Location: BASE });
    return res.end();
  }
  const archivo = resolverArchivo(pathname);
  if (!archivo) return responder404(res);
  if (SW_POR_COOKIE) {
    const cambiar = cambiosDePrueba(req, archivo);
    const responder = () => cambiar ? responderCambiado(req, res, archivo, cambiar) : servirArchivo(req, res, archivo);
    return void setTimeout(responder, retrasoDePrueba(req, archivo));
  }
  servirArchivo(req, res, archivo);
});

function servirArchivo(req, res, archivo) {
  fs.stat(archivo, (err, info) => {
    if (err || !info.isFile()) return responder404(res);
    const tipo = MIME[path.extname(archivo).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": tipo, "Content-Length": info.size, "Cache-Control": "no-store" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(archivo).pipe(res);
  });
}

const puerto = Number(process.argv[2]) || 4173;
servidor.listen(puerto, "127.0.0.1", () => {
  console.log(`Sirviendo ${RAIZ} en http://127.0.0.1:${puerto}${BASE}`);
});
