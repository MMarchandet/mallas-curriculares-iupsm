// Botones de exportar e importar el progreso (menú principal). Usa ProgresoIO (js/io.js) para validar
// y las utilidades de ui.js (esc, toast, askConfirm, showMenu), por lo que se carga después de ui.js.
(() => {
  const MAX_BYTES = 1024 * 1024;
  const msg = $("ioMsg");

  // Texto fijo y persistente (textContent: el contenido importado nunca se interpreta como HTML)
  function informar(texto){ msg.textContent = texto; }

  function exportar(){
    const progreso = {};
    let total = 0;
    for (const k in CAREERS){ progreso[k] = Progreso.load(k); total += progreso[k].size; }
    const json = JSON.stringify(ProgresoIO.exportar(CAREERS, progreso), null, 2);
    const url = URL.createObjectURL(new Blob([json], {type: "application/json"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "iupsm-progreso-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    informar("Progreso exportado: " + total + " materias aprobadas en " + Object.keys(CAREERS).length + " carreras.");
    toast("Progreso exportado", "Se descargó un archivo JSON con tus " + total + " materias aprobadas.");
  }

  // Agrupa los descartes por carrera y motivo para mostrarlos como lista legible
  function resumenDescartes(descartes){
    const grupos = {};
    descartes.forEach(d => {
      const clave = d.carrera + "|" + d.motivo;
      (grupos[clave] = grupos[clave] || {carrera: d.carrera, motivo: d.motivo, codigos: []}).codigos.push(d.codigo);
    });
    return Object.values(grupos).map(g => {
      const cods = g.codigos.filter(c => c !== null);
      const n = cods.length || 1;
      return CAREERS[g.carrera].title + ": " + n + " descartada(s), " + g.motivo +
        (cods.length ? " (" + cods.slice(0, 8).join(", ") + (cods.length > 8 ? ", …" : "") + ")" : "");
    });
  }

  function aplicar(res){
    let importadas = 0;
    for (const k in res.carreras){
      if (!Progreso.save(k, new Set(res.carreras[k]))){
        toast("No se pudo guardar el progreso importado", "El navegador bloqueó el almacenamiento local.", "err");
        return;
      }
      importadas += res.carreras[k].length;
    }
    const lineas = resumenDescartes(res.descartes);
    if (res.ignoradas.length) lineas.push("Carreras desconocidas ignoradas: " + res.ignoradas.slice(0, 5).join(", ") + (res.ignoradas.length > 5 ? ", …" : ""));
    const nDesc = res.descartes.length;
    informar("Importadas " + importadas + " materias." + (lineas.length ? " Avisos: " + lineas.join(" · ") : ""));
    showMenu();
    toast(nDesc || res.ignoradas.length ? "Importación con avisos" : "Progreso importado",
      "Se importaron <b>" + importadas + "</b> materias aprobadas" +
        (nDesc ? " y se descartaron <b>" + nDesc + "</b>:" : "."),
      nDesc || res.ignoradas.length ? "warn" : "", lineas);
  }

  function procesar(texto){
    let data;
    try { data = JSON.parse(texto); }
    catch(e){ toast("No se pudo importar", "El archivo no es un JSON válido.", "err"); informar("Importación fallida: el archivo no es un JSON válido."); return; }
    const res = ProgresoIO.validar(CAREERS, Rules, data);
    if (res.error){ toast("No se pudo importar", esc(res.error), "err"); informar("Importación fallida: " + res.error); return; }
    // Si va a reemplazar progreso existente de alguna carrera del archivo, se pide confirmación
    const existentes = Object.keys(res.carreras).filter(k => Progreso.load(k).size > 0);
    if (existentes.length){
      askConfirm("¿Sobrescribir tu progreso?",
        "El archivo reemplazará el progreso actual de: " + existentes.map(k => CAREERS[k].title).join(", ") +
        ". Las carreras que el archivo no incluye no se tocan.",
        "Sí, importar", () => aplicar(res));
    } else aplicar(res);
  }

  $("ioExport").addEventListener("click", exportar);
  $("ioImport").addEventListener("click", () => $("ioFile").click());
  $("ioFile").addEventListener("change", () => {
    const f = $("ioFile").files[0];
    $("ioFile").value = "";
    if (!f) return;
    if (f.size > MAX_BYTES){ toast("No se pudo importar", "El archivo es demasiado grande (máximo 1 MB).", "err"); return; }
    const lector = new FileReader();
    lector.onload = () => procesar(String(lector.result));
    lector.onerror = () => toast("No se pudo importar", "No se pudo leer el archivo.", "err");
    lector.readAsText(f);
  });
})();
