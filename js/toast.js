// Avisos breves (toast) en la esquina de la pantalla. Usa $ y esc de js/dom.js.
let toastTimer = null;
// title y body son HTML que arma el código (los datos se pasan por esc() al componerlos);
// los elementos de `list` son texto plano y se escapan aquí.
// Con opciones.fijo el aviso no se cierra solo y acepta clics (para avisos con botón); el siguiente aviso lo reemplaza.
function toast(title, body, kind, list, opciones){
  const t = $("toast");
  const fijo = !!(opciones && opciones.fijo);
  t.className = "";
  if (kind) t.classList.add(kind);
  if (fijo) t.classList.add("fijo");
  t.innerHTML = `<span class="t">${title}</span>${body || ""}` +
    (list && list.length ? `<div class="list">${list.map(x=>`<span>${esc(x)}</span>`).join("")}</div>` : "");
  void t.offsetWidth;
  t.classList.add("show");
  clearTimeout(toastTimer);
  if (!fijo) toastTimer = setTimeout(() => t.classList.remove("show"), list && list.length > 3 ? 7000 : 5200);
}
