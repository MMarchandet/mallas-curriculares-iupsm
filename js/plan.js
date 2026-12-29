// Planificación: ruta crítica y simulador de semestre.
// Lógica pura, sin DOM ni almacenamiento; usa los índices de Rules.buildIndex.
// Funciona como script clásico en el navegador (global Plan) y con require() en Node.
const Plan = (() => {
  // Rules es global en el navegador (rules.js se carga antes) y se importa en Node.
  const R = typeof Rules !== "undefined" ? Rules : require("./rules.js");
  // Máximo de UC que se pueden inscribir en un semestre (reglamento IUPSM, sin excepciones).
  const MAX_UC = 21;

  // Ruta crítica: cadena más larga de materias pendientes unidas por prelación (`p`) o
  // correquisito (`co`). Una prelación obliga a un semestre más; un correquisito permite el mismo.
  // No considera las exigencias de UC acumuladas (`px`), que dependen del avance, no de la cadena.
  // El mínimo de semestres es el mayor entre la cadena y las UC pendientes repartidas a MAX_UC por semestre.
  // Devuelve {semestres, porCadena, porUC, ucPendientes, cadena:[códigos en orden],
  // nivel:{código: semestre mínimo relativo}}.
  function criticalPath(idx, passed){
    const pend = Object.keys(idx.byCode).filter(c => !passed.has(c));
    const nivel = {};
    pend.forEach(c => { nivel[c] = 1; });
    const pre = c => (idx.byCode[c].p || []).filter(x => nivel[x]);
    const co = c => (idx.byCode[c].co || []).filter(x => nivel[x]);
    // Relajación hasta estabilizar; el tope evita bucles si los datos tuvieran un ciclo.
    for (let it = 0, changed = true; changed && it <= pend.length + 1; it++){
      changed = false;
      pend.forEach(c => {
        let n = 1;
        pre(c).forEach(x => { n = Math.max(n, nivel[x] + 1); });
        co(c).forEach(x => { n = Math.max(n, nivel[x]); });
        if (n > nivel[c]){ nivel[c] = n; changed = true; }
      });
    }
    let fin = null, max = 0;
    pend.forEach(c => { if (nivel[c] > max){ max = nivel[c]; fin = c; } });
    const cadena = [], vistos = new Set();
    for (let c = fin; c && !vistos.has(c);){
      vistos.add(c); cadena.unshift(c);
      // Antecesor que fija el nivel: preferir prelación (nivel-1) y luego correquisito (mismo nivel).
      c = pre(c).find(x => nivel[x] === nivel[c] - 1 && !vistos.has(x))
       || co(c).find(x => nivel[x] === nivel[c] && !vistos.has(x));
    }
    const ucPendientes = pend.reduce((t, c) => t + (idx.byCode[c].uc || 0), 0);
    const porUC = Math.ceil(ucPendientes / MAX_UC);
    return {semestres: Math.max(max, porUC), porCadena: max, porUC, ucPendientes, cadena, nivel};
  }

  // Materias que se pueden elegir para un semestre: no aprobadas, con todas sus prelaciones
  // aprobadas y las UC exigidas cumplidas (los correquisitos se validan en simulate).
  function available(idx, passed){
    const actual = R.ucApproved(idx, passed);
    return Object.keys(idx.byCode).filter(c => {
      const cu = idx.byCode[c];
      return !passed.has(c) && (cu.p || []).every(p => !idx.byCode[p] || passed.has(p))
        && actual >= R.reqUC(cu);
    });
  }

  // Simula un semestre sin tocar `passed`. `selected` es un Set o arreglo de códigos.
  // Devuelve totales {n, uc, ht, hp, hl, th} y `problemas:[{code, faltan:[nombres]}]` para las
  // elegidas con una prelación sin aprobar, UC insuficientes o un correquisito que no está
  // aprobado ni elegido (o que es inválido). `excede` es true si las UC elegidas pasan de MAX_UC.
  // `ok` es true si no hay problemas ni exceso de UC.
  function simulate(idx, passed, selected){
    const sel = new Set(selected);
    sel.forEach(c => { if (!idx.byCode[c] || passed.has(c)) sel.delete(c); });
    const actual = R.ucApproved(idx, passed);
    const tot = {n: 0, uc: 0, ht: 0, hp: 0, hl: 0};
    const problemas = [];
    const pasa = (c, enSel) => passed.has(c) || enSel.has(c);
    // Se retiran iterativamente las elegidas inválidas: un correquisito elegido pero inválido
    // tampoco cuenta como cubierto.
    const invalidas = new Map();
    let cambio = true;
    while (cambio){
      cambio = false;
      sel.forEach(c => {
        if (invalidas.has(c)) return;
        const cu = idx.byCode[c], faltan = [];
        (cu.p || []).forEach(p => { if (idx.byCode[p] && !passed.has(p)) faltan.push(idx.byCode[p].n); });
        (cu.co || []).forEach(x => {
          if (idx.byCode[x] && !passed.has(x) && !(sel.has(x) && !invalidas.has(x))) faltan.push(idx.byCode[x].n);
        });
        const r = R.reqUC(cu);
        if (r && actual < r) faltan.push(r + " UC aprobadas (llevas " + actual + ")");
        if (faltan.length){ invalidas.set(c, faltan); cambio = true; }
      });
    }
    sel.forEach(c => {
      const cu = idx.byCode[c];
      tot.n++; tot.uc += cu.uc; tot.ht += cu.ht; tot.hp += cu.hp; tot.hl += cu.hl;
      if (invalidas.has(c)) problemas.push({code: c, faltan: invalidas.get(c)});
    });
    tot.th = tot.ht + tot.hp + tot.hl;
    const excede = tot.uc > MAX_UC;
    return Object.assign(tot, {problemas, excede, ok: problemas.length === 0 && !excede});
  }

  return {MAX_UC, criticalPath, available, simulate};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Plan;
