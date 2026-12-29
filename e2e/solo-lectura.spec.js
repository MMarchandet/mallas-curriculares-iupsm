// Abrir un enlace compartido (#/<id>/c/<datos>) con progreso propio guardado: se ve el progreso ajeno en
// el tablero y en la lista con su banda, ningún clic ni acción cambia localStorage (se compara completo)
// y "Volver a mi progreso" restaura el propio. Un enlace dañado avisa con el motivo y abre el propio.
// Solo comprueba el cableado: la decodificación y su depuración se prueban en test/share-codec.test.js.
"use strict";
const { test, expect } = require("./vigilancia.js");

// Progreso propio de Civil: semestre I aprobado con una nota y una materia del II en curso; más
// preferencias guardadas, para comprobar que nada de localStorage cambia.
async function guardarPropio(page){
  await page.goto("index.html#/");
  return page.evaluate(() => {
    const C = CAREERS.civ, sem1 = C.sem[0].map(cu => cu.c);
    const cursando = C.sem[1].find(cu => cu.p.every(p => sem1.includes(p)) && !cu.px && !(cu.co || []).length).c;
    localStorage.setItem("iupsm-passed-civ", JSON.stringify(sem1));
    localStorage.setItem("iupsm-extra-civ", JSON.stringify({cursando: [cursando], notas: {[sem1[0]]: 17}, electivas: {}}));
    localStorage.setItem("iupsm-passed-sis", JSON.stringify([CAREERS.sis.sem[0][0].c]));
    return {sem1, cursando};
  });
}

// Enlace ajeno de Civil: semestres I y II aprobados y lo que se pueda cursar del III (las 2 primeras)
const enlaceAjeno = (page, nombre) => page.evaluate(nombre => {
  const C = CAREERS.civ, idx = Rules.buildIndex(C), aprobadas = new Set();
  Rules.approveMany(idx, aprobadas, C.sem[0].concat(C.sem[1]).map(cu => cu.c));
  const cursando = Rules.availableNow(C, idx, aprobadas).slice(0, 2);
  const r = Compartir.codificar(C, {aprobadas, cursando}, nombre);
  return {hash: Router.format("civ", {compartido: r.texto}), aprobadas: [...aprobadas], cursando};
}, nombre);

const almacen = page => page.evaluate(() => Object.fromEntries(
  Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));

// Estado visible de cada tarjeta del tablero
const estadosTablero = page => page.evaluate(() => Object.fromEntries(
  [...document.querySelectorAll("#board .card")].map(el =>
    [el.dataset.code, el.classList.contains("passed") ? "aprobada" : el.classList.contains("cursando") ? "cursando" : "pendiente"])));

const avisoSoloLectura = page => expect(page.locator("#toast")).toContainText("Estás viendo un progreso compartido");

