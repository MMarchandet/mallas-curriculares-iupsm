// Prueba de humo: el sitio carga y navega en un navegador real, por file:// y por http bajo la subruta de Pages.
// Solo comprueba el cableado (scripts que cargan, menú, rutas con hash, historial).
// No prueba reglas de prelación, UC, notas ni importación: eso lo cubren los tests unitarios de test/.
"use strict";
// Cada prueba termina comprobando que no hubo errores ni peticiones fallidas (ver vigilancia.js).
const { test, expect } = require("./vigilancia.js");

test("el menú muestra las 8 carreras", async ({ page }) => {
  await page.goto("index.html");
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator("#menuGrid .career")).toHaveCount(8);
  await expect(page.locator("#app")).toBeHidden();
});

test("abrir Sistemas desde el menú muestra sus tarjetas y Atrás vuelve al menú", async ({ page }) => {
  await page.goto("index.html");
  await page.locator("#menuGrid .career", { hasText: "Ingeniería de Sistemas" }).click();

  await expect(page).toHaveURL(/#\/sis$/);
  await expect(page.locator("#app")).toBeVisible();
  const materias = await page.evaluate(() => CAREERS.sis.sem.flat().length);
  expect(materias).toBeGreaterThan(0);
  await expect(page.locator("#board .card")).toHaveCount(materias);
  await expect(page).toHaveTitle(/Ingeniería de Sistemas/);

  await page.goBack();
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator("#app")).toBeHidden();
  await expect(page.locator("#menuGrid .career")).toHaveCount(8);
});

test("el enlace directo #/sis abre la carrera", async ({ page }) => {
  await page.goto("index.html#/sis");
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#hTitle")).toHaveText(/Ingeniería de Sistemas/);
  await expect(page.locator("#board .card").first()).toBeVisible();
  await expect(page.locator("#menu")).toBeHidden();
});
