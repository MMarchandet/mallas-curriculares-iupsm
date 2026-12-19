// Registro académico por carrera: materias en curso ("cursando"), notas, índice académico y
// nombre de las electivas cursadas. Lógica pura, sin DOM ni almacenamiento.
// Estado interno ("extra"): {cursando: Set de códigos, notas: Map código -> número,
// electivas: Map código -> texto}. Las aprobadas siguen siendo el Set `passed` de Rules.
// Funciona como script clásico en el navegador (global Registro) y con require() en Node.
const Registro = (() => {
  // Rules es global en el navegador (rules.js se carga antes) y se importa en Node.
  const R = typeof Rules !== "undefined" ? Rules : require("./rules.js");

  // Escala de notas (supuesto configurable): de 1 a 20, aprobatoria desde 10, con un decimal como máximo.
  const ESCALA = Object.freeze({min: 1, max: 20, aprobatoria: 10});
  // Largo máximo del nombre de una electiva cursada.
  const MAX_ELECTIVA = 80;

  function vacio(){ return {cursando: new Set(), notas: new Map(), electivas: new Map()}; }

  // Una materia es electiva si su nombre empieza por "Electiva" o su prelación extra es "*".
  function esElectiva(cu){
    return !!cu && (/^electiva\b/i.test(cu.n || "") || (cu.px || "").trim() === "*");
  }

  // ¿Es un número de la escala con un decimal como máximo y aprobatorio?
  function notaValida(v){
    return typeof v === "number" && Number.isFinite(v) && Math.round(v * 10) / 10 === v &&
      v >= ESCALA.aprobatoria && v <= ESCALA.max;
  }

  // Interpreta lo que se escribe en el campo de nota de una materia aprobada.
  // Acepta enteros o un decimal (con punto o coma). Vacío significa "sin nota".
  // Devuelve {ok:true, valor:número|null} o {ok:false, error:texto}.
  function parseNota(texto){
    const t = String(texto == null ? "" : texto).trim().replace(",", ".");
    if (!t) return {ok: true, valor: null};
    if (!/^\d{1,2}(\.\d)?$/.test(t)) return {ok: false, error: "Escribe un número entero o con un decimal (por ejemplo 15 o 15.5)."};
    const v = Number(t);
    if (v < ESCALA.min || v > ESCALA.max) return {ok: false, error: "La nota debe estar entre " + ESCALA.min + " y " + ESCALA.max + "."};
    if (v < ESCALA.aprobatoria) return {ok: false, error: "Una materia aprobada no puede tener nota menor que " + ESCALA.aprobatoria + " (nota reprobatoria)."};
    return {ok: true, valor: v};
  }

  // Interpreta el nombre de una electiva: se recortan y unen los espacios. Vacío significa "sin nombre".
  // Devuelve {ok:true, valor:texto|null} o {ok:false, error:texto}.
  function parseElectiva(texto){
    if (texto != null && typeof texto !== "string") return {ok: false, error: "El nombre de la electiva debe ser texto."};
    const t = String(texto == null ? "" : texto).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return {ok: true, valor: null};
    if (t.length > MAX_ELECTIVA) return {ok: false, error: "El nombre de la electiva admite hasta " + MAX_ELECTIVA + " caracteres."};
    return {ok: true, valor: t};
  }

  // Solo las materias con UC llevan nota: las de 0 UC (servicio comunitario) no pesan en el índice.
  function admiteNota(cu){ return !!cu && cu.uc > 0; }

  // Estado de una materia: "aprobada", "cursando" o "pendiente".
  function estado(passed, extra, code){
    if (passed.has(code)) return "aprobada";
    return extra.cursando.has(code) ? "cursando" : "pendiente";
  }

  // Marcar "cursando" exige lo mismo que aprobar (prelaciones aprobadas, correquisitos aprobados
  // o aprobables a la vez, UC exigidas). Devuelve el resultado de Rules.canPass.
  function canCursar(idx, passed, code){ return R.canPass(idx, passed, code); }

  // Ajusta `extra` al conjunto de aprobadas y devuelve lo que se tuvo que quitar:
  //   {cursando:[códigos que dejaron de cumplir requisitos], notas:[{codigo, nota}] de materias no aprobadas}.
  // Una materia en curso que pasó a aprobada sale de `cursando` sin contarse como pérdida.
  // Modifica `extra`.
  function depurar(idx, passed, extra){
    const out = {cursando: [], notas: []};
    [...extra.cursando].forEach(c => {
      if (passed.has(c)){ extra.cursando.delete(c); return; }
      if (!idx.byCode[c] || !R.canPass(idx, passed, c).ok){ extra.cursando.delete(c); out.cursando.push(c); }
    });
    [...extra.notas.keys()].forEach(c => {
      if (!passed.has(c)){ out.notas.push({codigo: c, nota: extra.notas.get(c)}); extra.notas.delete(c); }
    });
    return out;
  }

  // Cambia el estado de una materia. `nuevo` es "aprobada", "cursando" o "pendiente".
  // Devuelve {ok:false, chk} si no cumple requisitos (chk de Rules.canPass; entonces no cambia nada) o
  // {ok:true, quitadas:[aprobadas desmarcadas en cascada, sin la propia], depurado} (ver depurar).
  // Modifica `passed` y `extra`.
  function cambiarEstado(idx, passed, extra, code, nuevo){
    const previo = estado(passed, extra, code);
    let quitadas = [];
    if (nuevo === previo) return {ok: true, quitadas, depurado: {cursando: [], notas: []}};
    if (nuevo === "aprobada" || nuevo === "cursando"){
      // Pasar de aprobada a cursando desmarca en cascada; se valida antes sobre una copia para que
      // un rechazo nunca deje cambios a medias.
      const prueba = new Set(passed);
      if (previo === "aprobada") R.unpassCascade(idx, prueba, code);
      const chk = R.canPass(idx, prueba, code);
      if (!chk.ok) return {ok: false, chk, quitadas, depurado: {cursando: [], notas: []}};
      if (previo === "aprobada") quitadas = R.unpassCascade(idx, passed, code).filter(c => c !== code);
      if (nuevo === "aprobada"){ extra.cursando.delete(code); passed.add(code); }
      else extra.cursando.add(code);
    } else {
      if (previo === "aprobada") quitadas = R.unpassCascade(idx, passed, code).filter(c => c !== code);
      extra.cursando.delete(code);
    }
    return {ok: true, quitadas, depurado: depurar(idx, passed, extra)};
  }

  // Índice académico: promedio de las notas ponderado por UC, solo de materias aprobadas con nota.
  // Las materias de 0 UC no cuentan. Devuelve {valor:número|null, n, uc}.
  function indice(idx, passed, notas){
    let suma = 0, uc = 0, n = 0;
    notas.forEach((v, c) => {
      const cu = idx.byCode[c];
      if (!admiteNota(cu) || !passed.has(c) || !notaValida(v)) return;
      n++; suma += v * cu.uc; uc += cu.uc;
    });
    return {valor: uc ? suma / uc : null, n, uc};
  }

  // UC y cantidad de materias en curso.
  function resumenCursando(idx, extra){
    let uc = 0, n = 0;
    extra.cursando.forEach(c => { if (idx.byCode[c]){ n++; uc += idx.byCode[c].uc; } });
    return {n, uc};
  }

  // ¿Hay algo guardado en `extra`?
  function tieneDatos(extra){
    return extra.cursando.size + extra.notas.size + extra.electivas.size > 0;
  }

  // Forma serializable (JSON) de `extra`.
  function serializar(extra){
    const notas = {}, electivas = {};
    extra.notas.forEach((v, c) => { notas[c] = v; });
    extra.electivas.forEach((v, c) => { electivas[c] = v; });
    return {cursando: [...extra.cursando], notas, electivas};
  }

  const esObjeto = v => !!v && typeof v === "object" && !Array.isArray(v);
  const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Valida datos leídos (localStorage o archivo importado) contra la carrera y sus aprobadas.
  // `raw` es {cursando:[códigos], notas:{código: número}, electivas:{código: texto}} o null/undefined.
  // Devuelve {extra, descartes:[{codigo, motivo}]}; `codigo` es null si falla un bloque entero.
  function validarExtra(idx, passed, raw){
    const extra = vacio(), descartes = [];
    if (raw == null) return {extra, descartes};
    if (!esObjeto(raw)){
      descartes.push({codigo: null, motivo: "datos de cursando, notas y electivas con formato inválido"});
      return {extra, descartes};
    }
    const existe = c => typeof c === "string" && tiene(idx.byCode, c);

    if (raw.cursando != null){
      if (!Array.isArray(raw.cursando)) descartes.push({codigo: null, motivo: "lista de materias en curso inválida (no es un arreglo)"});
      else raw.cursando.forEach(c => {
        if (!existe(c)) descartes.push({codigo: String(c), motivo: "materia en curso inexistente en la carrera"});
        else if (extra.cursando.has(c)) descartes.push({codigo: c, motivo: "materia en curso repetida"});
        else if (passed.has(c)) descartes.push({codigo: c, motivo: "materia en curso que ya está aprobada"});
        else if (!R.canPass(idx, passed, c).ok) descartes.push({codigo: c, motivo: "materia en curso que no cumple prelaciones, correquisitos o UC exigidas"});
        else extra.cursando.add(c);
      });
    }

    if (raw.notas != null){
      if (!esObjeto(raw.notas)) descartes.push({codigo: null, motivo: "notas inválidas (no es un objeto)"});
      else Object.keys(raw.notas).forEach(c => {
        const v = raw.notas[c];
        if (!existe(c)) descartes.push({codigo: c, motivo: "nota de una materia inexistente en la carrera"});
        else if (!passed.has(c)) descartes.push({codigo: c, motivo: "nota de una materia no aprobada"});
        else if (!admiteNota(idx.byCode[c])) descartes.push({codigo: c, motivo: "nota de una materia sin UC (no lleva nota)"});
        else if (!notaValida(v)) descartes.push({codigo: c, motivo: "nota inválida (se espera un número de " + ESCALA.aprobatoria + " a " + ESCALA.max + " con un decimal como máximo)"});
        else extra.notas.set(c, v);
      });
    }

    if (raw.electivas != null){
      if (!esObjeto(raw.electivas)) descartes.push({codigo: null, motivo: "nombres de electivas inválidos (no es un objeto)"});
      else Object.keys(raw.electivas).forEach(c => {
        const r = parseElectiva(raw.electivas[c]);
        if (!existe(c)) descartes.push({codigo: c, motivo: "electiva inexistente en la carrera"});
        else if (!esElectiva(idx.byCode[c])) descartes.push({codigo: c, motivo: "la materia no es una electiva"});
        else if (!r.ok || r.valor === null) descartes.push({codigo: c, motivo: "nombre de electiva inválido"});
        else extra.electivas.set(c, r.valor);
      });
    }
    return {extra, descartes};
  }

  // Valida lo leído de localStorage (resultado de Progreso.loadExtra: {raw, error?}).
  // Un error de lectura se informa como un descarte más. Devuelve {extra, descartes}.
  function desdeGuardado(idx, passed, leido){
    const r = validarExtra(idx, passed, leido ? leido.raw : null);
    if (leido && leido.error) r.descartes.push({codigo: null, motivo: leido.error});
    return r;
  }

  return {ESCALA, MAX_ELECTIVA, vacio, esElectiva, admiteNota, notaValida, parseNota, parseElectiva, estado, canCursar,
          depurar, cambiarEstado, indice, resumenCursando, tieneDatos, serializar, validarExtra, desdeGuardado};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Registro;