test("tablero: se ve el progreso ajeno, nada cambia localStorage y «Volver a mi progreso» restaura el propio", async ({ page }) => {
  const propio = await guardarPropio(page);
  // El nombre lleva caracteres de HTML: debe verse tal cual (textContent), sin interpretarse
  const ajeno = await enlaceAjeno(page, 'Ana & "Bea" <i>x</i>');
  const antes = await almacen(page);

  await page.goto("index.html" + ajeno.hash);
  const banda = page.locator("#banda");
  await expect(banda).toBeVisible();
  await expect(banda).toContainText('Estás viendo el progreso de Ana & "Bea" ix/i');
  await expect(banda.locator("i")).toHaveCount(0);
  await expect(page.locator("#shareBtn")).toBeHidden();
  await expect(page.locator("#tMat")).toHaveText(String(ajeno.aprobadas.length));
  await expect(page.locator("#tIdx")).toHaveText("—"); // las notas propias no se mezclan
  const est = await estadosTablero(page);
  for (const c of ajeno.aprobadas) expect(est[c]).toBe("aprobada");
  for (const c of ajeno.cursando) expect(est[c]).toBe("cursando");
  expect(Object.values(est).filter(v => v === "aprobada")).toHaveLength(ajeno.aprobadas.length);

  // Clics y acciones de registro: avisan y no cambian nada
  const primera = ajeno.aprobadas[0], otra = await page.evaluate(() => CAREERS.civ.sem[2][0].c);
  const card = c => page.locator(`#board .card[data-code="${c}"]`);
  await card(primera).click();
  await expect(page.locator("#acts")).toBeVisible();
  await page.locator('#acts [data-st="pendiente"]').click();
  await avisoSoloLectura(page);
  await expect(card(primera)).toHaveClass(/passed/);
  await page.locator('#acts [data-st="cursando"]').click();
  await page.locator("#actNota").fill("18");
  await page.locator("#acts form[data-f=nota] button").click();
  await expect(card(primera).locator(".badge.nota")).toHaveCount(0);
  await card(otra).locator(".passbtn").click();
  await avisoSoloLectura(page);
  await page.locator("#board .sembtn").first().click();
  await page.locator("#board .sembtn").nth(3).click();
  await page.locator("#tReset").click();
  await expect(page.locator("#modal")).toBeHidden();
  await page.locator("#critBtn").click();
  expect(await estadosTablero(page)).toEqual(est);
  await expect(page.locator("#tMat")).toHaveText(String(ajeno.aprobadas.length));
  expect(await almacen(page)).toEqual(antes);

  // Volver a mi progreso
  await banda.locator("button", { hasText: "Volver a mi progreso" }).click();
  await expect(page).toHaveURL(/#\/civ$/);
  await expect(banda).toBeHidden();
  await expect(page.locator("#shareBtn")).toBeVisible();
  await expect(page.locator("#tMat")).toHaveText(String(propio.sem1.length));
  await expect(page.locator("#tIdx")).toHaveText("17.00");
  await expect(card(propio.cursando)).toHaveClass(/cursando/);
  expect(await almacen(page)).toEqual(antes);

  // Ya en el propio, las acciones vuelven a guardar
  await card(propio.cursando).locator(".passbtn").click();
  await expect(card(propio.cursando)).toHaveClass(/passed/);
  await expect.poll(async () => (await almacen(page))["iupsm-passed-civ"]).not.toBe(antes["iupsm-passed-civ"]);
});

test("lista (390 px): filas con el progreso ajeno, sin guardar nada, y lo descartado del enlace se informa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guardarPropio(page);
  // Un enlace sin nombre que trae aprobada una materia del semestre III sin sus prelaciones
  const datos = await page.evaluate(() => {
    const C = CAREERS.civ, libre = C.sem[0][0].c, sin = C.sem[2].find(cu => cu.p.length);
    const r = Compartir.codificar(C, {aprobadas: [libre, sin.c], cursando: []}, "");
    return {hash: Router.format("civ", {compartido: r.texto}), libre, sin: sin.c, nombreSin: sin.n};
  });
  const antes = await almacen(page);

  await page.goto("index.html" + datos.hash);
  await expect(page.locator("#lista")).toBeVisible();
  await expect(page.locator("#banda")).toContainText("Estás viendo el progreso de otra persona");
  await expect(page.locator("#toast")).toContainText("no cuadran con la malla");
  await expect(page.locator("#toast")).toContainText(datos.nombreSin);
  const fila = c => page.locator(`#lista .lmain[data-code="${c}"]`);
  await expect(fila(datos.libre)).toHaveClass(/aprobada/);
  await expect(fila(datos.sin)).not.toHaveClass(/aprobada/);
  await expect(page.locator("#tMat")).toHaveText("1");
  const ancho = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
  expect(ancho).toBeLessThanOrEqual(390);

  await fila(datos.libre).click();
  await page.locator('#acts [data-st="pendiente"]').click();
  await avisoSoloLectura(page);
  await expect(fila(datos.libre)).toHaveClass(/aprobada/);
  await page.locator("#lista .lsem").first().locator(".lsembtn").click();
  await expect(fila(datos.libre)).toHaveClass(/aprobada/);
  await expect(page.locator("#tMat")).toHaveText("1");
  expect(await almacen(page)).toEqual(antes);
});

