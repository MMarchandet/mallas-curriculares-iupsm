// Compartir el progreso desde el navegador: el botón abre el diálogo con la vista previa, y el envío usa
// el compartir del sistema con la imagen (simulado), lo cancela sin error, o sin él descarga el PNG,
// copia el enlace y ofrece WhatsApp. El enlace siempre es el del sitio publicado, también por file://.
// Solo comprueba el cableado: el diseño de la imagen y el texto del mensaje se prueban en test/.
"use strict";
const fs = require("node:fs");
const { test, expect } = require("./vigilancia.js");

const PUBLICA = "https://mmarchandet.github.io/mallas-curriculares-iupsm/";

// Guarda en el navegador el semestre I de Civil aprobado y una materia del II en curso, y abre la carrera
async function conProgreso(page){
  await page.goto("index.html#/");
  const datos = await page.evaluate(() => {
    const C = CAREERS.civ, sem1 = C.sem[0].map(cu => cu.c);
    const cursando = C.sem[1].find(cu => cu.p.every(p => sem1.includes(p)) && !cu.px && !(cu.co || []).length).c;
    localStorage.setItem("iupsm-passed-civ", JSON.stringify(sem1));
    localStorage.setItem("iupsm-extra-civ", JSON.stringify({cursando: [cursando], notas: {}, electivas: {}}));
    return {sem1, cursando};
  });
  await page.goto("index.html#/civ");
  await expect(page.locator("#tMat")).toHaveText(String(datos.sem1.length));
  return datos;
}

// Abre el diálogo, escribe el nombre y espera la vista previa de ese nombre
async function abrirDialogo(page, nombre){
  await page.locator("#shareBtn").click();
  await expect(page.locator("#shareDlg")).toBeVisible();
  await expect(page.locator("#shareDlg .shint")).toContainText("No incluyen tus notas");
  await expect(page.locator("#sharePrev")).toBeVisible();
  if (nombre){
    await page.locator("#shareName").fill(nombre);
    // Mientras se prepara la imagen del nombre nuevo, "Compartir" no se puede pulsar
    await expect(page.locator("#shareGo")).toBeDisabled();
  }
  await expect(page.locator("#shareGo")).toBeEnabled();
  await page.waitForFunction(() => {
    const img = document.getElementById("sharePrev");
    return img.complete && img.naturalWidth === 1080 && img.naturalHeight === 1350;
  });
}

// Bytes de un PNG: firma y tamaño en la cabecera IHDR
function comoPNG(bytes){
  const b = Buffer.from(bytes);
  return {firma: b.subarray(0, 8).toString("hex"), ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), largo: b.length};
}
const FIRMA_PNG = "89504e470d0a1a0a";

// Lee en la página el enlace con Router y Compartir y devuelve lo que trae
const leerEnlace = (page, url) => page.evaluate(u => {
  const r = Compartir.decodificar(CAREERS.civ, Router.parse(new URL(u).hash).compartido);
  return {ok: r.ok, aprobadas: [...r.aprobadas].sort(), cursando: [...r.cursando], nombre: r.nombre};
}, url);

test("con compartir del sistema se envía un PNG con el texto y el enlace público", async ({ page }) => {
  await page.addInitScript(() => {
    window.__compartido = null;
    navigator.canShare = data => !!(data && data.files && data.files.every(f => f instanceof File && f.type === "image/png"));
    navigator.share = async data => {
      const f = data.files && data.files[0];
      const activa = navigator.userActivation.isActive; // el gesto de la persona sigue vigente
      window.__compartido = {
        activa, text: data.text, url: data.url,
        archivo: f ? {nombre: f.name, tipo: f.type, bytes: [...new Uint8Array(await f.arrayBuffer())]} : null
      };
    };
  });
  const datos = await conProgreso(page);
  await abrirDialogo(page, "Ana Pérez");
  await page.locator("#shareGo").click();
  await page.waitForFunction(() => window.__compartido !== null);
  const envio = await page.evaluate(() => window.__compartido);

  expect(envio.activa).toBe(true);
  expect(envio.archivo.nombre).toBe("progreso-civ.png");
  expect(envio.archivo.tipo).toBe("image/png");
  const png = comoPNG(envio.archivo.bytes);
  expect(png.firma).toBe(FIRMA_PNG);
  expect([png.ancho, png.alto]).toEqual([1080, 1350]);
  expect(png.largo).toBeGreaterThan(10000);

  expect(envio.url.startsWith(PUBLICA + "#/civ/c/2")).toBe(true);
  expect(envio.text).toMatch(/^Llevo \d+ % de Ingeniería Civil \(\d+\/190 UC\)\. Mira mi malla:$/);
  expect(await leerEnlace(page, envio.url)).toEqual({ok: true, aprobadas: [...datos.sem1].sort(), cursando: [datos.cursando], nombre: "Ana Pérez"});
  await expect(page.locator("#shareDlg")).toBeHidden();
  await expect(page.locator("#toast")).toContainText("Progreso compartido");
});

