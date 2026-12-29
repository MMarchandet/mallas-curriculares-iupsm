// Vista de lista en un teléfono (390×844): layout sin scroll horizontal, acciones de registro desde las
// filas, coincidencia con el tablero al cambiar de vista y preferencia recordada tras recargar.
// Solo comprueba el cableado de la interfaz: las reglas (prelaciones, UC, notas) se prueban en test/.
"use strict";
const { test, expect } = require("./vigilancia.js");

test.use({ viewport: { width: 390, height: 844 } });

const fila = (page, code) => page.locator(`#lista .lmain[data-code="${code}"]`);
const semestre = (page, i) => page.locator("#lista .lsem").nth(i);

// Abre el semestre i del acordeón si está cerrado
async function abrirSemestre(page, i){
  const det = semestre(page, i);
  if (!(await det.evaluate(d => d.open))) await det.locator("summary").click();
  await expect(det).toHaveAttribute("open", "");
}

// Estado de cada materia leído de la lista (por clase de la fila) o del tablero (por clase de la tarjeta)
const estadosLista = page => page.evaluate(() => Object.fromEntries(
  [...document.querySelectorAll("#lista .lmain")].map(b =>
    [b.dataset.code, ["aprobada", "cursando", "disponible", "bloqueada"].find(st => b.classList.contains(st))])));
const estadosTablero = page => page.evaluate(() => Object.fromEntries(
  [...document.querySelectorAll("#board .card")].map(el => [el.dataset.code,
    el.classList.contains("passed") ? "aprobada" : el.classList.contains("cursando") ? "cursando"
      : el.classList.contains("avail") ? "disponible" : "bloqueada"])));

test.beforeEach(async ({ page }) => {
  await page.goto("index.html#/sis");
  await expect(page.locator("#app")).toBeVisible();
});

test("a 390 px abre la lista, sin tablero, sin flechas y sin scroll horizontal", async ({ page }) => {
  await expect(page.locator("#lista")).toBeVisible();
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".scroller")).toBeHidden();
  const materias = await page.evaluate(() => CAREERS.sis.sem.flat().length);
  await expect(page.locator("#lista .lmain")).toHaveCount(materias);
  await expect(page.locator("#lista .lsem")).toHaveCount(await page.evaluate(() => CAREERS.sis.sem.length));
  expect(await page.locator("#wires path").count()).toBe(0);
  const ancho = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
  expect(ancho).toBeLessThanOrEqual(390);
  // El aviso de la primera visita no menciona el botón ✓, que la lista no tiene
  await expect(page.locator("#onboarding")).toContainText("Aprobar semestre completo");
  await expect(page.locator("#onboarding")).not.toContainText("✓");
  // Sin nada aprobado, la primera materia está disponible y una del semestre II con prelación, bloqueada
  const [libre, conPrelacion] = await page.evaluate(() =>
    [CAREERS.sis.sem[0][0].c, CAREERS.sis.sem[1].find(cu => cu.p.length).c]);
  await expect(fila(page, libre)).toHaveClass(/disponible/);
  await expect(fila(page, libre).locator(".lest")).toHaveText(/Disponible/);
  await expect(fila(page, conPrelacion)).toHaveClass(/bloqueada/);
  await expect(fila(page, conPrelacion).locator(".lest")).toHaveText(/Bloqueada/);
  await expect(fila(page, libre).locator(".lpre")).toHaveText("P: S/P");

  // La nota propia de una materia (campo nt; Sistemas no tiene ninguna, Electrónica sí) también aparece
  await page.goto("index.html#/eln");
  await expect(page.locator("#hTitle")).toHaveText(/Electrónica/);
  const conNota = await page.evaluate(() => CAREERS.eln.sem.flat().find(cu => cu.nt));
  await expect(fila(page, conNota.c).locator(".lnt")).toHaveText(conNota.nt);
});

