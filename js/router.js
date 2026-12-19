// Rutas con hash: "#/" es el menú y "#/<id>" abre una carrera (p. ej. "#/civ").
// Lógica pura, sin DOM: recibe el texto del hash y devuelve qué mostrar.
// Funciona como script clásico en el navegador (global Router) y con require() en Node.
//
// Formato: #/<id>[/<resto>]
//   <id>     clave de CAREERS (js/data.js).
//   <resto>  segundo segmento RESERVADO para uso futuro: compartir el progreso con
//            "#/<id>/c/<datos>". Hoy el parser solo lo separa y lo devuelve tal cual
//            (sin decodificar ni validar); la interfaz lo ignora.
const Router = (() => {
  const TITULO = "Mallas curriculares · IUPSM “Santiago Mariño”";

  // "#/civ/c/xyz" -> {id: "civ", resto: "c/xyz"}; "", "#", "#/" -> {id: null, resto: null}.
  // Acepta el hash con o sin "#" y con o sin "/" inicial. No valida que el id exista.
  function parse(hash){
    let s = String(hash == null ? "" : hash);
    if (s[0] === "#") s = s.slice(1);
    if (s[0] === "/") s = s.slice(1);
    const corte = s.indexOf("/");
    let id = corte < 0 ? s : s.slice(0, corte);
    const resto = corte < 0 ? "" : s.slice(corte + 1);
    try { id = decodeURIComponent(id); } catch (e) { /* %-escape mal formado: se deja tal cual y no coincidirá */ }
    return {id: id || null, resto: resto || null};
  }

  // Id de carrera válido según el hash, o null (menú) si falta o no existe en `careers`.
  // Solo cuentan las claves propias (así "#/toString" o "#/__proto__" van al menú).
  function resolve(hash, careers){
    const {id} = parse(hash);
    return id !== null && careers && Object.prototype.hasOwnProperty.call(careers, id) ? id : null;
  }

  // Hash de una ruta: format(null) -> "#/", format("civ") -> "#/civ".
  function format(id){
    return "#/" + (id ? encodeURIComponent(id) : "");
  }

  // Título de la pestaña: el general en el menú y "<carrera> · <general>" en una carrera.
  function title(career){
    return career && career.title ? career.title + " · " + TITULO : TITULO;
  }

  return {parse, resolve, format, title, TITULO};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Router;
