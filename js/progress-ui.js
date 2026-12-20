// Puente entre lo guardado (Progreso, js/storage.js) y la carrera abierta: guarda tras cada cambio (nunca en modo solo lectura),
// carga en curso, notas y electivas al abrirla y avisa con toast de lo que no se pudo leer, usar o guardar.
// Escribe `extra` (js/state.js) al cargar; lee current, passed, idx y byCode.
let saveWarned = false;
// Aviso de que el progreso a la vista es ajeno (modo solo lectura, js/share-view.js) y no se cambia ni guarda
function avisarSoloLectura(){
  toast("Estás viendo un progreso compartido",
    "Este progreso no se puede cambiar y no se guarda nada de él. Pulsa <b>Volver a mi progreso</b> para ver y editar el tuyo.", "warn");
}
function savePassed(){
  // Con un progreso ajeno a la vista nunca se escribe en localStorage
  if (soloLectura){ avisarSoloLectura(); return; }
  const okPassed = Progreso.save(current, passed);
  const okExtra = Progreso.saveExtra(current, Registro.serializar(extra));
  if (okPassed && okExtra) return;
  // Aviso discreto, una sola vez por sesión, para no molestar en cada clic
  if (!saveWarned){
    saveWarned = true;
    toast("No se pudo guardar tu progreso", "El navegador bloqueó el almacenamiento local (¿modo privado o sin espacio?). Tu avance seguirá visible hasta que cierres la página.", "warn");
  }
}
function loadPassed(k){ return Progreso.load(k).passed; }
// Carga cursando, notas y electivas ya validados contra las aprobadas y avisa de lo que no se pudo usar.
// No guarda nada: lo guardado solo se reescribe tras la primera acción de la persona, para no
// borrar datos por el mero hecho de abrir la carrera. `errorPassed` es el error de lectura de las aprobadas
// y `depuradas` lo que Rules.cleanPassed quitó de las aprobadas ([{codigo, motivo}]).
function cargarExtra(k, errorPassed, depuradas){
  const r = Registro.desdeGuardado(idx, passed, Progreso.loadExtra(k));
  extra = r.extra;
  const nombre = d => (d.codigo && byCode[d.codigo] ? byCode[d.codigo].data.n : d.codigo || "Datos");
  const lista = depuradas.map(d => nombre(d) + " (aprobada): " + d.motivo)
    .concat(r.descartes.map(d => nombre(d) + ": " + d.motivo));
  if (errorPassed){
    toast("No se pudo leer tu progreso guardado",
      "Motivo: " + esc(errorPassed) + ". No se borró nada del navegador, pero si marcas o cambias algo en esta carrera " +
      "se guardará encima. Si tienes un respaldo, impórtalo desde el menú." +
      (lista.length ? " Sin las aprobadas tampoco se pueden mostrar estos datos:" : ""), "err", lista);
    return;
  }
  if (!lista.length) return;
  toast("Se ignoraron " + lista.length + " dato(s) guardados no válidos",
    "No cuadran con tus materias aprobadas o están dañados; dejarán de guardarse en cuanto cambies algo en esta carrera:", "warn", lista);
}
