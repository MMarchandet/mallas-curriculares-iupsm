// Compartir el progreso de la carrera abierta: botón "Compartir mi progreso", diálogo con nombre
// opcional y vista previa de la imagen, y envío (compartir del sistema con la imagen, sin ella, o
// descarga de la imagen + enlace copiado + botón para abrir WhatsApp).
// MensajeCompartir es puro (se prueba con require() en Node): arma el enlace público, el texto del
// mensaje y el enlace de WhatsApp. El enlace SIEMPRE apunta al sitio publicado (og:url de index.html),
// también si la página se abrió por file://, para que sirva a quien lo recibe.
const MensajeCompartir = (() => {
  // Router es global en el navegador (se carga antes) y se importa en Node.
  const Rt = typeof Router !== "undefined" ? Router : require("./router.js");

  // Dirección pública del enlace: la base del sitio (sin consulta ni hash, con "/" final) + #/<id>/c/<datos>.
  function enlace(base, id, datos){
    const limpia = String(base).replace(/[?#].*$/, "");
    return (limpia.endsWith("/") ? limpia : limpia + "/") + Rt.format(id, {compartido: datos});
  }
  // Dirección corta para mostrar (sin protocolo ni "/" final), p. ej. en la imagen.
  function corta(base){ return String(base).replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, ""); }

  // Texto del mensaje con el resumen (ImagenCompartir.resumen); el enlace va aparte.
  function texto(carrera, r){
    return "Llevo " + r.pct + " % de " + carrera.title + " (" + r.uc + "/" + r.totalUC + " UC). Mira mi malla:";
  }

  // Enlace de WhatsApp con el texto y el enlace del progreso ya codificados.
  function whatsapp(mensaje, url){ return "https://wa.me/?text=" + encodeURIComponent(mensaje + " " + url); }

  function archivo(id){ return "progreso-" + id + ".png"; }

  return {enlace, corta, texto, whatsapp, archivo};
})();

if (typeof module !== "undefined" && module.exports) module.exports = MensajeCompartir;

// Diálogo de compartir (DOM). Lee el estado compartido (current, passed, extra de js/state.js) y no lo
// modifica. El nombre se muestra solo en la imagen (canvas) y se envía en el enlace, nunca como HTML.
const DialogoCompartir = typeof document === "undefined" ? null : (() => {
  const dlg = $("shareDlg"), nombre = $("shareName"), prev = $("sharePrev"), msg = $("shareMsg");
  const alt = $("shareAlt"), campoEnlace = $("shareLink"), wa = $("shareWa"), go = $("shareGo");
  const BASE = (document.querySelector('meta[property="og:url"]') || {}).content || "";
  let preparado = null;   // {clave, png, url, texto} de la última imagen generada
  let pedido = 0;         // número del último pedido de imagen (descarta resultados viejos)
  let espera = null;      // temporizador de la vista previa mientras se escribe el nombre
  let urlPrev = null;     // object URL de la vista previa

  function informar(texto){ msg.textContent = texto; }

  // Arma enlace, texto e imagen para el nombre escrito. Devuelve el `preparado` o null si falló (ya avisado).
  async function preparar(){
    const C = CAREERS[current];
    const estado = {aprobadas: passed, cursando: extra.cursando};
    const cod = Compartir.codificar(C, estado, nombre.value);
    if (!cod.ok){ informar(cod.error); return null; }
    const clave = current + "|" + cod.texto;
    if (preparado && preparado.clave === clave) return preparado;
    const n = ++pedido;
    let png;
    try {
      png = await ImagenCompartir.generar(C, estado, {nombre: cod.nombre, acento: PAL[C.color].m, sitio: MensajeCompartir.corta(BASE)});
    } catch (e){
      informar("No se pudo crear la imagen: " + e.message + ". Puedes compartir el enlace igualmente.");
      png = null;
    }
    if (n !== pedido) return preparado; // llegó otro pedido mientras tanto: manda el más nuevo
    if (png) informar("");
    preparado = {clave, png, url: MensajeCompartir.enlace(BASE, current, cod.texto),
                 texto: MensajeCompartir.texto(C, ImagenCompartir.resumen(C, estado))};
    if (urlPrev) URL.revokeObjectURL(urlPrev);
    urlPrev = png ? URL.createObjectURL(png) : null;
    prev.hidden = !png;
    if (png) prev.src = urlPrev;
    return preparado;
  }

  function abrir(){
    preparado = null;
    alt.hidden = true;
    informar("");
    dlg.showModal();
    nombre.focus();
    preparar();
  }

  // Descarga el PNG con un enlace temporal
  function descargar(png){
    const url = URL.createObjectURL(png);
    const a = document.createElement("a");
    a.href = url;
    a.download = MensajeCompartir.archivo(current);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Copia al portapapeles; si la API no está o falla, con una selección y execCommand. Devuelve true/false.
  async function copiar(texto){
    try { await navigator.clipboard.writeText(texto); return true; }
    catch (e){ /* sin permiso o sin API: se intenta el método antiguo */ }
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.setAttribute("readonly", "");
    ta.className = "copiar";
    dlg.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e){ ok = false; }
    ta.remove();
    return ok;
  }

  // Sin compartir del sistema: descarga la imagen, copia el enlace y ofrece abrir WhatsApp
  async function respaldo(p, motivo){
    if (p.png) descargar(p.png);
    const copiado = await copiar(p.url);
    campoEnlace.value = p.url;
    wa.href = MensajeCompartir.whatsapp(p.texto, p.url);
    alt.hidden = false;
    informar((motivo ? motivo + " " : "") +
      (p.png ? "Se descargó la imagen. " : "") +
      (copiado ? "El enlace quedó copiado: pégalo en el chat" + (p.png ? " y adjunta la imagen." : ".")
               : "No se pudo copiar el enlace: cópialo del cuadro de abajo."));
    if (!copiado) campoEnlace.select();
  }

  async function enviar(){
    go.disabled = true;
    try {
      const p = await preparar();
      if (!p) return;
      const archivo = p.png && new File([p.png], MensajeCompartir.archivo(current), {type: "image/png"});
      const conArchivo = !!(archivo && navigator.share && navigator.canShare && navigator.canShare({files: [archivo]}));
      try {
        if (conArchivo){
          await navigator.share({files: [archivo], text: p.texto, url: p.url});
        } else if (navigator.share){
          await navigator.share({text: p.texto, url: p.url});
        } else {
          await respaldo(p);
          return;
        }
        dlg.close();
        toast("Progreso compartido", conArchivo ? "Se envió la imagen con el enlace." : "Se envió el enlace (este navegador no permite adjuntar la imagen).");
      } catch (e){
        // Cerrar el diálogo de compartir del sistema no es un error
        if (e && e.name === "AbortError") return;
        await respaldo(p, "El navegador no pudo compartir (" + (e && e.message || "error desconocido") + ").");
      }
    } finally {
      go.disabled = false;
    }
  }

  $("shareBtn").addEventListener("click", e => { e.stopPropagation(); abrir(); });
  // Los clics dentro del diálogo no deben desfijar la materia (el body desfija al hacer clic fuera)
  dlg.addEventListener("click", e => e.stopPropagation());
  $("shareForm").addEventListener("submit", e => { e.preventDefault(); enviar(); });
  $("shareCancel").addEventListener("click", () => dlg.close());
  nombre.addEventListener("input", () => {
    alt.hidden = true; // el enlace mostrado era el del nombre anterior
    clearTimeout(espera);
    espera = setTimeout(preparar, 300);
  });
  dlg.addEventListener("close", () => { clearTimeout(espera); pedido++; });

  return {abrir};
})();
