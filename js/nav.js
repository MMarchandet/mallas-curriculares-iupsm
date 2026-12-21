// Navegación: muestra el menú o una carrera según el hash (#/ menú, #/<id> carrera, #/<id>/c/<datos>
// progreso compartido de solo lectura; ver js/router.js y js/share-view.js).
// Va aparte del menú (js/menu.js) y del tablero (js/board.js) porque cambia por motivos distintos. Se carga al final.
// Cada cambio de hash añade una entrada al historial, así Atrás/Adelante cambian de vista.
function route(){
  const id = Router.resolve(location.hash, CAREERS);
  if (id) openCareer(id, Router.parse(location.hash).compartido);
  else { ModoCompartido.salir(); showMenu(); } // al menú nunca se llega en modo solo lectura
  document.title = Router.title(id && CAREERS[id]);
  // Un id inexistente se reemplaza por "#/" sin añadir otra entrada al historial
  if (!id && Router.parse(location.hash).id !== null){
    try { history.replaceState(null, "", Router.format(null)); } catch (e) { /* sin History API: se deja el hash */ }
  }
}
window.addEventListener("hashchange", route);
route();
