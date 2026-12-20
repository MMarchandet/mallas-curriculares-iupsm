// Modo solo lectura: al abrir "#/<id>/c/<datos>" (enlace para compartir) muestra el progreso de otra
// persona en el tablero y la lista sin tocar el propio, con una banda "Estás viendo el progreso de …".
// Es el único archivo que escribe `soloLectura` (js/state.js); mientras está activo, savePassed y las
// acciones de registro no guardan nada y avisan (js/progress-ui.js y js/actions.js). `salir` lo
// desactiva en cualquier salida (menú u otra carrera) y suelta el progreso ajeno.
// Si el enlace no es válido, una banda de aviso dice por qué y se abre la carrera propia.
const ModoCompartido = (() => {
  const banda = $("banda"), txt = $("bandaTxt"), btn = $("bandaBtn");
  let alPulsar = null; // acción del botón de la banda según lo que muestra

  function ocultar(){
    banda.hidden = true;
    banda.classList.remove("err");
    alPulsar = null;
  }

  // Banda del progreso ajeno. El nombre viene del enlace: solo con textContent, nunca como HTML.
  function mostrarAjeno(nombre){
    const b = document.createElement("b");
    b.textContent = nombre || "otra persona";
    txt.replaceChildren("Estás viendo el progreso de ", b, ". Es de solo lectura: no se guarda nada de este progreso.");
    btn.textContent = "Volver a mi progreso";
    alPulsar = () => { location.hash = Router.format(current); }; // js/nav.js reabre la carrera con el propio
    banda.setAttribute("role", "status");
    banda.hidden = false;
  }

  function mostrarError(motivo){
    txt.textContent = "No se pudo abrir el enlace compartido. " + motivo + " Se muestra tu propio progreso.";
    btn.textContent = "Cerrar aviso";
    alPulsar = ocultar;
    banda.classList.add("err");
    banda.setAttribute("role", "alert");
    banda.hidden = false;
  }

  // Lo que el enlace traía y no cuadra con la malla (Compartir.decodificar ya lo quitó): se informa
  function avisarDescartes(descartes){
    const lista = descartes.map(d => (d.codigo ? (byCode[d.codigo] ? byCode[d.codigo].data.n : d.codigo) : "Nombre") + ": " + d.motivo);
    toast("El enlace traía " + descartes.length + " dato(s) que no cuadran con la malla",
      "Se muestran sin ellos:", "warn", lista);
  }

  // Deja el modo solo lectura (y cierra el diálogo de compartir): sin banda, con el botón de compartir y sin el progreso ajeno en
  // passed/extra (el propio lo vuelve a cargar openCareer al abrir una carrera; el menú lee lo guardado).
  function salir(){
    if (soloLectura){
      passed = new Set();
      extra = Registro.vacio();
    }
    soloLectura = false;
    ocultar();
    $("shareBtn").hidden = false;
    DialogoCompartir.cerrar(); // nunca armar "Compartir mi progreso" con datos de otra ruta
  }

  // Decide con qué progreso se abre la carrera `k` (byCode ya armado). Con `datos` válidos activa el
  // modo solo lectura y devuelve {aprobadas, cursando}; sin datos, o si no son válidos (avisa el motivo
  // y deja la dirección en "#/<id>"), lo desactiva y devuelve null para abrir el progreso propio.
  function abrir(k, datos){
    salir();
    if (!datos) return null;
    const r = Compartir.decodificar(CAREERS[k], datos);
    if (!r.ok){
      mostrarError(r.error);
      try { history.replaceState(null, "", Router.format(k)); } catch (e){ /* sin History API: se deja el hash */ }
      return null;
    }
    soloLectura = true;
    $("shareBtn").hidden = true; // se comparte el progreso propio, no el ajeno
    mostrarAjeno(r.nombre);
    if (r.descartes.length) avisarDescartes(r.descartes);
    return {aprobadas: r.aprobadas, cursando: r.cursando};
  }

  btn.addEventListener("click", e => { e.stopPropagation(); if (alPulsar) alPulsar(); });

  return {abrir, salir};
})();
