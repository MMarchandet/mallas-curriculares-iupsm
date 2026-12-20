// Compartir el progreso de la carrera abierta: botón "Compartir mi progreso", diálogo con nombre
// opcional y vista previa de la imagen, y envío (compartir del sistema con la imagen, sin ella, o
// descarga de la imagen + enlace copiado + botón para abrir WhatsApp).
// MensajeCompartir es puro (se prueba con require() en Node): arma el enlace público, el texto del
// mensaje y el enlace de WhatsApp. El enlace SIEMPRE apunta al sitio publicado (og:url de index.html),
// también si la página se abrió por file://, para que sirva a quien lo recibe.
const MensajeCompartir = (() => {
  // Router es global en el navegador (se carga antes) y se importa en Node.
  const Rt = typeof Router !== "undefined" ? Router : require("./router.js");

  // Base pública del sitio (og:url) si es una dirección https absoluta, o null: sin ella no hay enlace
  // que sirva a quien lo recibe (una relativa o file:// apuntaría a la copia local).
  function basePublica(valor){
    const v = String(valor == null ? "" : valor).trim();
    return /^https:\/\/[^\s/?#]+(\/[^\s]*)?$/.test(v) ? v : null;
  }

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

  return {basePublica, enlace, corta, texto, whatsapp, archivo};
})();

if (typeof module !== "undefined" && module.exports) module.exports = MensajeCompartir;

// Diálogo de compartir (DOM). Lee el estado compartido (current, passed, extra de js/state.js) y no lo
// modifica. El nombre se muestra solo en la imagen (canvas) y se envía en el enlace, nunca como HTML.
const DialogoCompartir = typeof document === "undefined" ? null : (() => {
  const dlg = $("shareDlg"), nombre = $("shareName"), prev = $("sharePrev"), msg = $("shareMsg");
  const alt = $("shareAlt"), campoEnlace = $("shareLink"), wa = $("shareWa"), go = $("shareGo");
  const BASE = MensajeCompartir.basePublica((document.querySelector('meta[property="og:url"]') || {}).content);
  const SIN_BASE = "No se puede compartir desde esta página: le falta la dirección del sitio publicado, así que el enlace no le serviría a nadie.";
  let preparado = null;   // {clave, png, url, texto} de la última imagen generada
  let pedido = 0;         // número del último pedido de imagen (descarta resultados viejos)
  let espera = null;      // temporizador de la vista previa mientras se escribe el nombre
  let urlPrev = null;     // object URL de la vista previa
  // "Compartir" se habilita solo con la imagen del nombre escrito ya lista: así el clic llama a
  // navigator.share sin esperas y el navegador no pierde el gesto de la persona.
  let pendiente = false;  // se escribió el nombre y la vista previa aún no se pidió
  let generando = false;  // se está generando la imagen
  let enviando = false;   // se está compartiendo

  function informar(texto){ msg.textContent = texto; }
  function actualizarBoton(){ go.disabled = !BASE || pendiente || generando || enviando; }

  // Arma enlace, texto e imagen para el nombre escrito. Devuelve el `preparado` o null si falló (ya avisado).
  async function preparar(){
    // Sin dirección pública no se ofrece ningún enlace (ver basePublica)
    if (!BASE){ informar(SIN_BASE); actualizarBoton(); return null; }
    const C = CAREERS[current];
    const estado = {aprobadas: passed, cursando: extra.cursando};
    const cod = Compartir.codificar(C, estado, nombre.value);
    if (!cod.ok){ informar(cod.error); return null; }
    const clave = current + "|" + cod.texto;
    if (preparado && preparado.clave === clave) return preparado;
    const n = ++pedido;
    generando = true;
    actualizarBoton();
    let png;
    try {
      png = await ImagenCompartir.generar(C, estado, {nombre: cod.nombre, acento: PAL[C.color].m, sitio: MensajeCompartir.corta(BASE)});
    } catch (e){
      console.warn("Compartir: no se pudo generar la imagen", e); // el detalle técnico solo en la consola
      informar("No se pudo crear la imagen de tu progreso. Puedes compartir el enlace igualmente.");
      png = null;
    }
    if (n !== pedido) return preparado; // llegó otro pedido mientras tanto: manda el más nuevo
    generando = false;
    actualizarBoton();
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
    if (soloLectura) return; // solo se comparte el progreso propio (el botón está oculto en ese modo)
    preparado = null;
    pendiente = generando = enviando = false;
    alt.hidden = true;
    informar("");
    dlg.showModal();
    nombre.focus();
    preparar();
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

  // Sin compartir del sistema (o si falló): descarga la imagen, copia el enlace y ofrece abrir WhatsApp.
  // `fallo`: true si el navegador intentó compartir y no pudo. Los textos no llevan detalles técnicos.
  async function respaldo(p, fallo){
    if (p.png) descargarArchivo(p.png, MensajeCompartir.archivo(current));
    const copiado = await copiar(p.url);
    campoEnlace.value = p.url;
    wa.href = MensajeCompartir.whatsapp(p.texto, p.url);
    alt.hidden = false;
    const hecho = [p.png ? "descargamos la imagen" : null, copiado ? "copiamos el enlace" : null].filter(Boolean).join(" y ");
    informar((fallo ? "No se pudo abrir el menú de compartir" : "Tu navegador no permite compartir directamente") +
      (hecho ? ": " + hecho + "." : ".") +
      (copiado ? " Pega el enlace en el chat" + (p.png ? " y adjunta la imagen." : ".")
               : " Copia el enlace del cuadro de abajo y pégalo en el chat" + (p.png ? "; luego adjunta la imagen." : ".")));
    if (!copiado) campoEnlace.select();
  }

  async function enviar(){
    if (go.disabled) return; // Enter en el campo mientras se genera la imagen
    enviando = true;
    actualizarBoton();
    try {
      const p = await preparar();
      // Si el diálogo se cerró mientras tanto (p. ej. al cambiar de ruta), no se comparte nada
      if (!p || !dlg.open) return;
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
        toast("Progreso compartido", conArchivo ? "Se envió la imagen con el enlace."
          : "Se envió el enlace. Tu navegador no permite adjuntar la imagen desde aquí.");
      } catch (e){
        // Cerrar el diálogo de compartir del sistema no es un error
        if (e && e.name === "AbortError") return;
        console.warn("Compartir: navigator.share falló", e); // el detalle técnico solo en la consola
        await respaldo(p, true);
      }
    } finally {
      enviando = false;
      actualizarBoton();
    }
  }

  $("shareBtn").addEventListener("click", e => { e.stopPropagation(); abrir(); });
  // Los clics dentro del diálogo no deben desfijar la materia (el body desfija al hacer clic fuera)
  dlg.addEventListener("click", e => e.stopPropagation());
  $("shareForm").addEventListener("submit", e => { e.preventDefault(); enviar(); });
  $("shareCancel").addEventListener("click", () => dlg.close());
  nombre.addEventListener("input", () => {
    alt.hidden = true; // el enlace mostrado era el del nombre anterior
    pendiente = true;
    actualizarBoton();
    clearTimeout(espera);
    espera = setTimeout(() => { pendiente = false; preparar(); }, 300);
  });
  dlg.addEventListener("close", () => { clearTimeout(espera); pedido++; });

  // Cierra el diálogo y descarta la imagen en preparación. Lo llama ModoCompartido (js/share-view.js) en
  // cada cambio de ruta, para que nunca quede abierto con el progreso de otra carrera o uno ajeno.
  function cerrar(){
    if (dlg.open) dlg.close();
    preparado = null;
  }

  return {abrir, cerrar};
})();
