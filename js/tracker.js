// Barra de progreso de la carrera abierta: UC y materias aprobadas, porcentaje, índice académico y
// contador de materias en curso. Tras cada cambio repinta también la planificación (js/plan-ui.js).
// Solo pinta: lee el estado compartido y no lo modifica (el botón Reiniciar está en js/actions.js).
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
