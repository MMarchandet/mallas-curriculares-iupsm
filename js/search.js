// Búsqueda de materias por nombre o código, sin distinguir tildes ni mayúsculas.
// normalizar y coincide son puras (se prueban con require() en Node); el resto cablea el DOM.
// Atenúa las tarjetas que no coinciden (.dim) y marca las que sí (.match); hace lo mismo con las filas
// de la vista de lista (js/list-view.js), que las oculta con .dim.
const Busqueda = (() => {
  function normalizar(texto){
    return String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }

  // ¿La materia coincide con la consulta ya normalizada? Consulta vacía: coincide todo.
  function coincide(cu, consulta){
    if (!consulta) return true;
    return normalizar(cu.n).includes(consulta) || normalizar(cu.c).includes(consulta);
  }

  let cards = {}; // código -> {data, el}; lo entrega js/board.js con attach()
  let filas = {}; // código -> fila de la vista de lista; la entrega js/list-view.js con attachFilas()
  let alAplicar = null; // aviso a la vista de lista tras cada búsqueda (abre o esconde semestres)

  function marcar(el, consulta, ok){
    el.classList.toggle("dim", !!consulta && !ok);
    el.classList.toggle("match", !!consulta && ok);
  }

  function aplicar(){
    const input = document.getElementById("q");
    const consulta = normalizar(input.value);
    let n = 0;
    for (const c in cards){
      const ok = coincide(cards[c].data, consulta);
      if (ok) n++;
      marcar(cards[c].el, consulta, ok);
      if (filas[c]) marcar(filas[c], consulta, ok);
    }
    document.body.classList.toggle("searching", !!consulta);
    document.getElementById("qClear").hidden = !consulta;
    document.getElementById("qStatus").textContent = !consulta ? ""
      : n === 0 ? "Sin coincidencias" : n + (n === 1 ? " coincidencia" : " coincidencias");
    if (alAplicar) alAplicar(consulta);
  }

  function limpiar(){
    document.getElementById("q").value = "";
    aplicar();
  }

  // Se llama al abrir una carrera: toma las tarjetas nuevas y reinicia la búsqueda.
  function attach(byCode){
    cards = byCode;
    filas = {}; alAplicar = null;
    limpiar();
  }

  // Se llama al armar la vista de lista: toma sus filas y les aplica la búsqueda en curso.
  // `avisar(consulta)` se llama tras cada búsqueda.
  function attachFilas(mapa, avisar){
    filas = mapa; alAplicar = avisar;
    aplicar();
  }

  // Primera coincidencia a la vista (tarjeta del tablero o fila de la lista) en el orden de la página,
  // que es el de la malla. No se recorre `cards`: sus claves son códigos numéricos y el objeto las
  // ordena de menor a mayor, no por semestre.
  function primeraVisible(){
    return [...document.querySelectorAll(".match")].find(e => e.getClientRects().length) || null;
  }

  if (typeof document !== "undefined"){
    const input = document.getElementById("q");
    input.addEventListener("input", aplicar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value){ e.preventDefault(); limpiar(); }
      else if (e.key === "Enter"){
        // Enter lleva el foco a la primera coincidencia
        const first = primeraVisible();
        if (first){ e.preventDefault(); first.focus(); }
      }
    });
    document.getElementById("qClear").addEventListener("click", (e) => {
      e.stopPropagation();
      limpiar();
      input.focus();
    });
  }

  return {normalizar, coincide, attach, attachFilas};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Busqueda;
