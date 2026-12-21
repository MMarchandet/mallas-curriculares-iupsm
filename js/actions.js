// Acciones de registro sobre la carrera abierta: aprobar, cursar o quitar una materia o un semestre,
// nota y nombre de la electiva, y reiniciar la carrera, con sus avisos (bloqueo y cascada al desmarcar). Las reglas son de
// Rules y Registro (js/rules.js, js/record.js); aquí se aplican, se avisa y se repinta y guarda.
// Modifica `passed` y `extra` (js/state.js). En modo solo lectura (`soloLectura`, js/share-view.js) no cambia
// nada: cada acción solo avisa de que el progreso a la vista es ajeno.

// true si hay un progreso ajeno a la vista (y avisa): la acción no debe hacer nada
function soloVer(){
  if (!soloLectura) return false;
  avisarSoloLectura();
  return true;
}
// Repinta todo tras un cambio y guarda; `foco` es el control del panel que debe recuperar el foco.
function refresh(foco){
  applyPassedStyles(); updateTracker(); renderPlan(); savePassed();
  if (pinned) renderActs(foco);
  redraw();
}
// Elemento a la vista de una materia: su fila en la vista de lista (js/list-view.js) o su tarjeta del tablero
function elDe(c){ return ListaVista.ancla(c) || byCode[c].el; }
function renderActs(foco){
  const c = pinned, cu = byCode[c].data;
  PanelRegistro.mostrar(elDe(c), {
    nombre: cu.n,
    estado: Registro.estado(passed, extra, c),
    admiteNota: Registro.admiteNota(cu),
    nota: extra.notas.has(c) ? extra.notas.get(c) : null,
    esElectiva: Registro.esElectiva(cu),
    electiva: extra.electivas.get(c) || null
  }, {
    estado: st => setEstado(c, st, '[data-st="' + st + '"]'),
    nota: txt => setNota(c, txt),
    electiva: txt => setElectiva(c, txt),
    cerrar: () => { const k = unpin(); if (k) elDe(k).focus(); }
  }, foco);
}
function avisarBloqueo(c, chk){
  const el = elDe(c), cu = byCode[c].data;
  el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
  let body = "Para cursar <b>" + esc(cu.n) + "</b> primero debes aprobar:";
  const lista = chk.faltan.slice();
  if (chk.uc){
    body = chk.faltan.length
      ? body
      : "<b>" + esc(cu.n) + "</b> exige " + chk.uc.req + " UC aprobadas y llevas " + chk.uc.actual + " UC.";
    if (chk.faltan.length) lista.push(chk.uc.req + " UC aprobadas (llevas " + chk.uc.actual + ")");
  }
  toast("No puedes marcar esta materia todavía", body, "err", lista);
}
// Avisa de todo lo que se perdió al desmarcar: aprobadas dependientes, materias en curso que dejaron
// de cumplir requisitos y notas de materias que ya no están aprobadas. `origen` es HTML ya escapado.
function avisarCascada(origen, quitadas, dep){
  const lista = quitadas.map(r => byCode[r].data.n + " (aprobada)")
    .concat(dep.cursando.map(r => byCode[r].data.n + " (en curso)"))
    .concat(dep.notas.map(n => "Nota " + n.nota + " de " + byCode[n.codigo].data.n));
  if (!lista.length) return;
  const nMat = quitadas.length + dep.cursando.length;
  toast(nMat ? "Se quitaron " + nMat + " materia(s) que dependían de lo que desmarcaste"
             : dep.notas.length === 1 ? "Se borró una nota" : "Se borraron " + dep.notas.length + " notas",
    "Al quitar " + origen + " se perdió lo siguiente:", "warn", lista);
}
function setEstado(c, nuevo, foco){
  if (soloVer()) return;
  const r = Registro.cambiarEstado(idx, passed, extra, c, nuevo);
  // Un rechazo no cambia nada: solo se avisa el motivo (sin repintar ni guardar)
  if (!r.ok){ avisarBloqueo(c, r.chk); return; }
  avisarCascada("<b>" + esc(byCode[c].data.n) + "</b>", r.quitadas, r.depurado);
  refresh(foco);
}
function setNota(c, texto){
  if (soloVer()) return;
  const r = Registro.parseNota(texto);
  if (!r.ok){
    toast("Nota no válida", esc(r.error), "err");
    PanelRegistro.marcarInvalido("#actNota");
    return;
  }
  const nombre = esc(byCode[c].data.n);
  if (r.valor === null){
    if (!extra.notas.delete(c)) return;
    toast("Nota borrada", "<b>" + nombre + "</b> ya no cuenta en el índice académico.");
  } else {
    extra.notas.set(c, r.valor);
    toast("Nota guardada", "<b>" + nombre + "</b>: " + r.valor + ".");
  }
  refresh("#actNota");
}
function setElectiva(c, texto){
  if (soloVer()) return;
  const r = Registro.parseElectiva(texto);
  if (!r.ok){
    toast("Nombre no válido", esc(r.error), "err");
    PanelRegistro.marcarInvalido("#actElec");
    return;
  }
  if (r.valor === null){
    if (!extra.electivas.delete(c)) return;
    toast("Nombre de electiva borrado", "<b>" + esc(byCode[c].data.n) + "</b> ya no muestra la electiva cursada.");
  } else {
    extra.electivas.set(c, r.valor);
    toast("Electiva guardada", "<b>" + esc(byCode[c].data.n) + "</b>: " + esc(r.valor) + ".");
  }
  refresh("#actElec");
}
// Botón de un semestre: si todas sus materias están aprobadas las desmarca (avisando de la cascada);
// si no, aprueba las que se puedan y avisa de las que siguen bloqueadas.
function alternarSemestre(codes){
  if (soloVer()) return;
  const allDone = codes.every(c => passed.has(c));
  if (allDone){
    const removed = Rules.unpassMany(idx, passed, codes);
    avisarCascada("las materias del semestre", removed.filter(r => !codes.includes(r)), Registro.depurar(idx, passed, extra));
  } else {
    const {added, blocked} = Rules.approveMany(idx, passed, codes);
    Registro.depurar(idx, passed, extra); // las en curso aprobadas salen de "cursando"
    if (blocked.length){
      toast(added ? "Se aprobaron " + added + " de " + codes.length + " materias"
                  : "No se pudo aprobar el semestre",
        "Estas materias siguen bloqueadas porque les faltan prelaciones o unidades de crédito:",
        added ? "warn" : "err", blocked.map(b => byCode[b].data.n));
    }
  }
  refresh();
}

// Botón Reiniciar de la barra de progreso: borra, tras confirmar, todo el registro de la carrera abierta
function doReset(){
  passed.clear();
  extra = Registro.vacio();
  refresh();
  toast("Progreso reiniciado", "Se borraron las materias aprobadas y en curso, las notas y los nombres de electivas de esta carrera.");
}
$("tReset").addEventListener("click", (e) => {
  e.stopPropagation();
  if (soloVer()) return;
  if (!passed.size && !Registro.tieneDatos(extra)){
    toast("No hay nada que reiniciar", "Todavía no has marcado materias en esta carrera.");
    return;
  }
  askConfirm("¿Reiniciar tu progreso?",
    "Se borrarán las " + passed.size + " materias aprobadas, " + extra.cursando.size + " en curso, " + extra.notas.size +
    " notas y " + extra.electivas.size + " nombres de electivas de " + CAREERS[current].title + ". Esta acción no afecta a las demás carreras.",
    "Sí, reiniciar", doReset);
});