test("un enlace dañado avisa con el motivo y abre la carrera propia sin tocar nada", async ({ page }) => {
  const propio = await guardarPropio(page);
  const antes = await almacen(page);
  await page.goto("index.html#/civ/c/1esto.no.vale");
  const banda = page.locator("#banda");
  await expect(banda).toBeVisible();
  await expect(banda).toHaveAttribute("role", "alert");
  await expect(banda).toContainText("No se pudo abrir el enlace compartido");
  await expect(banda).toContainText(await page.evaluate(() => Compartir.ERRORES.formato));
  await expect(page).toHaveURL(/#\/civ$/);
  await expect(page.locator("#tMat")).toHaveText(String(propio.sem1.length));
  await expect(page.locator("#shareBtn")).toBeVisible();

  // Un enlace de otra carrera se rechaza con su motivo
  const deSistemas = await page.evaluate(() => Compartir.codificar(CAREERS.sis, {aprobadas: [], cursando: []}).texto);
  await page.goto("index.html#/civ/c/" + deSistemas);
  await expect(banda).toContainText(await page.evaluate(() => Compartir.ERRORES.longitud + "|" + Compartir.ERRORES.carrera)
    .then(t => new RegExp(t.split("|").map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"))));
  await banda.locator("button", { hasText: "Cerrar aviso" }).click();
  await expect(banda).toBeHidden();
  expect(await almacen(page)).toEqual(antes);
});

test("un enlace cortado: sin nombre y con aviso si las materias llegaron, o pide reenviarlo si no", async ({ page }) => {
  const propio = await guardarPropio(page);
  const antes = await almacen(page);
  const ajeno = await enlaceAjeno(page, "Ana Pérez");
  const banda = page.locator("#banda");

  // Cortado en el nombre: se ve el progreso ajeno, sin el nombre a medias y con el aviso
  await page.goto("index.html" + ajeno.hash.slice(0, -4));
  await expect(banda).toHaveAttribute("role", "status");
  await expect(banda.locator("b")).toHaveText("otra persona");
  await expect(banda.locator(".bandaAviso")).toHaveText("⚠ El enlace llegó cortado y el nombre no se pudo leer completo. Las materias sí llegaron bien. Si quieres ver el nombre, pide que te lo reenvíen.");
  await expect(page.locator("#tMat")).toHaveText(String(ajeno.aprobadas.length));
  expect(await page.evaluate(() => soloLectura)).toBe(true);

  // Cortado en las materias: se pide reenviarlo y se abre el progreso propio
  const datos = ajeno.hash.split("/c/")[1];
  await page.goto("index.html#/civ/c/" + datos.slice(0, 10));
  await expect(banda).toHaveAttribute("role", "alert");
  await expect(banda.locator("b")).toHaveText("Este enlace llegó cortado.");
  await expect(banda).toContainText("Pídele a quien te lo mandó que lo vuelva a enviar. Mientras tanto se muestra tu propio progreso.");
  await expect(banda).not.toContainText("No se pudo abrir");
  await expect(page).toHaveURL(/#\/civ$/);
  await expect(page.locator("#tMat")).toHaveText(String(propio.sem1.length));
  expect(await almacen(page)).toEqual(antes);
});

test("Atrás/Adelante, recarga y salida por el menú: el modo solo lectura entra y sale sin tocar localStorage", async ({ page }) => {
  const propio = await guardarPropio(page);
  const ajeno = await enlaceAjeno(page, "Luis");
  const antes = await almacen(page);
  const banda = page.locator("#banda");
  const soloLectura = () => page.evaluate(() => soloLectura);
  const enPropio = async () => {
    await expect(banda).toBeHidden();
    await expect(page.locator("#shareBtn")).toBeVisible();
    await expect(page.locator("#tMat")).toHaveText(String(propio.sem1.length));
    await expect(page.locator("#tIdx")).toHaveText("17.00");
    expect(await soloLectura()).toBe(false);
  };
  const enAjeno = async () => {
    await expect(banda).toContainText("Estás viendo el progreso de Luis");
    await expect(page.locator("#tMat")).toHaveText(String(ajeno.aprobadas.length));
    expect(await soloLectura()).toBe(true);
  };

  await page.goto("index.html#/civ");
  await enPropio();
  await page.goto("index.html" + ajeno.hash);
  await enAjeno();
  await page.goBack();
  await expect(page).toHaveURL(/#\/civ$/);
  await enPropio();
  await page.goForward();
  await expect(page).toHaveURL(/#\/civ\/c\//);
  await enAjeno();
  await page.reload();
  await enAjeno();
  expect(await almacen(page)).toEqual(antes);

  // Salida por el menú: sin modo solo lectura, el menú muestra el avance propio y la carrera el propio
  await page.locator("#backBtn").click();
  await expect(page.locator("#menu")).toBeVisible();
  expect(await soloLectura()).toBe(false);
  expect(await page.evaluate(() => passed.size)).toBe(0); // el progreso ajeno se soltó
  await expect(page.locator("#menuGrid .career", { hasText: "Ingeniería Civil" })).toContainText(`${propio.sem1.length} materias aprobadas`);
  await page.locator("#menuGrid .career", { hasText: "Ingeniería Civil" }).click();
  await enPropio();
  expect(await almacen(page)).toEqual(antes);
});
