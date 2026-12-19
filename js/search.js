// Búsqueda de materias por nombre o código, sin distinguir tildes ni mayúsculas.
// normalizar y coincide son puras (se prueban con require() en Node); el resto cablea el DOM.
// Atenúa las tarjetas que no coinciden (.dim) y marca las que sí (.match).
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

  function aplicar(){
    const input = document.getElementById("q");
    const consulta = normalizar(input.value);
    let n = 0;
    for (const c in cards){
      const ok = coincide(cards[c].data, consulta);
      if (ok) n++;
      cards[c].el.classList.toggle("dim", !!consulta && !ok);
      cards[c].el.classList.toggle("match", !!consulta && ok);
    }
    document.body.classList.toggle("searching", !!consulta);
    document.getElementById("qClear").hidden = !consulta;
    document.getElementById("qStatus").textContent = !consulta ? ""
      : n === 0 ? "Sin coincidencias" : n + (n === 1 ? " coincidencia" : " coincidencias");
  }

  function limpiar(){
    document.getElementById("q").value = "";
    aplicar();
  }

  // Se llama al abrir una carrera: toma las tarjetas nuevas y reinicia la búsqueda.
  function attach(byCode){
    cards = byCode;
    limpiar();
  }

  if (typeof document !== "undefined"){
    const input = document.getElementById("q");
    input.addEventListener("input", aplicar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value){ e.preventDefault(); limpiar(); }
      else if (e.key === "Enter"){
        // Enter lleva el foco a la primera coincidencia
        const first = Object.values(cards).find(x => x.el.classList.contains("match"));
        if (first){ e.preventDefault(); first.el.focus(); }
      }
    });
    document.getElementById("qClear").addEventListener("click", (e) => {
      e.stopPropagation();
      limpiar();
      input.focus();
    });
  }

  return {normalizar, coincide, attach};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Busqueda;
