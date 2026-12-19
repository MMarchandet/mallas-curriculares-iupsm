// Tablero de la carrera abierta: openCareer arma las columnas de semestre y las tarjetas con sus eventos,
// y applyPassedStyles repinta el estado de cada tarjeta y el avance de cada semestre.
// Escribe current, byCode, idx y passed (js/state.js) al abrir la carrera (y `extra` si es un progreso
// compartido, que decide js/share-view.js); `semCols` es privado de este archivo.
let semCols = [];

// Atajo de las reglas puras sobre el estado actual
const canPass = code => Rules.canPass(idx, passed, code);

// `compartido`: los <datos> de "#/<id>/c/<datos>" o null para abrir el progreso propio.
function openCareer(k, compartido){
  current = k;
  const C = CAREERS[k];
  $("menu").style.display = "none";
  $("app").style.display = "block";
  $("hTitle").textContent = "Malla curricular · " + C.title;
  $("hSub").style.display = "none";
  $("hChips").innerHTML = `<span>${esc(C.plan)}</span><span>${C.sem.length} semestres</span><span>${esc(C.total)} unidades de crédito</span>`;
  pintarLeyenda(C);
  // Tablero: una columna por semestre con sus tarjetas
  const board = $("board");
  board.innerHTML = '<svg id="wires"></svg>';
  board.style.setProperty("--cols", C.sem.length); // lo usa @media print para ajustar el ancho a la hoja
  byCode = {}; idx = Rules.buildIndex(C); reiniciarResaltado(); semCols = [];
  reiniciarPlan();
  $("appAccent").className = "themed";
  setArea($("appAccent"), PAL[C.color]);
  C.sem.forEach((courses, i) => {
    const col = document.createElement("div");
    col.className = "col";
    col.style.animationDelay = (i * 0.05) + "s";
    const ucTotal = courses.reduce((s,c)=>s+c.uc,0);
    col.innerHTML =
      `<div class="colhead"><span class="t">Semestre ${ROMAN[i]}</span><span class="uc">${ucTotal}</span></div>` +
      `<div class="semprog"><div></div></div>` +
      `<button class="sembtn" data-sem="${i}">✓ Aprobar semestre completo</button>`;
    semCols.push({codes: courses.map(c=>c.c), ucTotal,
                  bar: col.querySelector(".semprog div"),
                  btn: col.querySelector(".sembtn")});
    courses.forEach(cu => {
      const A = PAL[C.areas[cu.a][1]];
      const el = crearTarjeta(cu, A);
      col.appendChild(el);
      byCode[cu.c] = {data:cu, el, main:A};
    });
    board.appendChild(col);
  });
  // Eventos (después de crear todas las tarjetas)
  for (const c in byCode) conectarTarjeta(c);
  semCols.forEach(sc => {
    sc.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      alternarSemestre(sc.codes);
    });
  });
  // Notas y totales
  $("totalLine").textContent = `Total de unidades de crédito de la carrera: ${C.total}`;
  // Las notas son HTML estático de js/data.js (usan <b>); no incluyen datos del usuario.
  $("notes").innerHTML = COMMON_NOTES.concat(C.notes).map(n=>`<li>${n}</li>`).join("");
  $("tUCTotal").textContent = C.total;
  $("tMatTotal").textContent = Object.keys(byCode).length;
  const ajeno = ModoCompartido.abrir(k, compartido);
  if (ajeno){
    // Progreso de un enlace compartido (ya validado): solo se muestra, no se lee ni se guarda nada
    passed = ajeno.aprobadas;
    extra = Object.assign(Registro.vacio(), {cursando: ajeno.cursando});
  } else {
    const leido = Progreso.load(k);
    passed = leido.passed;
    // Depura progreso guardado que no cumpla las prelaciones (de sesiones anteriores) y avisa de lo quitado
    cargarExtra(k, leido.error, Rules.cleanPassed(idx, passed));
  }
  Busqueda.attach(byCode);
  applyPassedStyles();
  updateTracker();
  renderPlan();
  requestAnimationFrame(drawWires);
  window.scrollTo(0,0);
  if (!soloLectura) Onboarding.mostrar();
}