test("desde la lista se aprueba, se cursa, se pone nota y electiva, y el tablero coincide", async ({ page }) => {
  const datos = await page.evaluate(() => {
    const s = CAREERS.sis.sem;
    return {
      primera: s[0][0].c,
      sem1: s[0].map(cu => cu.c),
      // Del semestre II, una con prelaciones solo del semestre I (queda disponible al aprobarlo)
      cursar: s[1].find(cu => cu.p.length && !cu.px && !(cu.co || []).length).c,
      electiva: s.flat().find(cu => Registro.esElectiva(cu)).c,
      semElectiva: s.findIndex(m => m.some(cu => Registro.esElectiva(cu)))
    };
  });

  // Aprobar una materia y ponerle nota desde su panel
  await expect(fila(page, datos.primera)).toHaveAttribute("aria-expanded", "false");
  await fila(page, datos.primera).click();
  await expect(page.locator("#acts")).toBeVisible();
  await expect(fila(page, datos.primera)).toHaveAttribute("aria-expanded", "true");
  await expect(fila(page, datos.primera)).toHaveAttribute("aria-controls", "acts");
  await page.locator('#acts [data-st="aprobada"]').click();
  await expect(fila(page, datos.primera)).toHaveClass(/aprobada/);
  await expect(fila(page, datos.primera).locator(".lest")).toHaveText(/Aprobada/);
  await page.locator("#actNota").fill("15");
  await page.locator("#acts form[data-f=nota] button").click();
  await expect(fila(page, datos.primera).locator(".lnota")).toHaveText("Nota 15");
  await expect(page.locator("#tIdx")).toHaveText("15.00");
  // Escape cierra el panel y la fila deja de estar desplegada
  await page.locator("#actNota").press("Escape");
  await expect(page.locator("#acts")).toHaveCount(0);
  await expect(fila(page, datos.primera)).toHaveAttribute("aria-expanded", "false");
  await expect(fila(page, datos.primera)).not.toHaveAttribute("aria-controls", "acts");
  await expect(fila(page, datos.primera)).toBeFocused();

  // Semestre completo (el botón dice de qué semestre es)
  await expect(semestre(page, 2).locator(".lsembtn")).toHaveAttribute("aria-label", "Aprobar semestre III completo");
  await page.getByRole("button", { name: "Aprobar semestre I completo" }).click();
  for (const c of datos.sem1) await expect(fila(page, c)).toHaveClass(/aprobada/);
  await expect(semestre(page, 0).locator(".lsembtn")).toHaveText(/Desmarcar semestre/);
  await expect(semestre(page, 0).locator(".lsembtn")).toHaveAttribute("aria-label", "Desmarcar semestre I");
  await expect(semestre(page, 0).locator(".lcnt")).toContainText(`${datos.sem1.length}/${datos.sem1.length} aprobadas`);

  // Cursando: la materia del semestre II queda disponible y se marca en curso
  await abrirSemestre(page, 1);
  await expect(fila(page, datos.cursar)).toHaveClass(/disponible/);
  await fila(page, datos.cursar).click();
  await page.locator('#acts [data-st="cursando"]').click();
  await expect(fila(page, datos.cursar)).toHaveClass(/cursando/);
  await expect(fila(page, datos.cursar).locator(".lest")).toHaveText(/En curso/);
  await expect(page.locator("#cuCount")).toContainText("1 cursando");

  // Con una materia fijada solo se ven sus relaciones: Escape la desfija y la lista vuelve a estar completa
  await page.locator('#acts [data-st="cursando"]').press("Escape");
  await expect(page.locator("#lista .lmain.sinrel")).toHaveCount(0);

  // Nombre de la electiva
  await abrirSemestre(page, datos.semElectiva);
  await fila(page, datos.electiva).click();
  await page.locator("#actElec").fill("Robótica");
  await page.locator("#acts form[data-f=electiva] button").click();
  await expect(fila(page, datos.electiva).locator(".lelec")).toHaveText("Electiva: Robótica");

  // Al cambiar al tablero, cada tarjeta tiene el mismo estado que su fila y se dibujan las flechas
  const enLista = await estadosLista(page);
  await page.locator("#vistaBtn").click();
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".scroller")).toBeVisible();
  await expect(page.locator("#lista")).toBeHidden();
  expect(await estadosTablero(page)).toEqual(enLista);
  await expect(page.locator(`#board .card[data-code="${datos.primera}"] .badge.nota`)).toHaveText("Nota 15");
  await expect(page.locator(`#board .card[data-code="${datos.electiva}"] .elname`)).toHaveText("Electiva: Robótica");
  await expect.poll(() => page.locator("#wires path").count()).toBeGreaterThan(0);
});

