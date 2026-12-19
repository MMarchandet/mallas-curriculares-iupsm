// Uso sin conexión: registra el service worker (sw.js) y avisa cuando hay una versión nueva.
// Solo por http(s): por file:// no se pueden registrar service workers, así que aquí no se hace nada.
// Usa toast de js/toast.js y $ de js/dom.js (solo al mostrar el aviso). Se carga al final, después de nav.js.
(function(){
  if (!/^https?:$/.test(location.protocol) || !("serviceWorker" in navigator)) return;

  let recargaPedida = false;
  let recargando = false;
  // Tras pulsar "Recargar", si en este tiempo no llega controllerchange (la versión que esperaba pasó a
  // redundante, p. ej. porque la reemplazó otra más nueva) se recarga igual
  const RESPALDO_RECARGA_MS = 2000;
  let pospuesto = false;   // la persona pulsó "Más tarde": no se repone hasta la próxima carga o una versión más nueva
  let observador = null;

  // La versión nueva queda esperando: hasta que la persona pulsa "Recargar" (o cierra todas las pestañas de la app),
  // cada carga sale entera de la caché de la versión activa (sw.js), así que nunca se mezclan archivos de dos versiones
  function avisarVersionNueva(reg){
    toast("Hay una versión nueva",
      '<button type="button" id="pwaRecargar">Recargar</button><button type="button" id="pwaLuego" class="sec">Más tarde</button>',
      null, null, { fijo: true });
    $("pwaRecargar").addEventListener("click", () => {
      if (!reg.waiting) { recargarUnaVez(); return; } // ya se activó desde otra pestaña
      recargaPedida = true;
      reg.waiting.postMessage("saltar-espera");
      setTimeout(recargarUnaVez, RESPALDO_RECARGA_MS);
    });
    $("pwaLuego").addEventListener("click", () => {
      pospuesto = true;
      $("toast").classList.remove("show");
    });
    reponerSiLoTapan(reg);
  }

  // Si otro aviso reemplaza a este, se vuelve a mostrar cuando ese otro se cierre (mientras la versión siga esperando)
  function reponerSiLoTapan(reg){
    if (observador) return;
    const t = $("toast");
    observador = new MutationObserver(() => {
      if (pospuesto || t.classList.contains("show") || $("pwaRecargar") || !reg.waiting) return;
      avisarVersionNueva(reg);
    });
    observador.observe(t, { attributes: true, attributeFilter: ["class"] });
  }

  // Al tomar el control la versión nueva se recarga una sola vez, y solo si lo pidió la persona
  // (en la primera visita también cambia el controlador y ahí no hay que recargar)
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (recargaPedida) recargarUnaVez();
  });

  function recargarUnaVez(){
    if (recargando) return;
    recargando = true;
    location.reload();
  }

  function vigilar(reg){
    // Hay controlador = ya había una versión en uso; sin él, lo instalado es la primera versión
    if (reg.waiting && navigator.serviceWorker.controller) avisarVersionNueva(reg);
    reg.addEventListener("updatefound", () => {
      const nuevo = reg.installing;
      if (!nuevo) return;
      nuevo.addEventListener("statechange", () => {
        if (nuevo.state !== "installed" || !navigator.serviceWorker.controller) return;
        pospuesto = false; // "Más tarde" se refería a la versión anterior
        avisarVersionNueva(reg);
      });
    });
  }

  window.addEventListener("load", () => {
    // updateViaCache "none": al buscar versiones nuevas, sw.js nunca sale de la caché HTTP (10 min en GitHub Pages)
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(vigilar).catch(err => {
      // La página sigue funcionando con red; solo se pierde el uso sin conexión
      console.warn("No se pudo activar el uso sin conexión:", err);
    });
  });
})();
