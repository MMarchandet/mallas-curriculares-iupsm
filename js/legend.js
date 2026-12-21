// Leyenda de la carrera abierta: un chip por área (con su color) y los de disponible, en curso y correquisito.
function pintarLeyenda(C){
  const legend = $("legend");
  legend.innerHTML = "";
  for (const a in C.areas){
    const chip = document.createElement("div");
    chip.className = "chip";
    const sw = document.createElement("span");
    sw.className = "sw themed";
    setArea(sw, PAL[C.areas[a][1]]);
    chip.append(sw, C.areas[a][0]); // el nombre del área va como texto, sin interpretar HTML
    legend.appendChild(chip);
  }
  legend.insertAdjacentHTML("beforeend",
    '<div class="chip"><span class="swav" aria-hidden="true">●</span>Disponible ahora: puedes aprobarla ya</div>');
  legend.insertAdjacentHTML("beforeend",
    '<div class="chip"><span class="swcur" aria-hidden="true">◐</span>En curso: la estás cursando</div>');
  legend.insertAdjacentHTML("beforeend",
    '<div class="chip"><svg class="swco" width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>Correquisito (antes o junto con la materia)</div>');
}