// Crea la tarjeta de una materia (sin eventos): nombre, código, horas, UC, prelaciones y correquisitos.
function crearTarjeta(cu, A){
  const th = cu.ht + cu.hp + cu.hl;
  let pre;
  if (cu.p.length) {
    pre = "<b>P:</b> " + cu.p.map(x=>`<span class="pill">${esc(x)}</span>`).join("") + (cu.px?` <b>+</b> ${esc(cu.px)}`:"");
  } else {
    pre = cu.px ? `<b>P:</b> ${esc(cu.px)}` : "<b>P:</b> S/P";
  }
  if (cu.co && cu.co.length){
    pre += `<div class="co" title="Correquisito: se aprueba antes o junto con esta materia"><b>Correquisito:</b> ` +
           cu.co.map(x=>`<span class="pill">${esc(x)}</span>`).join("") + `</div>`;
  }
  if (cu.nt) pre += `<div class="nt">${esc(cu.nt)}</div>`;
  const el = document.createElement("div");
  el.className = "card themed";
  el.dataset.code = cu.c;
  el.tabIndex = 0;
  el.setAttribute("role", "button");
  el.setAttribute("aria-pressed", "false");
  el.setAttribute("aria-label", cu.n + ", código " + cu.c + ". Fijar resaltado y mostrar acciones");
  setArea(el, A);
  el.innerHTML =
    `<button class="passbtn" title="Marcar como aprobada" aria-label="Aprobada: ${esc(cu.n)}" aria-pressed="false">✓</button>` +
    `<div class="name">${esc(cu.n)}</div>` +
    `<div class="code">${esc(cu.c)}</div>` +
    `<div class="reg"></div>` +
    `<div class="row">
           <span class="cell"><b>${esc(cu.ht)}</b><i>HT</i></span>
           <span class="cell"><b>${esc(cu.hp)}</b><i>HP</i></span>
           <span class="cell"><b>${esc(cu.hl)}</b><i>HL</i></span>
           <span class="cell"><b>${esc(th)}</b><i>TH</i></span>
           <span class="ucball">${esc(cu.uc)}</span>
         </div>` +
    `<div class="pre">${pre}</div>`;
  return el;
}
// Eventos de una tarjeta: resaltado al pasar o enfocar, fijar con clic/Enter/espacio, Escape y el botón ✓.
function conectarTarjeta(c){
  const el = byCode[c].el;
  el.addEventListener("mouseenter", () => { if (!pinned) setFocus(c); });
  el.addEventListener("mouseleave", () => { if (!pinned) clearFocus(); });
  const togglePin = () => {
    if (pinned === c) unpin();
    else pin(c);
  };
  el.addEventListener("click", (e) => { e.stopPropagation(); togglePin(); });
  el.addEventListener("keydown", (e) => {
    // Escape sobre la tarjeta fijada cierra sus acciones
    if (e.key === "Escape" && pinned === c){ e.preventDefault(); unpin(); el.focus(); return; }
    // Solo si el foco está en la tarjeta (no en el botón ✓ interno)
    if (e.target !== el || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    e.stopPropagation();
    togglePin();
  });
  el.addEventListener("focus", () => { if (!pinned) setFocus(c); });
  el.addEventListener("blur", () => { if (!pinned) clearFocus(); });
  el.querySelector(".passbtn").addEventListener("click", (e) => {
    e.stopPropagation();
    // ✓ aprueba (también una materia en curso) o, si ya está aprobada, la deja pendiente
    setEstado(c, passed.has(c) ? "pendiente" : "aprobada");
  });
}

function applyPassedStyles(){
  // Una materia en curso no se cuenta ni se marca como disponible
  const avail = new Set(Rules.availableNow(CAREERS[current], idx, passed).filter(c => !extra.cursando.has(c)));
  $("avCount").textContent = avail.size + (avail.size === 1 ? " disponible" : " disponibles");
  for (const c in byCode){
    const {el, data} = byCode[c];
    const st = Registro.estado(passed, extra, c);
    const nota = extra.notas.get(c), elec = extra.electivas.get(c);
    el.classList.toggle("passed", st === "aprobada");
    el.classList.toggle("cursando", st === "cursando");
    el.classList.toggle("avail", avail.has(c));
    el.querySelector(".reg").innerHTML =
      (st === "cursando" ? '<span class="badge cur">◐ EN CURSO</span>' : "") +
      (nota != null ? `<span class="badge nota">Nota ${esc(nota)}</span>` : "") +
      (elec ? `<div class="elname">Electiva: ${esc(elec)}</div>` : "");
    el.setAttribute("aria-label", data.n + ", código " + c +
      (st === "aprobada" ? ", aprobada" + (nota != null ? " con nota " + nota : "") : st === "cursando" ? ", en curso" : "") +
      (avail.has(c) ? ", disponible ahora" : "") + (elec ? ". Electiva cursada: " + elec : "") +
      ". Fijar resaltado y mostrar acciones");
    const btn = el.querySelector(".passbtn");
    btn.setAttribute("aria-pressed", String(st === "aprobada"));
    if (st !== "pendiente"){
      el.classList.remove("locked");
      btn.title = st === "aprobada" ? "Desmarcar esta materia" : "Marcar como aprobada";
    } else {
      const chk = canPass(c);
      el.classList.toggle("locked", !chk.ok);
      btn.title = chk.ok ? "Marcar como aprobada"
        : "Bloqueada: " + (chk.faltan.length ? "faltan prelaciones (" + chk.faltan.join(", ") + ")" : "")
          + (chk.uc ? (chk.faltan.length ? " y " : "") + "requiere " + chk.uc.req + " UC aprobadas" : "");
    }
  }
  semCols.forEach(sc => {
    const ucDone = sc.codes.reduce((s,c) => s + (passed.has(c) ? byCode[c].data.uc : 0), 0);
    const allDone = sc.codes.every(c => passed.has(c));
    sc.bar.style.width = (sc.ucTotal ? Math.round(ucDone / sc.ucTotal * 100) : (allDone ? 100 : 0)) + "%";
    sc.btn.classList.toggle("done", allDone);
    sc.btn.textContent = allDone ? "✕ Desmarcar semestre" : "✓ Aprobar semestre completo";
  });
  // La vista de lista (js/list-view.js) se repinta con el mismo estado si es la que está a la vista
  if (ListaVista.visible()) ListaVista.refrescar();
}
