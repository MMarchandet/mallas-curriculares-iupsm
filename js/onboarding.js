// Mini-aviso de bienvenida que se muestra una sola vez, al abrir una malla por primera vez.
// Se recuerda en localStorage (con try/catch: si el navegador lo bloquea, simplemente se muestra de nuevo).
const Onboarding = (() => {
  const KEY = "iupsm-onboarding-visto";
  function visto(){
    try { return localStorage.getItem(KEY) === "1"; } catch(e){ return false; }
  }
  function recordar(){
    try { localStorage.setItem(KEY, "1"); } catch(e){}
  }
  function mostrar(){
    if (visto() || document.getElementById("onboarding")) return;
    const box = document.createElement("div");
    box.id = "onboarding";
    box.setAttribute("role", "note");
    const txt = document.createElement("span");
    txt.textContent = "Consejo: haz clic en una materia para ver sus prelaciones y sus acciones (aprobar, cursando, " +
      "nota y nombre de la electiva); pulsa ✓ para marcarla como aprobada. " +
      "Con el teclado: Tab para moverte, Enter o espacio para fijar la materia y Escape para cerrar sus acciones.";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Entendido";
    btn.addEventListener("click", e => { e.stopPropagation(); box.remove(); recordar(); });
    box.append(txt, btn);
    document.getElementById("topbar").after(box);
  }
  return {mostrar};
})();
