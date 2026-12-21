// Rutas con hash: "#/" es el menú y "#/<id>" abre una carrera (p. ej. "#/civ").
// Lógica pura, sin DOM: recibe el texto del hash y devuelve qué mostrar.
// Funciona como script clásico en el navegador (global Router) y con require() en Node.
//
// Formato: #/<id>[/<resto>]
//   <id>     clave de CAREERS (js/data.js).
//   <resto>  lo que sigue al id, tal cual. Si es "c/<datos>" es un enlace de compartir el progreso:
//            el parser entrega <datos> en `compartido` sin interpretarlos (los valida y decodifica
//            Compartir, js/share-codec.js). Cualquier otro resto se ignora.
const Router = (() => {
  const TITULO = "Mallas curriculares · IUPSM “Santiago Mariño”";

  // Deshace los %-escapes; uno mal formado se deja tal cual (no coincidirá con nada válido).
  function decodificarSegmento(s){
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  // "#/civ/c/xyz" -> {id: "civ", resto: "c/xyz", compartido: "xyz"};
  // "#/civ" -> {id: "civ", resto: null, compartido: null}; "", "#", "#/" -> todo null.
  // Acepta el hash con o sin "#" y con o sin "/" inicial. No valida que el id exista.
  function parse(hash){
    let s = String(hash == null ? "" : hash);
    if (s[0] === "#") s = s.slice(1);
    if (s[0] === "/") s = s.slice(1);
    const corte = s.indexOf("/");
    const id = decodificarSegmento(corte < 0 ? s : s.slice(0, corte));
    const resto = corte < 0 ? "" : s.slice(corte + 1);
    const compartido = resto.startsWith("c/") ? decodificarSegmento(resto.slice(2)) : "";
    return {id: id || null, resto: resto || null, compartido: (id && compartido) || null};
  }

  // Id de carrera válido según el hash, o null (menú) si falta o no existe en `careers`.
  // Solo cuentan las claves propias (así "#/toString" o "#/__proto__" van al menú).
  function resolve(hash, careers){
    const {id} = parse(hash);
    return id !== null && careers && Object.prototype.hasOwnProperty.call(careers, id) ? id : null;
  }

  // Hash de una ruta: format(null) -> "#/", format("civ") -> "#/civ",
  // format("civ", {compartido: "1Abc"}) -> "#/civ/c/1Abc" (sin id, el compartido no se usa).
  function format(id, opciones){
    if (!id) return "#/";
    const compartido = opciones && opciones.compartido;
    return "#/" + encodeURIComponent(id) + (compartido ? "/c/" + encodeURIComponent(compartido) : "");
  }

  // Título de la pestaña: el general en el menú y "<carrera> · <general>" en una carrera.
  function title(career){
    return career && career.title ? career.title + " · " + TITULO : TITULO;
  }

  return {parse, resolve, format, title, TITULO};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Router;