test("la búsqueda filtra las filas, abre sus semestres y Enter lleva a la primera", async ({ page }) => {
  // Una materia de un semestre cerrado (el IV): se busca por su código
  const { codigo, coinciden, semestres } = await page.evaluate(() => {
    const codigo = CAREERS.sis.sem[3][0].c, q = Busqueda.normalizar(codigo);
    const coinciden = CAREERS.sis.sem.flat().filter(cu => Busqueda.coincide(cu, q)).map(cu => cu.c);
    const semestres = CAREERS.sis.sem.map((m, i) => m.some(cu => coinciden.includes(cu.c)) ? i : -1).filter(i => i >= 0);
    return { codigo, coinciden, semestres };
  });
  await expect(semestre(page, 3)).not.toHaveAttribute("open", "");

  await page.locator("#q").fill(codigo);
  await expect(page.locator("#lista .lmain:visible")).toHaveCount(coinciden.length);
  await expect(fila(page, codigo)).toBeVisible();
  await expect(page.locator("#lista .lsem:visible")).toHaveCount(semestres.length);
  await expect(page.locator("#qStatus")).toHaveText(new RegExp(`^${coinciden.length} coincidencia`));

  await page.locator("#q").press("Enter");
  await expect(fila(page, coinciden[0])).toBeFocused();

  // Con varias coincidencias, Enter va a la del semestre más bajo (no a la de código menor)
  const { q, primera } = await page.evaluate(() => {
    const todas = CAREERS.sis.sem.flat(), q = "fisica";
    return { q, primera: todas.find(cu => Busqueda.coincide(cu, q)).c };
  });
  await page.locator("#q").fill(q);
  await page.locator("#q").press("Enter");
  await expect(fila(page, primera)).toBeFocused();

  await page.locator("#q").fill("");
  await expect(page.locator("#lista .lmain.dim")).toHaveCount(0);
  await expect(page.locator("#lista .lsem:visible")).toHaveCount(await page.evaluate(() => CAREERS.sis.sem.length));

  // Si la materia fijada deja de coincidir, se desfija y su panel no queda suelto
  await fila(page, codigo).click();
  await expect(page.locator("#acts")).toBeVisible();
  await page.locator("#q").fill("zzz-sin-coincidencias");
  await expect(page.locator("#qStatus")).toHaveText("Sin coincidencias");
  await expect(page.locator("#acts")).toHaveCount(0);
  await expect(fila(page, codigo)).toHaveAttribute("aria-expanded", "false");
});

test("la ruta crítica se resalta en las filas con texto y se mantiene al cambiar de vista", async ({ page }) => {
  const cadena = await page.evaluate(() => Plan.criticalPath(idx, passed).cadena);
  expect(cadena.length).toBeGreaterThan(0);
  const criticasLista = page.locator("#lista .lmain.crit");
  const criticasTablero = page.locator("#board .card.crit");
  const codigos = loc => loc.evaluateAll(els => els.map(e => e.dataset.code).sort());

  await page.locator("#critBtn").click();
  await expect(page.locator("#critBtn")).toHaveAttribute("aria-pressed", "true");
  await expect(criticasLista).toHaveCount(cadena.length);
  expect(await codigos(criticasLista)).toEqual([...cadena].sort());
  await abrirSemestre(page, 0);
  await expect(fila(page, cadena[0]).locator(".lcrit")).toHaveText("★ Ruta crítica");
  await expect(fila(page, cadena[0]).locator(".lcrit")).toBeVisible();

  // Al pasar al tablero y volver, el resaltado sigue en ambas vistas
  await page.locator("#vistaBtn").click();
  await expect(criticasTablero).toHaveCount(cadena.length);
  expect(await codigos(criticasTablero)).toEqual([...cadena].sort());
  await page.locator("#vistaBtn").click();
  await expect(criticasLista).toHaveCount(cadena.length);

  await page.locator("#critBtn").click();
  await expect(criticasLista).toHaveCount(0);
  await expect(page.locator("#lista .lcrit:visible")).toHaveCount(0);
});

