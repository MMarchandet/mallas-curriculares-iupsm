// Interruptor entre el tablero y la vista de lista (botón #vistaBtn con aria-pressed).
// Sin elección de la persona, la vista sigue el ancho de la ventana (Vista.elegir, js/list-view.js);
// al usar el botón, la elección se recuerda en localStorage (clave iupsm-vista) y cambiar el tamaño
// de la ventana ya no la alterna. Con la lista a la vista el tablero se oculta y no se dibujan flechas.
(() => {
  const KEY = "iupsm-vista";
  const tablero = document.querySelector(".scroller");

  function leer(){
    try { return localStorage.getItem(KEY); }
    catch(e){ return null; /* sin almacenamiento: se decide por el ancho */ }
  }
  function guardar(v){
    try { localStorage.setItem(KEY, v); } catch(e){ /* sin almacenamiento: la elección vale solo en esta sesión */ }
  }

  let elegida = leer(); // Vista.elegir ignora lo que no sea "tablero" o "lista"

  function mostrar(vista){
    const lista = vista === "lista";
    $("vistaBtn").setAttribute("aria-pressed", String(lista));
    if (lista === ListaVista.visible() && tablero.hidden === lista) return;
    if (pinned) unpin(); // el panel de acciones cuelga de la vista que se oculta
    tablero.hidden = lista;
    $("lista").hidden = !lista;
    if (lista) ListaVista.refrescar(); else drawWires();
  }
  function aplicar(){ mostrar(Vista.elegir(window.innerWidth, elegida)); }

  $("vistaBtn").addEventListener("click", e => {
    e.stopPropagation();
    elegida = ListaVista.visible() ? "tablero" : "lista";
    guardar(elegida);
    aplicar();
  });
  window.addEventListener("resize", aplicar);

  // Al imprimir desde la lista se imprime el tablero completo, como desde el tablero
  window.addEventListener("beforeprint", () => {
    if (!ListaVista.visible()) return;
    tablero.hidden = false;
    drawWires();
  });
  window.addEventListener("afterprint", () => { if (ListaVista.visible()) tablero.hidden = true; });

  aplicar();
})();
