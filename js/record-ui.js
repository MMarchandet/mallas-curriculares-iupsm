// Panel de acciones de la materia fijada: Aprobar / Cursando / Quitar, nota y nombre de la electiva.
// Solo pinta y reenvía lo que elige la persona; las reglas las aplica js/actions.js con Registro (js/record.js).
// Se inserta justo después de la tarjeta (no dentro, porque la tarjeta ya es un botón) para que
// con Tab se llegue a él desde la tarjeta.
const PanelRegistro = (() => {
  const ID = "acts";
  const ESTADOS = {aprobada: "Aprobada", cursando: "En curso", pendiente: "Pendiente"};

  function quitar(){
    const viejo = document.getElementById(ID);
    if (viejo) viejo.remove();
  }

  // card: elemento de la tarjeta. info: {nombre, estado, admiteNota, nota (número|null), esElectiva, electiva (texto|null)}.
  // on: {estado(nuevo), nota(texto), electiva(texto), cerrar()}. foco: selector a enfocar tras pintar.
  function mostrar(card, info, on, foco){
    quitar();
    const box = document.createElement("div");
    box.id = ID;
    box.className = "acts";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Registro de " + info.nombre);
    // Aprobar y Cursando son estados (aria-pressed); Quitar es una acción, inactiva si ya está pendiente
    const btn = (st, txt) =>
      `<button type="button" data-st="${st}"` +
      (st === "pendiente" ? (info.estado === "pendiente" ? " disabled" : "") : ` aria-pressed="${info.estado === st}"`) +
      `>${txt}</button>`;
    let html =
      `<p class="st">Estado: <b>${ESTADOS[info.estado]}</b></p>` +
      `<div class="abtns">${btn("aprobada", "✓ Aprobar")}${btn("cursando", "◐ Cursando")}${btn("pendiente", "✕ Quitar")}</div>`;
    if (info.estado === "aprobada" && info.admiteNota){
      html += `<form data-f="nota"><label for="actNota">Nota (${Registro.ESCALA.aprobatoria} a ${Registro.ESCALA.max}, opcional)</label>` +
        `<div class="arow"><input id="actNota" inputmode="decimal" autocomplete="off" maxlength="4" value="${info.nota == null ? "" : esc(info.nota)}">` +
        `<button type="submit">Guardar</button></div></form>`;
    }
    if (info.esElectiva){
      html += `<form data-f="electiva"><label for="actElec">Electiva cursada (nombre)</label>` +
        `<div class="arow"><input id="actElec" autocomplete="off" maxlength="${Registro.MAX_ELECTIVA}" value="${esc(info.electiva || "")}">` +
        `<button type="submit">Guardar</button></div></form>`;
    }
    box.innerHTML = html;
    // Los clics dentro del panel no deben desfijar la materia (el body desfija al hacer clic fuera)
    box.addEventListener("click", e => e.stopPropagation());
    box.addEventListener("keydown", e => { if (e.key === "Escape"){ e.preventDefault(); on.cerrar(); } });
    box.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => on.estado(b.dataset.st)));
    box.querySelectorAll("form").forEach(f => f.addEventListener("submit", e => {
      e.preventDefault();
      on[f.dataset.f](f.querySelector("input").value);
    }));
    card.after(box);
    const el = foco && box.querySelector(foco);
    if (el) el.focus();
    return box;
  }

  // Marca un campo como inválido (lo anuncia el lector de pantalla) y lo enfoca.
  function marcarInvalido(selector){
    const el = document.querySelector("#" + ID + " " + selector);
    if (!el) return;
    el.setAttribute("aria-invalid", "true");
    el.focus();
  }

  return {mostrar, quitar, marcarInvalido};
})();