test("sin elección la vista sigue el ancho; la elegida se recuerda al recargar y no cambia con el tamaño", async ({ page }) => {
  // Sin elección: al ensanchar la ventana pasa al tablero y al estrecharla vuelve a la lista
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "false");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "true");

  // Elegir el tablero lo guarda y sobrevive a la recarga
  await page.locator("#vistaBtn").click();
  await expect(page.locator(".scroller")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("iupsm-vista"))).toBe("tablero");
  await page.reload();
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#lista")).toBeHidden();

  // Elegir la lista y ensanchar la ventana: sigue la lista, también tras recargar
  await page.locator("#vistaBtn").click();
  await expect(page.locator("#lista")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForFunction(() => window.innerWidth === 1280);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())));
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("#lista")).toBeVisible();
  await expect(page.locator("#vistaBtn")).toHaveAttribute("aria-pressed", "true");
});

test("al fijar una materia la lista muestra solo sus relaciones y al desfijar vuelve a estar completa", async ({ page }) => {
  // Semestres I y II aprobados: Lenguaje de programación II (4701323, semestre III) queda disponible
  await page.evaluate(() => localStorage.setItem("iupsm-passed-sis",
    JSON.stringify(CAREERS.sis.sem.slice(0, 2).flat().map(m => m.c))));
  await page.reload();
  const abiertos = () => page.evaluate(() => [...document.querySelectorAll("#lista .lsem")].map(d => d.open));
  const antes = await abiertos();

  await fila(page, "4701323").click();
  await expect(fila(page, "4701222")).toHaveClass(/relpre/);
  await expect(fila(page, "4701222").locator(".lrel")).toHaveText("◀ Prelación de Lenguaje de programación II · ya aprobada");
  for (const c of ["4701324", "4703334"]) {
    await expect(fila(page, c)).toHaveClass(/relabre/);
    await expect(fila(page, c).locator(".lrel")).toHaveText("▶ Se desbloquea con Lenguaje de programación II");
  }
  // Lo que no tiene relación se oculta y su semestre lo indica; solo se abren los semestres con relaciones
  await expect(fila(page, "4701233")).toBeHidden();
  await expect(semestre(page, 2).locator(".lmas")).toHaveText("+ 5 materias sin relación (toca fuera para verlas)");
  expect((await abiertos()).slice(0, 4)).toEqual([false, true, true, true]);
  // Resumen bajo el panel de acciones
  const resumen = page.locator("#relbox");
  await expect(resumen.locator(".rchip.pre")).toHaveText(["Lenguaje de programación I ✓"]);
  await expect(resumen.locator(".rchip.abre")).toHaveText(["Estructuras discretas y grafos", "Lenguaje de programación III"]);

  // Un botón del resumen lleva a esa materia y la fija
  await resumen.locator(".rchip", { hasText: "Lenguaje de programación III" }).click();
  await expect(fila(page, "4701324")).toHaveAttribute("aria-expanded", "true");
  await expect(fila(page, "4701324")).toBeFocused();
  await expect(fila(page, "4701323")).toHaveClass(/relpre/);
  await expect(page.locator("#relbox")).toHaveCount(1);

  // Tocar fuera desfija: todas las materias visibles, sin etiquetas y con los semestres como estaban
  await page.locator("header").click();
  await expect(page.locator("#lista .lmain.sinrel")).toHaveCount(0);
  await expect(page.locator("#lista .lrel, #lista .lmas, #relbox")).toHaveCount(0);
  expect(await abiertos()).toEqual(antes);
});

test("al fijar una materia sin relaciones la lista queda completa y el resumen lo dice", async ({ page }) => {
  // Actividad de formación cultural I (4701111): sin prelaciones, nadie la exige y sin correquisitos
  const sinRel = await page.evaluate(() => {
    const r = Vista.relaciones(idx, "4701111");
    return r.prelaciones.length + r.desbloquea.length + r.correquisitos.length;
  });
  expect(sinRel).toBe(0);
  const abiertos = () => page.evaluate(() => [...document.querySelectorAll("#lista .lsem")].map(d => d.open));
  const antes = await abiertos();
  await fila(page, "4701111").click();
  await expect(fila(page, "4701111")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#relbox")).toHaveText("Sin prelaciones ni materias que dependan de esta");
  await expect(page.locator("#lista .lmain.sinrel")).toHaveCount(0);
  await expect(page.locator("#lista .lrel, #lista .lmas")).toHaveCount(0);
  expect(await abiertos()).toEqual(antes);
  await page.locator("header").click();
  await expect(page.locator("#relbox")).toHaveCount(0);
  expect(await abiertos()).toEqual(antes);
});
