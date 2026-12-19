// Barra de progreso de la carrera abierta: UC y materias aprobadas, porcentaje, índice académico,
// contador de materias en curso y el botón Reiniciar (con confirmación). Tras cada cambio repinta
// también la planificación (js/plan-ui.js). El reinicio vacía `passed` y reasigna `extra` (js/state.js).
function updateTracker(){
  const C = CAREERS[current];
  let uc = 0, n = 0;
  passed.forEach(c => { if (byCode[c]) { uc += byCode[c].data.uc; n++; } });
  const pct = Math.round(uc / C.total * 100);
  $("tUC").textContent = uc;
  $("tMat").textContent = n;
  $("tPct").textContent = pct + "%";
  $("tBar").style.width = Math.min(100, pct) + "%";
  const ind = Registro.indice(idx, passed, extra.notas);
  $("tIdx").textContent = ind.valor == null ? "—" : ind.valor.toFixed(2);
  $("tIdxN").textContent = ind.n + (ind.n === 1 ? " materia con nota" : " materias con nota");
  const cur = Registro.resumenCursando(idx, extra);
  $("cuCount").textContent = cur.n + " cursando · " + cur.uc + " UC";
  renderPlan();
}

function doReset(){
  passed.clear();
  extra = Registro.vacio();
  refresh();
  toast("Progreso reiniciado", "Se borraron las materias aprobadas y en curso, las notas y los nombres de electivas de esta carrera.");
}
$("tReset").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!passed.size && !Registro.tieneDatos(extra)){
    toast("No hay nada que reiniciar", "Todavía no has marcado materias en esta carrera.");
    return;
  }
  askConfirm("¿Reiniciar tu progreso?",
    "Se borrarán las " + passed.size + " materias aprobadas, " + extra.cursando.size + " en curso, " + extra.notas.size +
    " notas y " + extra.electivas.size + " nombres de electivas de " + CAREERS[current].title + ". Esta acción no afecta a las demás carreras.",
    "Sí, reiniciar", doReset);
});
