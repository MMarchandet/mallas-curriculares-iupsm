// Uso sin conexión (sw.js y js/pwa.js) en un navegador real.
// - http: el service worker toma el control, la app abre una carrera sin red, y una versión nueva
//   de sw.js muestra el aviso "Hay una versión nueva · Recargar" y al pulsarlo se usa la caché nueva;
//   con red lenta tras un despliegue la página nunca mezcla archivos de dos versiones;
//   la salida de emergencia (EMERGENCIA = true) deja la página sin service worker ni cachés.
// - file: no se registra ningún service worker y no hay errores.
// No prueba la caché HTTP de GitHub Pages; la lista de precarga la comprueba test/sw.test.js.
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
  return page.evaluate(async () => (await caches.keys()).filter(n => n.startsWith("mallas-iupsm-")).sort());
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
  expect(await cachesPropias(page)).toEqual(["mallas-iupsm-vieja"]);
  // Caché de otro sitio del mismo origen (usuario.github.io/otro-sitio) con un nombre parecido: no se toca
  await page.evaluate(() => caches.open("mallas-otro-sitio"));

  // Simula un despliegue: el servidor entrega sw.js con otra VERSION y se busca la actualización
  await usarVersion("nueva");
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  const aviso = page.locator("#toast");
  await expect(aviso).toContainText("Hay una versión nueva");
  // Mientras no se pulse, la página sigue con la versión vieja
  expect(await cachesPropias(page)).toEqual(["mallas-iupsm-nueva", "mallas-iupsm-vieja"]);

  let cargas = 0;
  page.on("load", () => cargas++);
  await aviso.getByRole("button", { name: "Recargar" }).click();
  await expect.poll(() => cargas).toBe(1);
  await page.waitForLoadState();
  await expect(page.locator("#board .card").first()).toBeVisible();
  await expect.poll(() => cachesPropias(page)).toEqual(["mallas-iupsm-nueva"]);
  const precargada = await page.evaluate(async () => !!(await (await caches.open("mallas-iupsm-nueva")).match("index.html")));
  expect(precargada).toBe(true);
  await expect(aviso).not.toContainText("Hay una versión nueva");
  expect(cargas, "se recarga una sola vez").toBe(1);
  expect(await page.evaluate(() => caches.has("mallas-otro-sitio")), "no borra cachés ajenas").toBe(true);
});

test("el aviso de versión nueva vuelve si otro aviso lo tapa, se puede posponer con Más tarde y vuelve con una versión más nueva", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  const usarVersion = valor => context.addCookies([{ name: "e2e-sw-version", value: valor, url: baseURL }]);
  await usarVersion("vieja");
  await page.goto("index.html#/sis");
  await esperarControl(page);
  await usarVersion("nueva");
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  const aviso = page.locator("#toast");
  await expect(aviso).toContainText("Hay una versión nueva");

  // Otro aviso lo reemplaza; cuando ese se cierra solo, vuelve el de versión nueva
  await page.evaluate(() => toast("Otro aviso", ""));
  await expect(aviso).toContainText("Otro aviso");
  await expect(aviso).toContainText("Hay una versión nueva", { timeout: 15000 });
  await expect(aviso).toHaveClass(/show/);

  // "Más tarde" lo cierra y no vuelve aunque otro aviso se abra y se cierre
  await aviso.getByRole("button", { name: "Más tarde" }).click();
  await expect(aviso).not.toHaveClass(/show/);
  await page.evaluate(() => toast("Otro aviso", ""));
  await expect(aviso).toHaveClass(/show/);
  await expect(aviso).not.toHaveClass(/show/, { timeout: 15000 });
  await expect(aviso).toContainText("Otro aviso");

  // Una versión todavía más nueva en la misma carga vuelve a avisar, aunque se pospuso la anterior
  await usarVersion("mas-nueva");
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await expect(aviso).toContainText("Hay una versión nueva");
  await expect(aviso).toHaveClass(/show/);
  await page.evaluate(() => toast("Otro aviso", ""));
  await expect(aviso).toContainText("Hay una versión nueva", { timeout: 15000 });
});

