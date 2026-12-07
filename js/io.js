// Exportar e importar el progreso en JSON. Lógica pura, sin DOM ni almacenamiento.
// Formato: {version: 1, carreras: {<id de carrera>: [códigos de materias aprobadas]}}.
// Funciona como script clásico en el navegador (global ProgresoIO) y con require() en Node.
const ProgresoIO = (() => {
  const VERSION = 1;
  const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Arma el objeto a exportar. `progreso` es {id: Set|Array de códigos}; solo salen carreras de `careers`.
  function exportar(careers, progreso){
    const carreras = {};
    Object.keys(careers).forEach(id => {
      const v = progreso[id];
      carreras[id] = v ? [...v] : [];
    });
    return {version: VERSION, carreras};
  }

  // Valida un JSON ya parseado contra `careers` y devuelve:
  //   {error}                      si la estructura general es inválida (no se importa nada), o
  //   {carreras:{id:[códigos]}, descartes:[{carrera, codigo, motivo}], ignoradas:[ids desconocidos]}
  // Se descartan, con motivo: elementos que no son texto, códigos repetidos, códigos inexistentes
  // y materias que incumplen prelaciones, correquisitos o UC (según Rules.canPass, hasta estabilizar).
  function validar(careers, rules, data){
    if (!data || typeof data !== "object" || Array.isArray(data)) return {error: "El archivo no tiene el formato esperado (se esperaba un objeto JSON)."};
    if (data.version !== VERSION) return {error: "Versión de archivo no soportada (se esperaba la versión " + VERSION + ")."};
    const src = data.carreras;
    if (!src || typeof src !== "object" || Array.isArray(src)) return {error: "El archivo no contiene el campo \"carreras\" como objeto."};
    const carreras = {}, descartes = [], ignoradas = [];
    Object.keys(src).forEach(id => {
      if (!tiene(careers, id)){ ignoradas.push(id); return; }
      const lista = src[id];
      if (!Array.isArray(lista)){
        descartes.push({carrera: id, codigo: null, motivo: "lista de materias inválida (no es un arreglo)"});
        return;
      }
      const idx = rules.buildIndex(careers[id]);
      const passed = new Set();
      lista.forEach(c => {
        if (typeof c !== "string"){ descartes.push({carrera: id, codigo: String(c), motivo: "no es un código de texto"}); return; }
        if (!tiene(idx.byCode, c)){ descartes.push({carrera: id, codigo: c, motivo: "código inexistente en la carrera"}); return; }
        if (passed.has(c)){ descartes.push({carrera: id, codigo: c, motivo: "código repetido"}); return; }
        passed.add(c);
      });
      // Quita las que incumplen requisitos; repite porque quitar una puede invalidar otras.
      let cambio = true;
      while (cambio){
        cambio = false;
        [...passed].forEach(c => {
          passed.delete(c);
          if (rules.canPass(idx, passed, c).ok) passed.add(c);
          else { descartes.push({carrera: id, codigo: c, motivo: "no cumple prelaciones, correquisitos o UC exigidas"}); cambio = true; }
        });
      }
      carreras[id] = [...passed];
    });
    return {carreras, descartes, ignoradas};
  }

  return {VERSION, exportar, validar};
})();

if (typeof module !== "undefined" && module.exports) module.exports = ProgresoIO;
