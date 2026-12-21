// Flechas SVG de prelaciones y correquisitos: geometría, dibujo y marcado de las flechas de una materia.
// `paths` (las flechas dibujadas) es privado de este archivo; la selección (js/selection.js) usa
// marcarFlechas y olvidarFlechas.
let paths = [];

// Olvida las flechas dibujadas (al abrir el menú o una carrera; drawWires las vuelve a crear)
function olvidarFlechas(){
  paths = [];
}

// Curva de flecha desde el borde derecho de la tarjeta r1 hasta el izquierdo de r2 (rectángulos de
// getBoundingClientRect), en coordenadas del tablero bb. Devuelve el trazo `d` y los extremos que usa la punta.
function curva(r1, r2, bb){
  const x1 = r1.right - bb.left, y1 = r1.top - bb.top + r1.height/2;
  const x2 = r2.left - bb.left,  y2 = r2.top - bb.top + r2.height/2;
  const dx = Math.max(24, Math.min(60, (x2-x1)/2));
  return {x1, x2, y2, d: `M ${x1} ${y1} C ${x1+dx} ${y1}, ${x2-dx} ${y2}, ${x2-4} ${y2}`};
}

function drawWires(){
  const board = $("board"), svg = $("wires");
  // Sin tablero a la vista (menú abierto o vista de lista, js/view-switch.js) no se dibuja nada
  if (!board || !board.getClientRects().length) return;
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
        p.setAttribute("d", curva(r1, r2, bb).d);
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
      const {x1, x2, y2, d} = curva(r1, r2, bb);
      if (x2 - x1 < 20) return;
      const p = document.createElementNS(NS,"path");
      p.setAttribute("d", d);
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

// Resalta (.hi) las flechas que salen de `code` o llegan a él; con null las apaga todas
function marcarFlechas(code){
  paths.forEach(p => p.classList.toggle("hi", p.dataset.from === code || p.dataset.to === code));
}
