// Tema claro/oscuro. Sin elección guardada se sigue el del sistema (prefers-color-scheme);
// al usar el interruptor se fija y se recuerda en localStorage. Se carga en <head>, sin defer,
// para aplicar el tema antes del primer pintado y evitar el parpadeo.
(function(){
  const KEY = "iupsm-tema";
  const root = document.documentElement;
  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function leer(){
    try { const v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; }
    catch(e){ return null; }
  }
  function guardar(v){
    try { localStorage.setItem(KEY, v); } catch(e){ /* sin almacenamiento: el cambio vale solo en esta sesión */ }
  }
  function efectivo(){
    return root.dataset.theme || (mq && mq.matches ? "dark" : "light");
  }
  function pintarBoton(){
    const b = document.getElementById("themeBtn");
    if (!b) return;
    const oscuro = efectivo() === "dark";
    b.textContent = oscuro ? "Modo claro" : "Modo oscuro";
    b.setAttribute("aria-label", oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
  }

  const previo = leer();
  if (previo) root.dataset.theme = previo;

  document.addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("themeBtn");
    if (!b) return;
    b.addEventListener("click", () => {
      const nuevo = efectivo() === "dark" ? "light" : "dark";
      root.dataset.theme = nuevo;
      guardar(nuevo);
      pintarBoton();
    });
    if (mq && mq.addEventListener) mq.addEventListener("change", pintarBoton);
    pintarBoton();
  });
})();
