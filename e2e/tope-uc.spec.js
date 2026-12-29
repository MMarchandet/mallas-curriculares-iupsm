// Tope de 21 UC por semestre en la interfaz: mensaje del mínimo de semestres, aviso del simulador
// y del contador de materias en curso. El cálculo se prueba en test/plan.test.js.
"use strict";
const { test, expect } = require("./vigilancia.js");

test.beforeEach(async ({ page }) => {
  await page.goto("index.html#/mnt");
  await expect(page.locator("#app")).toBeVisible();
});

test("desde cero el mínimo de semestres sale de las UC y explica el tope", async ({ page }) => {
  // La cadena de prelaciones de Mantenimiento da 7 semestres, pero 184 UC a 21 por semestre son 9.
  await expect(page.locator("#critTxt")).toContainText("Mínimo 9 semestres para terminar: te faltan 184 UC y el máximo es 21 por semestre.");
  await expect(page.locator("#critTxt")).toContainText("Ruta crítica: 7 semestres");
});

test("el simulador avisa al pasar de 21 UC", async ({ page }) => {
  await page.locator("#sim summary").click();
  const casillas = page.locator("#simList input");
  const n = await casillas.count();
  for (let i = 0; i < n; i++) await casillas.nth(i).check();
  const uc = await page.evaluate(() => Plan.available(idx, passed).reduce((t, c) => t + byCode[c].data.uc, 0));
  expect(uc).toBeGreaterThan(21);
  await expect(page.locator("#simTot")).toContainText(`Pasas el máximo de 21 UC por semestre (llevas ${uc}).`);
  // Al bajar a 21 UC o menos el aviso desaparece
  for (let i = 0; i < n; i++) await casillas.nth(i).uncheck();
  await expect(page.locator("#simTot")).not.toContainText("Pasas el máximo");
});

test("el contador en curso avisa al pasar de 21 UC", async ({ page }) => {
  await expect(page.locator("#cuCount")).not.toHaveClass(/excede/);
  await page.evaluate(() => {
    const cursando = Plan.available(idx, passed);
    localStorage.setItem("iupsm-extra-mnt", JSON.stringify({ cursando, notas: {}, electivas: {} }));
  });
  await page.reload();
  await expect(page.locator("#cuCount")).toHaveClass(/excede/);
  await expect(page.locator("#cuCount")).toContainText(/cursando · (2[2-9]|[3-9]\d) UC · pasas el máximo de 21/);
});
