// Menú de carreras: tarjeta por carrera con su avance guardado (anillo animado) y botón "Volver al menú".
// Solo lee lo guardado (Progreso); al mostrarse suelta la materia fijada (js/selection.js).
function careerStats(k){ return Rules.stats(CAREERS[k], loadPassed(k)); }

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
  clearFocus(); reiniciarResaltado();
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
      // Datos guardados ilegibles: el avance mostrado puede no ser el real; se avisa con texto
      (Progreso.erroresLectura(k).length
        ? `<p class="readerr" role="note">⚠ No se pudo leer parte de tu progreso guardado. Ábrela para ver el detalle o importa un respaldo.</p>`
        : "") +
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

// "Volver al menú" desde una carrera: cambia el hash y js/nav.js muestra el menú
$("backBtn").addEventListener("click", () => { location.hash = Router.format(null); });
