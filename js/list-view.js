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

  // Partes de la prelación de una materia, comunes al tablero y a la lista (cada uno las pinta a su modo):
  // códigos de las prelaciones, texto extra (UC, "*", semestre aprobado; "S/P" si no hay ninguna prelación),
  // correquisitos y nota de la materia (`nt`, "" si no tiene).
  function partesPrelacion(cu){
    const codigos = (cu.p || []).slice();
    return {
      codigos,
      extra: cu.px || (codigos.length ? "" : "S/P"),
      correquisitos: (cu.co || []).slice(),
      nota: cu.nt || ""
    };
  }

  // Materias relacionadas con `code`, para resaltarlas al fijarla: sus prelaciones (lo que necesita),
  // las que la exigen como prelación (lo que desbloquea) y sus correquisitos en ambos sentidos.
  // Solo códigos que existen en la carrera, sin repetir, en el orden de los datos.
  function relaciones(idx, code){
    const cu = idx.byCode[code];
    if (!cu) return {prelaciones: [], desbloquea: [], correquisitos: []};
    const existe = c => !!idx.byCode[c];
    const prelaciones = [...new Set((cu.p || []).filter(existe))];
    const desbloquea = [...new Set(idx.dependents[code] || [])];
    const correquisitos = [...new Set([...(cu.co || []).filter(existe), ...(idx.coDependents[code] || [])])]
      .filter(c => c !== code && !prelaciones.includes(c) && !desbloquea.includes(c));
    return {prelaciones, desbloquea, correquisitos};
  }

  // Modelo de la lista: un elemento por semestre con sus totales y una fila por materia.
  // No modifica nada de lo que recibe.
  function modelo(carrera, idx, passed, extra){
    return carrera.sem.map((materias, i) => {
      const filas = materias.map(cu => Object.assign({
        codigo: cu.c,
        nombre: cu.n,
        uc: cu.uc,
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

  return {ANCHO_LISTA, elegir, partesPrelacion, relaciones, modelo};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Vista;

// Pinta la lista de la carrera abierta en #lista: un <details> por semestre (contador de aprobadas y UC,
// botón de semestre completo) y una fila por materia que fija la materia como su tarjeta del tablero.
// Solo lee el estado compartido (js/state.js); los cambios pasan por las acciones de js/actions.js
// (alternarSemestre, y setEstado/setNota/setElectiva desde el panel que pinta renderActs) y por
// pin/unpin de js/selection.js. Qué vista se ve lo decide js/view-switch.js.
const ListaVista = typeof document === "undefined" ? null : (() => {
  // Cada estado lleva texto (no depende solo del color); el icono es decorativo
  const TEXTO = {aprobada: "Aprobada", cursando: "En curso", disponible: "Disponible", bloqueada: "Bloqueada"};
  const ICONO = {aprobada: "✓", cursando: "◐", disponible: "●", bloqueada: "⊘"};
  let deCarrera = null;  // byCode de la carrera para la que se armó la lista (cambia al abrir otra)
  let semestres = [];    // por semestre: {det, cnt, bar, btn}
  let filas = {};        // código -> botón de la fila
  let critica = new Set(); // materias de la ruta crítica resaltada (la entrega renderPlan, js/plan-ui.js)
  let abiertosAntes = null; // semestres abiertos antes de fijar una materia, para restaurarlos al desfijar

  function visible(){ return !$("lista").hidden; }

  // Botón de la fila de `code` si la lista está a la vista (ahí va el panel de acciones), o null
  function ancla(code){ return visible() && filas[code] || null; }

  function prelacionesHTML(cu){
    const pp = Vista.partesPrelacion(cu);
    let html = "<b>P:</b> " + pp.codigos.map(esc).join(", ") + (pp.extra ? (pp.codigos.length ? " + " : "") + esc(pp.extra) : "");
    if (pp.correquisitos.length) html += " · <b>Correquisito:</b> " + pp.correquisitos.map(esc).join(", ");
    if (pp.nota) html += `<span class="lnt">${esc(pp.nota)}</span>`;
    return html;
  }

  function crearFila(cu, A){
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lmain themed";
    b.dataset.code = cu.c;
    b.setAttribute("aria-expanded", "false");
    setArea(b, A);
    b.innerHTML =
      `<span class="lnom">${esc(cu.n)}</span>` +
      `<span class="lmeta"><span class="lcod">${esc(cu.c)}</span> · ${esc(cu.uc)} UC <span class="lest"></span>` +
      `<span class="lcrit" hidden>★ Ruta crítica</span></span>` +
      `<span class="lpre">${prelacionesHTML(cu)}</span>` +
      `<span class="lreg"></span>`;
    b.addEventListener("click", e => {
      e.stopPropagation(); // el clic en el body desfija
      if (pinned === cu.c) unpin(); else pin(cu.c);
    });
    b.addEventListener("keydown", e => {
      if (e.key === "Escape" && pinned === cu.c){ e.preventDefault(); unpin(); b.focus(); }
    });
    li.appendChild(b);
    filas[cu.c] = b;
    return li;
  }

  // Arma los semestres y filas de la carrera abierta. Se abre el primer semestre sin completar.
  function armar(){
    const C = CAREERS[current], lista = $("lista");
    lista.innerHTML = "";
    semestres = []; filas = {}; abiertosAntes = null;
    const abierto = C.sem.findIndex(s => s.some(cu => !passed.has(cu.c)));
    C.sem.forEach((materias, i) => {
      const det = document.createElement("details");
      det.className = "lsem";
      det.open = i === abierto;
      det.innerHTML =
        `<summary><span class="lt">Semestre ${ROMAN[i]}</span><span class="lcnt"></span></summary>` +
        `<div class="lbar"><div></div></div>` +
        `<button type="button" class="lsembtn"></button>` +
        `<ul class="lfilas"></ul>`;
      const ul = det.querySelector("ul");
      materias.forEach(cu => ul.appendChild(crearFila(cu, PAL[C.areas[cu.a][1]])));
      const btn = det.querySelector(".lsembtn");
      const codes = materias.map(cu => cu.c);
      btn.addEventListener("click", e => { e.stopPropagation(); alternarSemestre(codes); });
      semestres.push({det, cnt: det.querySelector(".lcnt"), bar: det.querySelector(".lbar div"), btn});
      lista.appendChild(det);
    });
    deCarrera = byCode;
    Busqueda.attachFilas(filas, alBuscar);
  }

  // Tras cada búsqueda (js/search.js): se abren los semestres con coincidencias y se esconden los demás.
  // Si la materia fijada deja de coincidir, su fila se oculta: se desfija para no dejar su panel suelto.
  function alBuscar(consulta){
    if (pinned && visible() && filas[pinned] && filas[pinned].classList.contains("dim")) unpin();
    semestres.forEach(s => {
      const hay = !consulta || !!s.det.querySelector(".lmain.match");
      s.det.classList.toggle("sinres", !hay);
      if (consulta && hay) s.det.open = true;
    });
  }

  function textoBloqueo(b){
    return "Falta: " + b.faltan.concat(b.uc ? [b.uc.req + " UC aprobadas (llevas " + b.uc.actual + ")"] : []).join(", ");
  }

  // Repinta el estado de cada fila y los totales de cada semestre (arma la lista si cambió la carrera)
  function refrescar(){
    if (!current) return;
    if (deCarrera !== byCode) armar();
    Vista.modelo(CAREERS[current], idx, passed, extra).forEach((s, i) => {
      const S = semestres[i];
      S.cnt.textContent = s.aprobadas + "/" + s.materias + " aprobadas · " + s.ucAprobadas + "/" + s.uc + " UC";
      S.bar.style.width = (s.uc ? Math.round(s.ucAprobadas / s.uc * 100) : (s.completo ? 100 : 0)) + "%";
      S.btn.classList.toggle("done", s.completo);
      S.btn.textContent = s.completo ? "✕ Desmarcar semestre" : "✓ Aprobar semestre completo";
      // El nombre accesible dice de qué semestre es (todos los botones tienen el mismo texto visible)
      S.btn.setAttribute("aria-label", s.completo ? "Desmarcar semestre " + ROMAN[i] : "Aprobar semestre " + ROMAN[i] + " completo");
      s.filas.forEach(f => {
        const b = filas[f.codigo];
        for (const st in TEXTO) b.classList.toggle(st, f.estado === st);
        b.querySelector(".lest").innerHTML = `<span aria-hidden="true">${ICONO[f.estado]}</span> ${TEXTO[f.estado]}`;
        b.querySelector(".lreg").innerHTML =
          (f.nota != null ? `<span class="lnota">Nota ${esc(f.nota)}</span>` : "") +
          (f.electiva ? `<span class="lelec">Electiva: ${esc(f.electiva)}</span>` : "") +
          (f.bloqueo ? `<span class="lfalta">${esc(textoBloqueo(f.bloqueo))}</span>` : "");
      });
    });
    pintarCritica();
  }

  // Resalta en las filas las materias de la ruta crítica (vacío: ninguna). Se recuerda para cuando
  // la lista se arme o se muestre después.
  function marcarCritica(codigos){
    critica = new Set(codigos);
    pintarCritica();
  }
  function pintarCritica(){
    for (const c in filas){
      filas[c].classList.toggle("crit", critica.has(c));
      filas[c].querySelector(".lcrit").hidden = !critica.has(c);
    }
  }

  // Marca la fila de la materia fijada como desplegada y unida al panel de acciones (#acts, js/record-ui.js);
  // con null ninguna. La llama js/selection.js al fijar y al desfijar (y al repintar con una materia fijada).
  function marcarFijada(code){
    for (const c in filas){
      filas[c].setAttribute("aria-expanded", String(c === code));
      if (c === code) filas[c].setAttribute("aria-controls", "acts");
      else filas[c].removeAttribute("aria-controls");
    }
    pintarRelaciones(filas[code] && visible() ? code : null);
  }

  // Etiqueta de cada tipo de relación (texto visible: no depende solo del color)
  const REL = {
    pre: (cu, c) => "◀ Prelación de " + cu.n + (passed.has(c) ? " · ya aprobada" : ""),
    abre: cu => "▶ Se desbloquea con " + cu.n,
    co: () => "⇄ Correquisito"
  };

  // Con una materia fijada, la lista muestra solo lo relacionado con ella: sus prelaciones, lo que
  // desbloquea y sus correquisitos, con una etiqueta cada una; abre solo los semestres que las tienen,
  // oculta las demás materias (con una nota de cuántas) y pone bajo el panel el resumen
  // «Necesita / Desbloquea» con botones que llevan a cada materia. Si la materia no tiene ninguna
  // relación, la lista queda completa (como antes de fijar) y el resumen solo lo dice.
  // Con null deja la lista como estaba.
  function pintarRelaciones(code){
    const lista = $("lista");
    lista.querySelectorAll(".lrel, .lmas, #relbox").forEach(el => el.remove());
    for (const c in filas) filas[c].classList.remove("relpre", "relabre", "relco", "sinrel");
    lista.classList.toggle("conrel", !!code);
    if (!code){
      if (abiertosAntes) semestres.forEach((S, i) => { S.det.open = abiertosAntes[i]; });
      abiertosAntes = null;
      return;
    }
    if (!abiertosAntes) abiertosAntes = semestres.map(S => S.det.open);
    const cu = byCode[code].data;
    const r = Vista.relaciones(idx, code);
    const tipo = {};
    r.prelaciones.forEach(c => { tipo[c] = "pre"; });
    r.desbloquea.forEach(c => { tipo[c] = "abre"; });
    r.correquisitos.forEach(c => { tipo[c] = "co"; });
    const sinRelaciones = !Object.keys(tipo).length;
    if (sinRelaciones){
      semestres.forEach((S, i) => { S.det.open = abiertosAntes[i] || S.det.contains(filas[code]); });
    } else for (const c in filas){
      const b = filas[c], t = tipo[c];
      if (t){
        b.classList.add("rel" + t);
        const s = document.createElement("span");
        s.className = "lrel " + t;
        s.textContent = REL[t](cu, c);
        b.querySelector(".lmeta").appendChild(s);
      } else if (c !== code) b.classList.add("sinrel");
    }
    if (!sinRelaciones) semestres.forEach(S => {
      const filasSem = [...S.det.querySelectorAll(".lmain")];
      const conRel = filasSem.some(b => !b.classList.contains("sinrel"));
      S.det.open = conRel;
      const ocultas = filasSem.filter(b => b.classList.contains("sinrel") && !b.classList.contains("dim")).length;
      if (conRel && ocultas){
        const p = document.createElement("li");
        p.className = "lmas";
        p.textContent = "+ " + ocultas + (ocultas === 1 ? " materia sin relación" : " materias sin relación") + " (toca fuera para verlas)";
        S.det.querySelector(".lfilas").appendChild(p);
      }
    });
    // Resumen bajo el panel de acciones (o bajo la fila si el panel no está)
    const ancla = document.getElementById("acts") || filas[code];
    const box = document.createElement("div");
    box.id = "relbox";
    box.className = "relbox";
    const grupo = (titulo, codigos, t) => codigos.length
      ? `<p class="rt">${titulo}</p><div class="rchips">` + codigos.map(c =>
          `<button type="button" class="rchip ${t}" data-code="${esc(c)}">${esc(byCode[c].data.n)}${t === "pre" && passed.has(c) ? " ✓" : ""}</button>`).join("") + "</div>"
      : "";
    box.innerHTML = (grupo("Necesita", r.prelaciones, "pre") + grupo("Desbloquea", r.desbloquea, "abre") +
      grupo("Correquisito", r.correquisitos, "co")) || `<p class="rt">Sin prelaciones ni materias que dependan de esta</p>`;
    box.addEventListener("click", e => {
      e.stopPropagation(); // el clic en el body desfija
      const b = e.target.closest(".rchip");
      if (!b) return;
      const destino = b.dataset.code;
      pin(destino);
      if (filas[destino]){ filas[destino].scrollIntoView({block: "center"}); filas[destino].focus(); }
    });
    // Si el panel vuelve a pintarse (js/record-ui.js lo reemplaza), el resumen queda después de él
    ancla.after(box);
  }

  return {visible, ancla, refrescar, marcarCritica, marcarFijada};
})();