test("cancelar el compartir del sistema no es un error ni descarga nada", async ({ page }) => {
  await page.addInitScript(() => {
    window.__intentos = 0;
    navigator.canShare = () => true;
    navigator.share = async () => { window.__intentos++; throw new DOMException("Share canceled", "AbortError"); };
  });
  await conProgreso(page);
  let descargas = 0;
  page.on("download", () => descargas++);
  await abrirDialogo(page);
  await page.locator("#shareGo").click();
  await page.waitForFunction(() => window.__intentos === 1);
  await expect(page.locator("#shareGo")).toBeEnabled();
  await expect(page.locator("#shareDlg")).toBeVisible();
  await expect(page.locator("#shareAlt")).toBeHidden();
  await expect(page.locator("#shareMsg")).toHaveText("");
  expect(descargas).toBe(0);
});

test("sin compartir del sistema descarga el PNG, copia el enlace y ofrece WhatsApp", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
  const datos = await conProgreso(page);
  await abrirDialogo(page);
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.locator("#shareGo").click()]);

  expect(descarga.suggestedFilename()).toBe("progreso-civ.png");
  const png = comoPNG(fs.readFileSync(await descarga.path()));
  expect(png.firma).toBe(FIRMA_PNG);
  expect([png.ancho, png.alto]).toEqual([1080, 1350]);

  await expect(page.locator("#shareAlt")).toBeVisible();
  await expect(page.locator("#shareMsg")).toHaveText("Tu navegador no permite compartir directamente: descargamos la imagen y copiamos el enlace. Pega el enlace en el chat y adjunta la imagen.");
  const enlace = await page.locator("#shareLink").inputValue();
  expect(enlace.startsWith(PUBLICA + "#/civ/c/2")).toBe(true);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(enlace);
  expect(await leerEnlace(page, enlace)).toEqual({ok: true, aprobadas: [...datos.sem1].sort(), cursando: [datos.cursando], nombre: null});

  const wa = new URL(await page.locator("#shareWa").getAttribute("href"));
  expect(wa.origin + wa.pathname).toBe("https://wa.me/");
  expect(wa.searchParams.get("text")).toMatch(/^Llevo \d+ % de Ingeniería Civil \(\d+\/190 UC\)\. Mira mi malla: /);
  expect(wa.searchParams.get("text").endsWith(" " + enlace)).toBe(true);
});

test("si el compartir del sistema falla, se usa el respaldo con un mensaje sin jerga técnica", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async () => { throw new DOMException("Permission denied by policy", "NotAllowedError"); };
  });
  await conProgreso(page);
  await abrirDialogo(page);
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.locator("#shareGo").click()]);
  expect(descarga.suggestedFilename()).toBe("progreso-civ.png");
  const msg = page.locator("#shareMsg");
  await expect(msg).toHaveText("No se pudo abrir el menú de compartir: descargamos la imagen y copiamos el enlace. Pega el enlace en el chat y adjunta la imagen.");
  await expect(page.locator("#shareAlt")).toBeVisible();
});

test("sin og:url absoluto se avisa y no se ofrece ningún enlace", async ({ page }) => {
  // Quita el og:url en cuanto el analizador lo crea, antes de que corran los scripts
  await page.addInitScript(() => {
    new MutationObserver((_, obs) => {
      const m = document.querySelector('meta[property="og:url"]');
      if (m){ m.remove(); obs.disconnect(); }
    }).observe(document, {childList: true, subtree: true});
  });
  await conProgreso(page);
  await page.locator("#shareBtn").click();
  await expect(page.locator("#shareMsg")).toContainText("le falta la dirección del sitio publicado");
  await expect(page.locator("#shareGo")).toBeDisabled();
  await expect(page.locator("#shareAlt")).toBeHidden();
  expect(await page.locator("#shareLink").inputValue()).toBe("");
});

test("el diálogo se cierra al cambiar de ruta y no se abre con un progreso ajeno", async ({ page }) => {
  await conProgreso(page);
  await abrirDialogo(page);
  const ajeno = await page.evaluate(() => Router.format("civ", {compartido: Compartir.codificar(CAREERS.civ, {}).texto}));
  await page.evaluate(h => { location.hash = h; }, ajeno);
  await expect(page.locator("#banda")).toBeVisible();
  await expect(page.locator("#shareDlg")).toBeHidden();
  await expect(page.locator("#shareBtn")).toBeHidden();
  // Ni llamándolo a mano se abre con el progreso ajeno a la vista
  await page.evaluate(() => DialogoCompartir.abrir());
  await expect(page.locator("#shareDlg")).toBeHidden();

  await page.goBack();
  await expect(page.locator("#banda")).toBeHidden();
  await abrirDialogo(page);
  await page.evaluate(() => { location.hash = Router.format(null); });
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator("#shareDlg")).toBeHidden();
});
