// Vista de lista para pantallas estrechas: los semestres como acordeón con una fila por materia.
// Vista es pura (se prueba con require() en Node): elige la vista y arma el modelo de filas a partir
// de la carrera y el estado, con las reglas de Rules y Registro (no repite ninguna).
const Vista = (() => {
  // Rules y Registro son globales en el navegador (se cargan antes) y se importan en Node.
  const R = typeof Rules !== "undefined" ? Rules : require("./rules.js");
  const Reg = typeof Registro !== "undefined" ? Registro : require("./record.js");

  // Por debajo de este ancho (px) se abre la lista si la persona no eligió una vista.
  const ANCHO_LISTA = 700;
  const VISTAS = ["tablero", "lista"];

  // Vista a mostrar: la que eligió la persona ("tablero" o "lista"); si no eligió (o lo guardado
  // no es válido), lista en pantallas de menos de ANCHO_LISTA px y tablero en las demás.
  function elegir(ancho, preferencia){
    if (VISTAS.includes(preferencia)) return preferencia;
    return ancho < ANCHO_LISTA ? "lista" : "tablero";
  }

  // Estado de una fila: "aprobada" o "cursando" (Registro.estado); una pendiente es "disponible" si
  // ya cumple los requisitos (Rules.canPass, el mismo criterio que la marca del tablero) o "bloqueada".
  function estadoDe(idx, passed, extra, code){
    const st = Reg.estado(passed, extra, code);
    if (st !== "pendiente") return {estado: st, bloqueo: null};
    const chk = R.canPass(idx, passed, code);
    return chk.ok ? {estado: "disponible", bloqueo: null} : {estado: "bloqueada", bloqueo: {faltan: chk.faltan, uc: chk.uc}};
  }

  // Modelo de la lista: un elemento por semestre con sus totales y una fila por materia.
  // No modifica nada de lo que recibe.
  function modelo(carrera, idx, passed, extra){
    return carrera.sem.map((materias, i) => {
      const filas = materias.map(cu => Object.assign({
        codigo: cu.c,
        nombre: cu.n,
        uc: cu.uc,
        prelaciones: (cu.p || []).slice(),
        prelacionExtra: cu.px || "",
        correquisitos: (cu.co || []).slice(),
        nota: extra.notas.has(cu.c) ? extra.notas.get(cu.c) : null,
        electiva: extra.electivas.get(cu.c) || null
      }, estadoDe(idx, passed, extra, cu.c)));
      const aprobadas = filas.filter(f => f.estado === "aprobada");
      return {
        indice: i,
        codigos: filas.map(f => f.codigo),
        materias: filas.length,
        aprobadas: aprobadas.length,
        uc: filas.reduce((s, f) => s + f.uc, 0),
        ucAprobadas: aprobadas.reduce((s, f) => s + f.uc, 0),
        completo: aprobadas.length === filas.length,
        filas
      };
    });
  }

  return {ANCHO_LISTA, elegir, modelo};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Vista;
