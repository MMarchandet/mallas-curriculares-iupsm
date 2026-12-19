// Uso sin conexión (sw.js y js/pwa.js) en un navegador real.
// - http: el service worker toma el control, la app abre una carrera sin red, y una versión nueva
//   de sw.js muestra el aviso "Hay una versión nueva · Recargar" y al pulsarlo se usa la caché nueva;
//   la salida de emergencia (EMERGENCIA = true) deja la página sin service worker ni cachés.
// - file: no se registra ningún service worker y no hay errores.
// No prueba la espera de 3 s de la red lenta ni la caché HTTP de GitHub Pages; la lista de precarga
// la comprueba test/sw.test.js.
"use strict";
const { test, expect } = require("./vigilancia.js");

// La sonda pide un archivo que no existe: con red respondería 404 y sin red debe fallar
test.use({ urlEsperadaQueFalla: /sonda-sin-red/ });

const soloHttp = info => test.skip(info.project.name !== "http", "los service workers solo existen por http(s)");

// Espera a que el service worker esté activo y controle la página (sw.js reclama los clientes al activarse)
async function esperarControl(page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

function cachesPropias(page) {
  return page.evaluate(async () => (await caches.keys()).filter(n => n.startsWith("mallas-")).sort());
}

test("sin conexión, al recargar la app abre la carrera y permite cambiar a otra", async ({ page, context }, info) => {
  soloHttp(info);
  await page.goto("index.html#/sis");
  await esperarControl(page);

  await context.setOffline(true);
  // Comprueba que el corte de red alcanza también al service worker (si no, la prueba no probaría nada)
  const sonda = await page.evaluate(() => fetch("sonda-sin-red.txt").then(r => `HTTP ${r.status}`, () => "sin red"));
  expect(sonda).toBe("sin red");

  await page.reload();
  await expect(page.locator("#app")).toBeVisible();
  const materias = await page.evaluate(() => CAREERS.sis.sem.flat().length);
  await expect(page.locator("#board .card")).toHaveCount(materias);

  await page.locator("#backBtn").click();
  await page.locator("#menuGrid .career", { hasText: "Ingeniería Civil" }).click();
  await expect(page).toHaveURL(/#\/civ$/);
  await expect(page.locator("#hTitle")).toHaveText(/Ingeniería Civil/);
  await expect(page.locator("#board .card").first()).toBeVisible();
});

test("una versión nueva de sw.js muestra el aviso y Recargar pasa a la caché nueva", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  const usarVersion = valor => context.addCookies([{ name: "e2e-sw-version", value: valor, url: baseURL }]);
  await usarVersion("vieja");
  await page.goto("index.html#/sis");
  await esperarControl(page);
  expect(await cachesPropias(page)).toEqual(["mallas-vieja"]);

  // Simula un despliegue: el servidor entrega sw.js con otra VERSION y se busca la actualización
  await usarVersion("nueva");
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  const aviso = page.locator("#toast");
  await expect(aviso).toContainText("Hay una versión nueva");
  // Mientras no se pulse, la página sigue con la versión vieja
  expect(await cachesPropias(page)).toEqual(["mallas-nueva", "mallas-vieja"]);

  let cargas = 0;
  page.on("load", () => cargas++);
  await aviso.getByRole("button", { name: "Recargar" }).click();
  await expect.poll(() => cargas).toBe(1);
  await page.waitForLoadState();
  await expect(page.locator("#board .card").first()).toBeVisible();
  await expect.poll(() => cachesPropias(page)).toEqual(["mallas-nueva"]);
  const precargada = await page.evaluate(async () => !!(await (await caches.open("mallas-nueva")).match("index.html")));
  expect(precargada).toBe(true);
  await expect(aviso).not.toContainText("Hay una versión nueva");
  expect(cargas, "se recarga una sola vez").toBe(1);
});

test("la salida de emergencia borra las cachés, quita el service worker y recarga sin aviso", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  await page.goto("index.html#/sis");
  await esperarControl(page);
  expect(await cachesPropias(page)).toEqual(["mallas-dev"]);

  let cargas = 0;
  page.on("load", () => cargas++);
  await context.addCookies([{ name: "e2e-sw-emergencia", value: "1", url: baseURL }]);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());

  await expect.poll(() => cargas).toBe(1);
  await page.waitForLoadState();
  await expect(page.locator("#board .card").first()).toBeVisible();
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  expect(await cachesPropias(page)).toEqual([]);
  // js/pwa.js vuelve a registrar sw.js (aún de emergencia): se instala, se desregistra y no recarga otra vez
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await expect(page.locator("#toast")).not.toContainText("Hay una versión nueva");
  expect(cargas, "se recarga una sola vez").toBe(1);
});

test("por file:// no se registra ningún service worker y no hay errores", async ({ page, context }, info) => {
  test.skip(info.project.name !== "file", "solo aplica a file://");
  // Cuenta las llamadas a register, si el navegador expone la API en file://
  await page.addInitScript(() => {
    window.__registros = 0;
    const sw = navigator.serviceWorker;
    if (sw) {
      const original = sw.register.bind(sw);
      sw.register = (...args) => { window.__registros++; return original(...args); };
    }
  });
  await page.goto("index.html#/sis");
  await expect(page.locator("#board .card").first()).toBeVisible();
  await page.waitForFunction(() => document.readyState === "complete");
  expect(await page.evaluate(() => window.__registros)).toBe(0);
  expect(context.serviceWorkers()).toEqual([]);
});
