// Estado compartido de la carrera abierta. Es el único estado global de la interfaz: se declara solo
// aquí y cada variable dice quién la escribe; el resto de archivos solo la lee. El estado propio de
// cada pieza (flechas, columnas, planificación, avisos) vive como privado en su archivo.
let current = null;                       // id de la carrera abierta; lo escribe openCareer
let byCode = {};                          // código -> {data, el, main} de cada tarjeta; lo escribe openCareer
let idx = {byCode:{}, dependents:{}};     // índice de prelaciones (Rules.buildIndex); lo escribe openCareer
let passed = new Set();                   // aprobadas: lo asigna openCareer (el guardado o el de un enlace compartido); lo modifican las acciones de registro y el reinicio
let extra = Registro.vacio();             // en curso, notas y electivas (js/record.js): lo asigna cargarExtra (u openCareer con un enlace compartido); lo modifican las acciones de registro y el reinicio
let soloLectura = false;                  // true mientras se ve un progreso ajeno (#/<id>/c/<datos>); solo lo escribe js/share-view.js
let pinned = null;                        // código de la materia fijada (o null); solo lo escribe js/selection.js (pin, unpin y reiniciarResaltado)