test("Recargar recarga igual si la versión que esperaba no llega a activarse", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  const usarVersion = valor => context.addCookies([{ name: "e2e-sw-version", value: valor, url: baseURL }]);
  await usarVersion("vieja");
  await page.goto("index.html#/sis");
  await esperarControl(page);
  await usarVersion("nueva");
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  const aviso = page.locator("#toast");
  await expect(aviso).toContainText("Hay una versión nueva");

  // Simula que el mensaje no llega: no habrá controllerchange
  await page.evaluate(() => { ServiceWorker.prototype.postMessage = () => {}; });
  let cargas = 0;
  page.on("load", () => cargas++);
  await aviso.getByRole("button", { name: "Recargar" }).click();
  await expect.poll(() => cargas, { timeout: 10000 }).toBe(1);
  await page.waitForLoadState();
  await expect(page.locator("#board .card").first()).toBeVisible();
  expect(await cachesPropias(page)).toEqual(["mallas-iupsm-nueva", "mallas-iupsm-vieja"]);
});

test("la salida de emergencia borra las cachés, quita el service worker y recarga sin aviso", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  await page.goto("index.html#/sis");
  await esperarControl(page);
  expect(await cachesPropias(page)).toEqual(["mallas-iupsm-dev"]);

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

// Versiones que ejecuta la página: la del HTML y la de cada script (serve.js las marca según e2e-sw-version)
function versionesEjecutadas(page) {
  return page.evaluate(() => {
    const scripts = document.querySelectorAll("script[src]").length;
    const js = Object.values(window.__e2eVersiones || {});
    const html = document.querySelector('meta[name="e2e-version"]')?.content;
    return { versiones: [...new Set([html, ...js])].sort(), scriptsMarcados: js.length === scripts };
  });
}

test("con red lenta tras un despliegue la página ejecuta una sola versión, antes y después de Recargar, con y sin conexión", async ({ page, context, baseURL }, info) => {
  soloHttp(info);
  test.slow(); // la versión nueva tarda en instalarse: un script suyo llega con retraso
  const cookie = (name, value) => context.addCookies([{ name, value, url: baseURL }]);
  const unaVersion = v => ({ versiones: [v], scriptsMarcados: true });

  await cookie("e2e-sw-version", "uno");
  await page.goto("index.html#/sis");
  await esperarControl(page);
  await page.reload();
  expect(await versionesEjecutadas(page)).toEqual(unaVersion("uno"));

  // Despliegue de la versión "dos" con js/toast.js lento: la página abierta sigue entera en "uno"
  await cookie("e2e-sw-version", "dos");
  await cookie("e2e-lento", "toast");
  await page.reload();
  await expect(page.locator("#board .card").first()).toBeVisible();
  expect(await versionesEjecutadas(page)).toEqual(unaVersion("uno"));
  // El aviso llega cuando termina la precarga de "dos", que espera al script lento
  await expect(page.locator("#toast")).toContainText("Hay una versión nueva", { timeout: 20000 });

  // Sin conexión, antes de Recargar: sigue entera en "uno"
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#board .card").first()).toBeVisible();
  expect(await versionesEjecutadas(page)).toEqual(unaVersion("uno"));

  // Con conexión, Recargar pasa entera a "dos"
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator("#toast")).toContainText("Hay una versión nueva");
  await page.locator("#toast").getByRole("button", { name: "Recargar" }).click();
  await expect.poll(() => versionesEjecutadas(page).catch(() => null)).toEqual(unaVersion("dos"));

  // Sin conexión, después de Recargar: sigue entera en "dos"
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#board .card").first()).toBeVisible();
  expect(await versionesEjecutadas(page)).toEqual(unaVersion("dos"));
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
