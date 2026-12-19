// Exportar e importar el progreso en JSON. Lógica pura, sin DOM ni almacenamiento.
// Formato actual (versión 2):
//   {version: 2, carreras: {<id>: {aprobadas:[códigos], cursando:[códigos],
//                                  notas:{código: nota}, electivas:{código: nombre}}}}
// Se sigue aceptando la versión 1: {version: 1, carreras: {<id>: [códigos aprobados]}}.
// Funciona como script clásico en el navegador (global ProgresoIO) y con require() en Node.
const ProgresoIO = (() => {
  // Registro es global en el navegador (record.js se carga antes) y se importa en Node.
  const Reg = typeof Registro !== "undefined" ? Registro : require("./record.js");
  const VERSION = 2;
  const SOPORTADAS = [1, 2];
  const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const esObjeto = v => !!v && typeof v === "object" && !Array.isArray(v);

  // Arma el objeto a exportar. `progreso` es {id: Set|Array de códigos aprobados} y `extras`
  // (opcional) es {id: extra de Registro, o su forma serializada}; solo salen carreras de `careers`.
  function exportar(careers, progreso, extras){
    const carreras = {};
    Object.keys(careers).forEach(id => {
      const v = progreso[id];
      let ex = extras && extras[id];
      if (ex && ex.cursando instanceof Set) ex = Reg.serializar(ex);
      ex = ex || {};
      carreras[id] = {
        aprobadas: v ? [...v] : [],
        cursando: [...(ex.cursando || [])],
        notas: Object.assign({}, ex.notas),
        electivas: Object.assign({}, ex.electivas)
      };
    });
    return {version: VERSION, carreras};
  }

  // Valida los códigos aprobados de una carrera; agrega a `descartes` lo que no sirve y devuelve el Set.
  function validarAprobadas(rules, idx, id, lista, descartes){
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
    return passed;
  }

  // Valida un JSON ya parseado contra `careers` y devuelve:
  //   {error}  si la estructura general es inválida (no se importa nada), o
  //   {version, carreras:{id:[códigos aprobados]}, extras:{id:{cursando, notas, electivas}} | null,
  //    descartes:[{carrera, codigo, motivo}], ignoradas:[ids desconocidos]}
  // `extras` es null en la versión 1 (el archivo no trae cursando, notas ni electivas).
  // Se descartan, con motivo: elementos que no son texto, códigos repetidos, códigos inexistentes,
  // materias que incumplen prelaciones, correquisitos o UC (según Rules.canPass, hasta estabilizar)
  // y, en la versión 2, lo que rechace Registro.validarExtra (en curso, notas y electivas).
  function validar(careers, rules, data){
    if (!esObjeto(data)) return {error: "El archivo no tiene el formato esperado (se esperaba un objeto JSON)."};
    if (!SOPORTADAS.includes(data.version)) return {error: "Versión de archivo no soportada (se aceptan las versiones " + SOPORTADAS.join(" y ") + ")."};
    const v2 = data.version === 2;
    const src = data.carreras;
    if (!esObjeto(src)) return {error: "El archivo no contiene el campo \"carreras\" como objeto."};
    const carreras = {}, extras = v2 ? {} : null, descartes = [], ignoradas = [];
    Object.keys(src).forEach(id => {
      if (!tiene(careers, id)){ ignoradas.push(id); return; }
      const item = src[id];
      let lista = item;
      if (v2){
        if (!esObjeto(item) || !Array.isArray(item.aprobadas)){
          descartes.push({carrera: id, codigo: null, motivo: "datos de la carrera inválidos (se esperaba un objeto con la lista \"aprobadas\")"});
          return;
        }
        lista = item.aprobadas;
      } else if (!Array.isArray(lista)){
        descartes.push({carrera: id, codigo: null, motivo: "lista de materias inválida (no es un arreglo)"});
        return;
      }
      const idx = rules.buildIndex(careers[id]);
      const passed = validarAprobadas(rules, idx, id, lista, descartes);
      carreras[id] = [...passed];
      if (v2){
        const r = Reg.validarExtra(idx, passed, {cursando: item.cursando, notas: item.notas, electivas: item.electivas});
        r.descartes.forEach(d => descartes.push({carrera: id, codigo: d.codigo, motivo: d.motivo}));
        extras[id] = Reg.serializar(r.extra);
      }
    });
    return {version: data.version, carreras, extras, descartes, ignoradas};
  }

  return {VERSION, SOPORTADAS, exportar, validar};
})();

if (typeof module !== "undefined" && module.exports) module.exports = ProgresoIO;
