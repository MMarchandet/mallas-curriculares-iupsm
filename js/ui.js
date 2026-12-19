const $ = id => document.getElementById(id);
// Escapa texto para insertarlo en HTML (todo dato interpolado en innerHTML pasa por aquí)
const ESC_MAP = {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"};
const esc = v => String(v).replace(/[&<>"']/g, ch => ESC_MAP[ch]);
let current = null, byCode = {}, idx = {byCode:{}, dependents:{}}, paths = [], pinned = null, passed = new Set(), semCols = [];

let saveWarned = false;
function savePassed(){
  if (Progreso.save(current, passed)) return;
  // Aviso discreto, una sola vez por sesión, para no molestar en cada clic
  if (!saveWarned){
    saveWarned = true;
    toast("No se pudo guardar tu progreso", "El navegador bloqueó el almacenamiento local (¿modo privado o sin espacio?). Tu avance seguirá visible hasta que cierres la página.", "warn");
  }
}
function loadPassed(k){ return Progreso.load(k); }
function careerStats(k){ return Rules.stats(CAREERS[k], loadPassed(k)); }
// Atajo de las reglas puras sobre el estado actual
const canPass = code => Rules.canPass(idx, passed, code);

// Los colores de área (js/data.js) se pasan como variables; css/styles.css los adapta al tema claro u oscuro
function setArea(el, col){
  el.style.setProperty("--ml", col.m);
  el.style.setProperty("--tl", col.t);
}

// ---------- Menu ----------
const ICONS = {
  sis:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="8" height="8" rx="1.5"/><path d="M10 8V5M14 8V5M10 19v-3M14 19v-3M8 10H5M8 14H5M19 10h-3M19 14h-3"/></svg>',
  arq:'<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V8.5L12 3l7 5.5V21M9.5 21v-5.5h5V21M9.5 9.5h.01M14.5 9.5h.01M9.5 12.5h.01M14.5 12.5h.01"/></svg>',
  civ:'<svg viewBox="0 0 24 24"><path d="M2 17h20M4.5 17v-6.5M19.5 17v-6.5M4.5 10.5C8.5 14.5 15.5 14.5 19.5 10.5M8 13.6V17M12 14.4V17M16 13.6V17"/></svg>',
  ele:'<svg viewBox="0 0 24 24"><path d="M13 2 4.5 13.5H11L9.5 22 18 10.5h-6.5L13 2z"/></svg>',
  eln:'<svg viewBox="0 0 24 24"><path d="M2 12h4l2.5-7 4 14 2.5-7h7"/><circle cx="12" cy="12" r="1"/></svg>',
  ind:'<svg viewBox="0 0 24 24"><path d="M3 21h18M4 21v-8.5l5 3.2v-3.2l5 3.2v-3.2l6 3.8V21M7.5 21v-3h3.5v3M17 8V4h3v6"/></svg>',
  mnt:'<svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  dsi:'<svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v9L12 22l-8-4.5v-9L12 2z"/><path d="M12 22V11.5M4 6.5l8 5 8-5"/></svg>'
};
const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function showMenu(){
  clearFocus(); pinned = null;
  $("app").style.display = "none";
  $("menu").style.display = "block";
  $("hTitle").textContent = "Mallas curriculares";
  $("hSub").style.display = "block";
  let mats = 0, ucs = 0;
  for (const k in CAREERS){ const st = careerStats(k); mats += st.mat; ucs += CAREERS[k].total; }
  $("hChips").innerHTML = `<span>${Object.keys(CAREERS).length} carreras</span><span>${mats} materias</span><span>${ucs} UC en total</span>`;
  const grid = $("menuGrid");
  grid.innerHTML = "";
  const CIRC = 2 * Math.PI * 23;
  let i = 0;
  for (const k in CAREERS){
    const C = CAREERS[k], col = PAL[C.color], st = careerStats(k);
    const pct = Math.round(st.uc / st.totalUC * 100);
    const div = document.createElement("div");
    div.className = "career themed";
    setArea(div, col);
    div.style.animationDelay = (0.05 + i * 0.09) + "s";
    div.innerHTML =
      `<div class="icon">${ICONS[k]}</div>` +
      `<h3>${esc(C.title)}</h3><div class="cod">${esc(C.plan)}</div>` +
      `<div class="meta"><span>${C.sem.length} semestres</span><span>${st.mat} materias</span><span>${esc(C.total)} UC</span></div>` +
      `<div class="foot">
         <div class="ring">
           <svg width="54" height="54" viewBox="0 0 54 54">
             <circle class="trk" cx="27" cy="27" r="23" stroke-width="5" fill="none"/>
             <circle class="arc" cx="27" cy="27" r="23" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/>
           </svg>
           <div class="pcttxt">${pct}%</div>
         </div>
         <div class="ftxt">Tu avance<br><b>${st.uc} / ${st.totalUC} UC</b><br>${st.n} materias aprobadas</div>
       </div>` +
      `<div class="go">Ver malla <span>→</span></div>`;
    div.addEventListener("click", () => { location.hash = Router.format(k); }); // abre vía route()
    grid.appendChild(div);
    const arc = div.querySelector(".arc");
    const off = CIRC * (1 - Math.min(100, pct) / 100);
    if (REDUCED){ arc.style.strokeDashoffset = off; }
    else {
      setTimeout(() => {
        arc.style.transition = "stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)";
        arc.style.strokeDashoffset = off;
      }, 250 + i * 110);
    }
    i++;
  }
}

// ---------- Career view ----------
function openCareer(k){
  current = k;
  const C = CAREERS[k];
  passed = loadPassed(k);
  $("menu").style.display = "none";
  $("app").style.display = "block";
  $("hTitle").textContent = "Malla curricular · " + C.title;
  $("hSub").style.display = "none";
  $("hChips").innerHTML = `<span>${esc(C.plan)}</span><span>${C.sem.length} semestres</span><span>${esc(C.total)} unidades de crédito</span>`;
  // Legend
  const legend = $("legend");
  legend.innerHTML = "";
  for (const a in C.areas){
    const col = PAL[C.areas[a][1]];
    legend.insertAdjacentHTML("beforeend",
      `<div class="chip"><span class="sw themed" style="--ml:${esc(col.m)};--tl:${esc(col.t)}"></span>${esc(C.areas[a][0])}</div>`);
  }
  legend.insertAdjacentHTML("beforeend",
    '<div class="chip"><span class="swav" aria-hidden="true">●</span>Disponible ahora: puedes aprobarla ya</div>');
  legend.insertAdjacentHTML("beforeend",
    '<div class="chip"><svg class="swco" width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>Correquisito (antes o junto con la materia)</div>');
  // Board
  const board = $("board");
  board.innerHTML = '<svg id="wires"></svg>';
  board.style.setProperty("--cols", C.sem.length); // lo usa @media print para ajustar el ancho a la hoja
  byCode = {}; idx = Rules.buildIndex(C); paths = []; pinned = null; semCols = [];
  critOn = false; simSel = new Set(); $("sim").open = false;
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
      el.setAttribute("aria-label", cu.n + ", código " + cu.c + ". Fijar resaltado de prelaciones");
      setArea(el, A);
      el.innerHTML =
        `<button class="passbtn" title="Marcar como aprobada" aria-label="Aprobada: ${esc(cu.n)}" aria-pressed="false">✓</button>` +
        `<div class="name">${esc(cu.n)}</div>` +
        `<div class="code">${esc(cu.c)}</div>` +
        `<div class="row">
           <span class="cell"><b>${esc(cu.ht)}</b><i>HT</i></span>
           <span class="cell"><b>${esc(cu.hp)}</b><i>HP</i></span>
           <span class="cell"><b>${esc(cu.hl)}</b><i>HL</i></span>
           <span class="cell"><b>${esc(th)}</b><i>TH</i></span>
           <span class="ucball">${esc(cu.uc)}</span>
         </div>` +
        `<div class="pre">${pre}</div>`;
      col.appendChild(el);
      byCode[cu.c] = {data:cu, el, main:A};
    });
    board.appendChild(col);
  });
  // Events
  for (const c in byCode){
    const el = byCode[c].el;
    el.addEventListener("mouseenter", () => { if (!pinned) setFocus(c); });
    el.addEventListener("mouseleave", () => { if (!pinned) clearFocus(); });
    const togglePin = () => {
      if (pinned === c){ pinned = null; clearFocus(); }
      else { pinned = c; setFocus(c); }
    };
    el.addEventListener("click", (e) => { e.stopPropagation(); togglePin(); });
    el.addEventListener("keydown", (e) => {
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
      const cu = byCode[c].data;
      if (passed.has(c)){
        const removed = Rules.unpassCascade(idx, passed, c);
        const extra = removed.filter(r => r !== c);
        if (extra.length){
          toast("Se desmarcaron " + extra.length + " materia(s) dependiente(s)",
            "Al quitar <b>" + esc(cu.n) + "</b> dejaron de cumplirse las prelaciones de:",
            "warn", extra.map(r => byCode[r].data.n));
        }
      } else {
        const chk = canPass(c);
        if (!chk.ok){
          el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
          let body = "Para cursar <b>" + esc(cu.n) + "</b> primero debes aprobar:";
          const lista = chk.faltan.slice();
          if (chk.uc){
            body = chk.faltan.length
              ? body
              : "<b>" + esc(cu.n) + "</b> exige " + chk.uc.req + " UC aprobadas y llevas " + chk.uc.actual + " UC.";
            if (chk.faltan.length) lista.push(chk.uc.req + " UC aprobadas (llevas " + chk.uc.actual + ")");
          }
          toast("No puedes marcar esta materia todavía", body, "err", lista);
          return;
        }
        passed.add(c);
      }
      applyPassedStyles(); updateTracker(); savePassed();
    });
  }
  semCols.forEach(sc => {
    sc.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const allDone = sc.codes.every(c => passed.has(c));
      if (allDone){
        const removed = Rules.unpassMany(idx, passed, sc.codes);
        const extra = removed.filter(r => !sc.codes.includes(r));
        if (extra.length){
          toast("Se desmarcaron " + extra.length + " materia(s) de semestres posteriores",
            "Dependían de las materias que acabas de quitar:", "warn",
            extra.map(r => byCode[r].data.n));
        }
      } else {
        const {added, blocked} = Rules.approveMany(idx, passed, sc.codes);
        if (blocked.length){
          toast(added ? "Se aprobaron " + added + " de " + sc.codes.length + " materias"
                      : "No se pudo aprobar el semestre",
            "Estas materias siguen bloqueadas porque les faltan prelaciones o unidades de crédito:",
            added ? "warn" : "err", blocked.map(b => byCode[b].data.n));
        }
      }
      applyPassedStyles(); updateTracker(); savePassed();
    });
  });
  // Notes + totals
  $("totalLine").textContent = `Total de unidades de crédito de la carrera: ${C.total}`;
  // Las notas son HTML estático de js/data.js (usan <b>); no incluyen datos del usuario.
  $("notes").innerHTML = COMMON_NOTES.concat(C.notes).map(n=>`<li>${n}</li>`).join("");
  $("tUCTotal").textContent = C.total;
  $("tMatTotal").textContent = Object.keys(byCode).length;
  // Depura progreso guardado que no cumpla las prelaciones (de sesiones anteriores)
  Rules.cleanPassed(idx, passed);
  Busqueda.attach(byCode);
  applyPassedStyles();
  updateTracker();
  requestAnimationFrame(drawWires);
  window.scrollTo(0,0);
  Onboarding.mostrar();
}

