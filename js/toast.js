// Avisos breves (toast) en la esquina de la pantalla. Usa $ y esc de js/dom.js.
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
