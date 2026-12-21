// Selección de materias: resaltado al pasar o enfocar una tarjeta y materia fijada (pin/unpin), con su
// panel de acciones (lo pinta renderActs de js/actions.js). Es el único archivo que escribe `pinned`
// (js/state.js). Las flechas las dibuja y marca js/wires.js.

// Al abrir el menú o una carrera: nada fijado y sin flechas viejas (drawWires las vuelve a crear)
function reiniciarResaltado(){
  pinned = null;
  olvidarFlechas();
}

function setFocus(code){
  document.body.classList.add("focus");
  const rel = new Set([code]);
  (byCode[code].data.p || []).forEach(p => byCode[p] && rel.add(p));
  (idx.dependents[code] || []).forEach(d => rel.add(d));
  (byCode[code].data.co || []).forEach(c => byCode[c] && rel.add(c));
  (idx.coDependents[code] || []).forEach(d => rel.add(d));
  for (const c in byCode){
    byCode[c].el.classList.toggle("hi", rel.has(c));
    byCode[c].el.classList.toggle("origin", c === code);
    byCode[c].el.setAttribute("aria-pressed", String(c === pinned));
  }
  marcarFlechas(code);
  ListaVista.marcarFijada(pinned);
}
function clearFocus(){
  document.body.classList.remove("focus");
  for (const c in byCode){
    byCode[c].el.classList.remove("hi","origin");
    byCode[c].el.setAttribute("aria-pressed", "false");
  }
  marcarFlechas(null);
  ListaVista.marcarFijada(null);
}
// Fijar una materia resalta sus relaciones y muestra su panel de acciones (lo pinta renderActs de js/actions.js con js/record-ui.js)
function pin(code){
  pinned = code;
  renderActs();
  redraw();
}
function unpin(){
  const c = pinned;
  pinned = null;
  PanelRegistro.quitar();
  clearFocus();
  redraw();
  return c;
}
// Las tarjetas cambian de alto (panel, nota, electiva): se redibujan las flechas y se reaplica el resaltado
function redraw(){
  drawWires();
  if (pinned) setFocus(pinned);
}
document.body.addEventListener("click", () => { if (pinned) unpin(); });
