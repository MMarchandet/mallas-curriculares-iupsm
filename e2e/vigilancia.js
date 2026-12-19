// Fixture compartida de las pruebas E2E: vigila cada prueba y falla si hubo errores de consola,
// excepciones sin capturar, peticiones fallidas o respuestas 4xx/5xx.
// Es automática: basta con importar `test` y `expect` de aquí en lugar de @playwright/test.
"use strict";
const { test: base, expect } = require("@playwright/test");

const test = base.extend({
  vigilancia: [async ({ page }, use) => {
    const problemas = [];
    page.on("console", msg => { if (msg.type() === "error") problemas.push(`consola: ${msg.text()}`); });
    page.on("pageerror", err => problemas.push(`excepción: ${err.message}`));
    page.on("requestfailed", req => problemas.push(`petición fallida: ${req.url()} (${req.failure()?.errorText})`));
    page.on("response", res => { if (res.status() >= 400) problemas.push(`HTTP ${res.status()}: ${res.url()}`); });
    await use(problemas);
    expect(problemas, "la página no debe registrar errores ni peticiones fallidas").toEqual([]);
  }, { auto: true }],
});

module.exports = { test, expect };
