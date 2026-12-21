// Confirmación propia (confirm() del navegador queda bloqueado dentro de iframes/vistas previas).
// askConfirm(título, texto, etiqueta del botón, callback): el callback solo corre si se acepta.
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
