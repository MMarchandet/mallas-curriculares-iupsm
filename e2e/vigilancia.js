// `test` con vigilancia automática de cada prueba: errores de consola, excepciones sin capturar,
// peticiones fallidas y respuestas 4xx/5xx. Todas las pruebas terminan comprobando que no hubo ninguno.
// Una prueba que provoca un fallo a propósito lo excluye con test.use({ urlEsperadaQueFalla: /patrón/ }).
"use strict";
const { test: base, expect } = require("@playwright/test");

const test = base.extend({
  urlEsperadaQueFalla: [null, { option: true }],
  vigilancia: [async ({ page, urlEsperadaQueFalla }, use) => {
    const problemas = [];
    const esperada = url => !!urlEsperadaQueFalla && urlEsperadaQueFalla.test(url);
    page.on("console", msg => {
      // "Failed to load resource" lleva la URL del recurso en location()
      if (msg.type() === "error" && !esperada(msg.location().url)) problemas.push(`consola: ${msg.text()} (${msg.location().url})`);
    });
    page.on("pageerror", err => problemas.push(`excepción: ${err.message}`));
    page.on("requestfailed", req => {
      if (!esperada(req.url())) problemas.push(`petición fallida: ${req.url()} (${req.failure()?.errorText})`);
    });
    page.on("response", res => { if (res.status() >= 400 && !esperada(res.url())) problemas.push(`HTTP ${res.status()}: ${res.url()}`); });
    await use(problemas);
    expect(problemas, "la página no debe registrar errores ni peticiones fallidas").toEqual([]);
  }, { auto: true }],
});

module.exports = { test, expect };
