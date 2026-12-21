// Reglas de negocio de las mallas: prelaciones, UC acumuladas y cascada de desmarcado.
// Lógica pura, sin DOM ni almacenamiento: recibe los datos y el Set de materias aprobadas.
// Funciona como script clásico en el navegador (global Rules) y con require() en Node.
const Rules = (() => {
  // Índice de una carrera: byCode (código -> materia), dependents (código -> materias que lo
  // exigen como prelación) y coDependents (código -> materias que lo tienen como correquisito).
  function buildIndex(career){
    const byCode = {}, dependents = {}, coDependents = {};
    career.sem.forEach(courses => courses.forEach(cu => {
      byCode[cu.c] = cu;
      (cu.p || []).forEach(pc => { (dependents[pc] = dependents[pc] || []).push(cu.c); });
      (cu.co || []).forEach(cc => { (coDependents[cc] = coDependents[cc] || []).push(cu.c); });
    }));
    return {byCode, dependents, coDependents};
  }

  // UC exigidas por el texto de prelación extra (p. ej. "138 UC"); 0 si no hay.
  function reqUC(cu){
    const m = (cu.px || "").match(/(\d+)\s*UC/i);
    return m ? parseInt(m[1], 10) : 0;
  }

  function ucApproved(idx, passed){
    let uc = 0;
    passed.forEach(c => { if (idx.byCode[c]) uc += idx.byCode[c].uc; });
    return uc;
  }

  // Devuelve {ok, faltan:[nombres de materias], uc:{req,actual}|null}.
  // Un correquisito (`co`) no bloquea si está aprobado o si podría aprobarse junto con la materia,
  // es decir, si sus propias prelaciones ya están aprobadas; si no, se informa en `faltan`.
  function canPass(idx, passed, code){
    const cu = idx.byCode[code];
    const faltan = (cu.p || []).filter(pc => idx.byCode[pc] && !passed.has(pc))
                               .map(pc => idx.byCode[pc].n);
    (cu.co || []).forEach(cc => {
      const co = idx.byCode[cc];
      if (!co || passed.has(cc)) return;
      const bloquea = (co.p || []).some(pc => idx.byCode[pc] && !passed.has(pc));
      if (bloquea && !faltan.includes(co.n)) faltan.push(co.n);
    });
    const req = reqUC(cu);
    const actual = ucApproved(idx, passed);
    const ucFalta = req && actual < req ? {req, actual} : null;
    return {ok: faltan.length === 0 && !ucFalta, faltan, uc: ucFalta};
  }

  // Desmarca una materia y, en cascada, las aprobadas que dependían de ella por prelación (`p`);
  // los correquisitos (`co`) no arrastran.
  // Modifica `passed` y devuelve los códigos desmarcados.
  function unpassCascade(idx, passed, code){
    const removed = [], stack = [code];
    while (stack.length){
      const c = stack.pop();
      if (!passed.has(c)) continue;
      passed.delete(c);
      removed.push(c);
      (idx.dependents[c] || []).forEach(d => { if (passed.has(d)) stack.push(d); });
    }
    return removed;
  }

  // Desmarca varias materias (un semestre) con cascada. Devuelve los códigos desmarcados, sin repetir.
  function unpassMany(idx, passed, codes){
    const removed = new Set();
    codes.forEach(c => unpassCascade(idx, passed, c).forEach(r => removed.add(r)));
    return [...removed];
  }

  // Aprueba todas las materias de `codes` que se puedan, repitiendo hasta que no avance
  // (una aprobada puede habilitar a otra del mismo grupo). Devuelve {added, blocked:[códigos]}.
  function approveMany(idx, passed, codes){
    let added = 0, progress = true;
    while (progress){
      progress = false;
      codes.forEach(c => {
        if (passed.has(c)) return;
        if (canPass(idx, passed, c).ok){ passed.add(c); added++; progress = true; }
      });
    }
    return {added, blocked: codes.filter(c => !passed.has(c))};
  }

  // Depura un progreso guardado: quita códigos inexistentes y materias cuyas prelaciones
  // no estén aprobadas (repite hasta estabilizar). Modifica `passed` y devuelve lo quitado,
  // [{codigo, motivo}], para poder avisar.
  function cleanPassed(idx, passed){
    const quitadas = [];
    let clean = false;
    while (!clean){
      clean = true;
      [...passed].forEach(c => {
        const cu = idx.byCode[c];
        if (!cu){ passed.delete(c); clean = false; quitadas.push({codigo: c, motivo: "código inexistente en la carrera"}); return; }
        if ((cu.p || []).some(pc => idx.byCode[pc] && !passed.has(pc))){
          passed.delete(c); clean = false;
          quitadas.push({codigo: c, motivo: "sus prelaciones ya no están aprobadas"});
        }
      });
    }
    return quitadas;
  }

  // Depuración estricta (importación y enlace de compartir): quita las aprobadas que incumplen
  // prelaciones, correquisitos o UC exigidas según canPass, evaluando cada una sin sí misma, y repite
  // porque quitar una puede invalidar otras. Supone códigos existentes en la carrera.
  // Modifica `passed` y devuelve lo quitado, [{codigo, motivo}], para poder avisar.
  function depurarAprobadas(idx, passed){
    const quitadas = [];
    let cambio = true;
    while (cambio){
      cambio = false;
      [...passed].forEach(c => {
        passed.delete(c);
        if (canPass(idx, passed, c).ok) passed.add(c);
        else { quitadas.push({codigo: c, motivo: "no cumple prelaciones, correquisitos o UC exigidas"}); cambio = true; }
      });
    }
    return quitadas;
  }

  // Códigos de las materias no aprobadas que se pueden cursar ya: prelaciones, correquisitos
  // aprobables y UC exigidas cumplidos (mismo criterio que canPass). Respeta el orden de la malla.
  function availableNow(career, idx, passed){
    const out = [];
    career.sem.forEach(courses => courses.forEach(cu => {
      if (!passed.has(cu.c) && canPass(idx, passed, cu.c).ok) out.push(cu.c);
    }));
    return out;
  }

  // Resumen de avance de una carrera: UC y materias aprobadas, total de materias y de UC.
  function stats(career, passed){
    let uc = 0, n = 0, mat = 0;
    career.sem.forEach(s => s.forEach(cu => { mat++; if (passed.has(cu.c)){ uc += cu.uc; n++; } }));
    return {uc, n, mat, totalUC: career.total};
  }

  return {buildIndex, reqUC, ucApproved, canPass, unpassCascade, unpassMany, approveMany, cleanPassed, depurarAprobadas, availableNow, stats};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Rules;