// ---------- Wires ----------
function drawWires(){
  const board = $("board"), svg = $("wires");
  if (!board || $("app").style.display === "none") return;
  const NS = "http://www.w3.org/2000/svg";
  svg.innerHTML = ""; paths = [];
  const bb = board.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${board.scrollWidth} ${board.scrollHeight}`);
  svg.setAttribute("width", board.scrollWidth);
  svg.setAttribute("height", board.scrollHeight);
  for (const code in byCode){
    const {data, el, main} = byCode[code];
    (data.co || []).forEach(cc => {
      const src = byCode[cc]; if (!src) return;
      const mutuo = (src.data.co || []).includes(code);
      if (mutuo && cc > code) return; // un par mutuo se dibuja una sola vez
      const r1 = src.el.getBoundingClientRect(), r2 = el.getBoundingClientRect();
      const p = document.createElementNS(NS,"path");
      p.classList.add("co");
      if (r2.left - r1.right >= 20){
        // Correquisito de un semestre anterior: curva punteada con punta
        const x1 = r1.right - bb.left, y1 = r1.top - bb.top + r1.height/2;
        const x2 = r2.left - bb.left,  y2 = r2.top - bb.top + r2.height/2;
        const dx = Math.max(24, Math.min(60, (x2-x1)/2));
        p.setAttribute("d", `M ${x1} ${y1} C ${x1+dx} ${y1}, ${x2-dx} ${y2}, ${x2-4} ${y2}`);
      } else {
        // Mismo semestre: arco punteado por el borde derecho que une ambas tarjetas
        const x = Math.max(r1.right, r2.right) - bb.left;
        const y1 = r1.top - bb.top + r1.height/2, y2 = r2.top - bb.top + r2.height/2;
        p.setAttribute("d", `M ${r1.right - bb.left} ${y1} C ${x+16} ${y1}, ${x+16} ${y2}, ${r2.right - bb.left} ${y2}`);
      }
      setArea(p, main);
      p.classList.add("themed");
      p.dataset.from = cc; p.dataset.to = code;
      svg.appendChild(p);
      paths.push(p);
    });
    data.p.forEach(pc => {
      const src = byCode[pc]; if (!src) return;
      const r1 = src.el.getBoundingClientRect(), r2 = el.getBoundingClientRect();
      const x1 = r1.right - bb.left, y1 = r1.top - bb.top + r1.height/2;
      const x2 = r2.left - bb.left,  y2 = r2.top - bb.top + r2.height/2;
      if (x2 - x1 < 20) return;
      const dx = Math.max(24, Math.min(60, (x2-x1)/2));
      const p = document.createElementNS(NS,"path");
      p.setAttribute("d", `M ${x1} ${y1} C ${x1+dx} ${y1}, ${x2-dx} ${y2}, ${x2-4} ${y2}`);
      setArea(p, main);
      p.classList.add("themed");
      p.dataset.from = pc; p.dataset.to = code;
      svg.appendChild(p);
      const tip = document.createElementNS(NS,"path");
      tip.setAttribute("d", `M ${x2-4} ${y2} l -7 -4 l 0 8 z`);
      setArea(tip, main);
      tip.classList.add("themed", "tip");
      tip.dataset.from = pc; tip.dataset.to = code;
      svg.appendChild(tip);
      paths.push(p, tip);
    });
  }
}
// Redibuja las flechas al terminar de redimensionar (debounce), no en cada evento
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(drawWires, 150);
});

// ---------- Highlight ----------
function setFocus(code){
  document.body.classList.add("focus");
  const rel = new Set([code]);
  (byCode[code].data.p || []).forEach(p => byCode[p] && rel.add(p));
  (idx.dependents[code] || []).forEach(d => rel.add(d));
  (byCode[code].data.co || []).forEach(c => byCode[c] && rel.add(c));
  (idx.coDependents[code] || []).forEach(d => rel.add(d));
  for (const c in byCode){
    byCode[c].el.classList.toggle("hi", rel.has(c));
    byCode[c].el.classList.toggle("origin", c === code);
    byCode[c].el.setAttribute("aria-pressed", String(c === pinned));
  }
  paths.forEach(p => p.classList.toggle("hi", p.dataset.from === code || p.dataset.to === code));
}
function clearFocus(){
  document.body.classList.remove("focus");
  for (const c in byCode){
    byCode[c].el.classList.remove("hi","origin");
    byCode[c].el.setAttribute("aria-pressed", "false");
  }
  paths.forEach(p => p.classList.remove("hi"));
}
document.body.addEventListener("click", () => { if (pinned){ pinned = null; clearFocus(); } });

// ---------- Avisos ----------
let toastTimer = null;
// title y body son HTML que arma el código (los datos se pasan por esc() al componerlos);
// los elementos de `list` son texto plano y se escapan aquí.
function toast(title, body, kind, list){
  const t = $("toast");
  t.className = "";
  if (kind) t.classList.add(kind);
  t.innerHTML = `<span class="t">${title}</span>${body || ""}` +
    (list && list.length ? `<div class="list">${list.map(x=>`<span>${esc(x)}</span>`).join("")}</div>` : "");
  void t.offsetWidth;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), list && list.length > 3 ? 7000 : 5200);
}
function applyPassedStyles(){
  const avail = new Set(Rules.availableNow(CAREERS[current], idx, passed));
  $("avCount").textContent = avail.size + (avail.size === 1 ? " disponible" : " disponibles");
  for (const c in byCode){
    const el = byCode[c].el;
    const isPassed = passed.has(c);
    el.classList.toggle("passed", isPassed);
    el.classList.toggle("avail", avail.has(c));
    el.setAttribute("aria-label", byCode[c].data.n + ", código " + c + (avail.has(c) ? ", disponible ahora" : "") + ". Fijar resaltado de prelaciones");
    const btn = el.querySelector(".passbtn");
    btn.setAttribute("aria-pressed", String(isPassed));
    if (isPassed){
      el.classList.remove("locked");
      btn.title = "Desmarcar esta materia";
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
}
function updateTracker(){
  const C = CAREERS[current];
  let uc = 0, n = 0;
  passed.forEach(c => { if (byCode[c]) { uc += byCode[c].data.uc; n++; } });
  const pct = Math.round(uc / C.total * 100);
  $("tUC").textContent = uc;
  $("tMat").textContent = n;
  $("tPct").textContent = pct + "%";
  $("tBar").style.width = Math.min(100, pct) + "%";
  renderPlan();
}

// ---------- Planificación (ruta crítica y simulador; estado propio, no se guarda) ----------
let critOn = false, simSel = new Set();
function renderPlan(){
  const cp = Plan.criticalPath(idx, passed);
  const chain = new Set(cp.cadena);
  for (const c in byCode) byCode[c].el.classList.toggle("crit", critOn && chain.has(c));
  $("critBtn").setAttribute("aria-pressed", String(critOn));
  $("critBtn").hidden = !cp.cadena.length;
  $("critTxt").textContent = cp.semestres
    ? "Ruta crítica: mínimo " + cp.semestres + (cp.semestres === 1 ? " semestre" : " semestres") +
      " para terminar (" + cp.cadena.map(c => byCode[c].data.n).join(" → ") + ")."
    : "Ya aprobaste todas las materias de la carrera.";
  // El simulador solo ofrece materias disponibles y descarta elecciones que ya no lo estén
  const avail = Plan.available(idx, passed);
  simSel.forEach(c => { if (!avail.includes(c)) simSel.delete(c); });
  const sim = Plan.simulate(idx, passed, simSel);
  const bad = new Set(sim.problemas.map(p => p.code));
  const list = $("simList");
  list.innerHTML = "";
  avail.forEach(c => {
    const cu = byCode[c].data;
    const lab = document.createElement("label");
    lab.className = bad.has(c) ? "bad" : "";
    lab.innerHTML = `<input type="checkbox"${simSel.has(c) ? " checked" : ""}> <span>${esc(cu.n)} · ${esc(cu.uc)} UC</span>`;
    lab.querySelector("input").addEventListener("change", e => {
      if (e.target.checked) simSel.add(c); else simSel.delete(c);
      renderPlan();
      const again = [...$("simList").querySelectorAll("input")][avail.indexOf(c)];
      if (again) again.focus();
    });
    list.appendChild(lab);
  });
  const tot = $("simTot");
  tot.textContent = avail.length
    ? "Semestre simulado: " + sim.n + " materia(s) · " + sim.uc + " UC · " + sim.th + " horas (HT " + sim.ht + ", HP " + sim.hp + ", HL " + sim.hl + ")"
    : "No hay materias disponibles para simular.";
  sim.problemas.forEach(p => {
    const w = document.createElement("span");
    w.className = "warn";
    w.textContent = byCode[p.code].data.n + ": falta " + p.faltan.join(", ");
    tot.appendChild(w);
  });
}
$("critBtn").addEventListener("click", e => { e.stopPropagation(); critOn = !critOn; renderPlan(); });
// Confirmación propia (confirm() del navegador queda bloqueado dentro de iframes/vistas previas)
let onConfirm = null;
function askConfirm(title, body, okLabel, cb){
  $("mTitle").textContent = title;
  $("mBody").textContent = body;
  $("mOk").textContent = okLabel;
  onConfirm = cb;
  $("modal").classList.add("show");
}
function closeModal(){ $("modal").classList.remove("show"); onConfirm = null; }
$("mCancel").addEventListener("click", (e) => { e.stopPropagation(); closeModal(); });
$("mOk").addEventListener("click", (e) => {
  e.stopPropagation();
  const cb = onConfirm;
  closeModal();
  if (cb) cb();
});
$("modal").addEventListener("click", (e) => { e.stopPropagation(); if (e.target === $("modal")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("modal").classList.contains("show")) closeModal(); });

function doReset(){
  passed.clear();
  applyPassedStyles(); updateTracker(); savePassed();
  toast("Progreso reiniciado", "Se desmarcaron todas las materias de esta carrera.");
}
$("tReset").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!passed.size){
    toast("No hay nada que reiniciar", "Todavía no has marcado materias en esta carrera.");
    return;
  }
  askConfirm("¿Reiniciar tu progreso?",
    "Se desmarcarán las " + passed.size + " materias aprobadas de " + CAREERS[current].title + ". Esta acción no afecta a las demás carreras.",
    "Sí, reiniciar", doReset);
});
$("backBtn").addEventListener("click", () => { location.hash = Router.format(null); });

// ---------- Rutas (#/ menú, #/<id> carrera; ver js/router.js) ----------
// Cada cambio de hash añade una entrada al historial, así Atrás/Adelante cambian de vista.
function route(){
  const id = Router.resolve(location.hash, CAREERS);
  if (id) openCareer(id); else showMenu();
  document.title = Router.title(id && CAREERS[id]);
  // Un id inexistente se reemplaza por "#/" sin añadir otra entrada al historial
  if (!id && Router.parse(location.hash).id !== null){
    try { history.replaceState(null, "", Router.format(null)); } catch (e) { /* sin History API: se deja el hash */ }
  }
}
window.addEventListener("hashchange", route);
route();
