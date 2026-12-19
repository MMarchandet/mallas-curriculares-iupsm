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
  fs.stat(archivo, (err, info) => {
    if (err || !info.isFile()) return responder404(res);
    const tipo = MIME[path.extname(archivo).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": tipo, "Content-Length": info.size, "Cache-Control": "no-store" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(archivo).pipe(res);
  });
});

const puerto = Number(process.argv[2]) || 4173;
servidor.listen(puerto, "127.0.0.1", () => {
  console.log(`Sirviendo ${RAIZ} en http://127.0.0.1:${puerto}${BASE}`);
});
