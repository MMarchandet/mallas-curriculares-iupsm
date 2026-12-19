// Planificación de la carrera abierta: ruta crítica y simulador de semestre (lógica en js/plan.js).
// Su estado (critOn, simSel) es privado de este archivo, no se guarda y se reinicia al abrir una carrera.
// Solo lee el estado compartido (idx, passed, byCode).
let critOn = false, simSel = new Set();
// Al abrir una carrera: ruta crítica sin resaltar, simulador vacío y cerrado
function reiniciarPlan(){
  critOn = false; simSel = new Set(); $("sim").open = false;
}
function renderPlan(){
  const cp = Plan.criticalPath(idx, passed);
  const chain = new Set(cp.cadena);
  for (const c in byCode) byCode[c].el.classList.toggle("crit", critOn && chain.has(c));
  ListaVista.marcarCritica(critOn ? cp.cadena : []);
  $("critBtn").setAttribute("aria-pressed", String(critOn));
  $("critBtn").hidden = !cp.cadena.length;
  $("critTxt").textContent = cp.semestres
    ? "Ruta crítica: mínimo " + cp.semestres + (cp.semestres === 1 ? " semestre" : " semestres") +
      " para terminar (" + cp.cadena.map(c => byCode[c].data.n).join(" → ") + ")."
    : "Ya aprobaste todas las materias de la carrera.";
  // El simulador solo ofrece materias disponibles y descarta elecciones que ya no lo estén
  const avail = Plan.available(idx, passed);
  simSel.forEach(c => { if (!avail.includes(c)) simSel.delete(c); });
  const sim = Plan.simulate(idx, passed, simSel);
  const bad = new Set(sim.problemas.map(p => p.code));
  const list = $("simList");
  list.innerHTML = "";
  avail.forEach(c => {
    const cu = byCode[c].data;
    const lab = document.createElement("label");
    lab.className = bad.has(c) ? "bad" : "";
    lab.innerHTML = `<input type="checkbox"${simSel.has(c) ? " checked" : ""}> <span>${esc(cu.n)} · ${esc(cu.uc)} UC</span>`;
    lab.querySelector("input").addEventListener("change", e => {
      if (e.target.checked) simSel.add(c); else simSel.delete(c);
      renderPlan();
      const again = [...$("simList").querySelectorAll("input")][avail.indexOf(c)];
      if (again) again.focus();
    });
    list.appendChild(lab);
  });
  const tot = $("simTot");
  tot.textContent = avail.length
    ? "Semestre simulado: " + sim.n + " materia(s) · " + sim.uc + " UC · " + sim.th + " horas (HT " + sim.ht + ", HP " + sim.hp + ", HL " + sim.hl + ")"
    : "No hay materias disponibles para simular.";
  sim.problemas.forEach(p => {
    const w = document.createElement("span");
    w.className = "warn";
    w.textContent = byCode[p.code].data.n + ": falta " + p.faltan.join(", ");
    tot.appendChild(w);
  });
}
$("critBtn").addEventListener("click", e => { e.stopPropagation(); critOn = !critOn; renderPlan(); });
