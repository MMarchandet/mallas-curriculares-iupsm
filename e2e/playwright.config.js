// Configuración de Playwright: las mismas pruebas en dos proyectos.
// - file: abre index.html directamente por file://, como al hacer doble clic.
// - http: sirve el sitio con serve.js bajo la subruta de GitHub Pages.
// Usa el Chrome instalado en el sistema (channel "chrome"), así no se descargan navegadores.
"use strict";
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { defineConfig } = require("@playwright/test");

// Puerto propio por variable de entorno para no chocar con otra corrida en la misma máquina
const PUERTO = Number(process.env.E2E_PORT) || 4173;
const URL_HTTP = `http://127.0.0.1:${PUERTO}/mallas-curriculares-iupsm/`;
// Carpeta raíz del repositorio como URL file:// (con barra final para resolver "index.html")
const URL_FILE = pathToFileURL(path.resolve(__dirname, "..")).href + "/";

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: "*.spec.js",
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  use: {
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "file", use: { baseURL: URL_FILE } },
    { name: "http", use: { baseURL: URL_HTTP } },
  ],
  webServer: {
    command: `node serve.js ${PUERTO}`,
    cwd: __dirname,
    // Permite simular una versión nueva de sw.js o su salida de emergencia con cookies (ver serve.js y pwa.spec.js)
    env: { E2E_SW_COOKIES: "1" },
    url: URL_HTTP,
    // Nunca se reutiliza un servidor ajeno: en ese puerto podría estar sirviendo otra copia del repo
    reuseExistingServer: false,
    timeout: 15000,
  },
});
