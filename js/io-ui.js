// Botones de exportar e importar el progreso (menú principal). Usa ProgresoIO (js/io.js) y
// Registro (js/record.js) para validar y las utilidades de la interfaz (esc de js/dom.js, toast de js/toast.js,
// askConfirm de js/confirm.js y showMenu de js/menu.js), por lo que se carga después de ellos.
(() => {
  const MAX_BYTES = 1024 * 1024;
  const msg = $("ioMsg");

  // Texto fijo y persistente (textContent: el contenido importado nunca se interpreta como HTML)
  function informar(texto){ msg.textContent = texto; }

  // Cursando, notas y electivas guardados de una carrera, validados contra sus aprobadas.
  // Devuelve {extra, descartes} (ver Registro.validarExtra); un error de lectura cuenta como descarte.
  function extraGuardado(k, passed){
    return Registro.desdeGuardado(Rules.buildIndex(CAREERS[k]), passed, Progreso.loadExtra(k));
  }

  function exportar(){
    const progreso = {}, extras = {}, omitidos = [];
    let total = 0, cursando = 0, notas = 0;
    for (const k in CAREERS){
      const leido = Progreso.load(k);
      progreso[k] = leido.passed;
      if (leido.error){
        // Sin las aprobadas no se pueden validar en curso, notas ni electivas: un único motivo,
        // sin listar cada dato como "no aprobada", y la carrera se exporta vacía.
        omitidos.push({carrera: k, codigo: null, motivo: leido.error + "; no se exportó el progreso de esta carrera"});
        extras[k] = Registro.vacio();
      } else {
        const r = extraGuardado(k, progreso[k]);
        r.descartes.forEach(d => omitidos.push({carrera: k, codigo: d.codigo, motivo: d.motivo}));
        extras[k] = r.extra;
      }
      total += progreso[k].size; cursando += extras[k].cursando.size; notas += extras[k].notas.size;
    }
    const json = JSON.stringify(ProgresoIO.exportar(CAREERS, progreso, extras), null, 2);
    const url = URL.createObjectURL(new Blob([json], {type: "application/json"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "iupsm-progreso-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const detalle = total + " materias aprobadas, " + cursando + " en curso y " + notas + " notas";
    // Lo guardado que no es válido no se exporta; se avisa qué quedó fuera y por qué
    const lineas = resumenDescartes(omitidos);
    informar("Progreso exportado: " + detalle + " en " + Object.keys(CAREERS).length + " carreras." +
      (lineas.length ? " No se incluyeron datos no válidos: " + lineas.join(" · ") : ""));
    toast(lineas.length ? "Progreso exportado con avisos" : "Progreso exportado",
      "Se descargó un archivo JSON con " + detalle + "." +
        (lineas.length ? " No se incluyeron <b>" + omitidos.length + "</b> datos guardados no válidos:" : ""),
      lineas.length ? "warn" : "", lineas);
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

  // Avisa de un guardado fallido diciendo qué carreras quedaron completas, cuáles a medias y cuáles sin tocar.
  function avisarGuardadoFallido(ids, completas, aMedias){
    const titulo = k => CAREERS[k].title;
    const sinTocar = ids.filter(k => !completas.includes(k) && !aMedias.includes(k));
    const lineas = [];
    if (completas.length) lineas.push("Guardadas por completo: " + completas.map(titulo).join(", "));
    if (aMedias.length) lineas.push("A medias (se guardaron las aprobadas, pero no en curso, notas ni electivas): " + aMedias.map(titulo).join(", "));
    if (sinTocar.length) lineas.push("Sin cambios: " + sinTocar.map(titulo).join(", "));
    informar("Importación incompleta: el navegador bloqueó el almacenamiento local. " + lineas.join(" · "));
    showMenu();
    toast("No se pudo guardar todo el progreso importado", "El navegador bloqueó el almacenamiento local (¿modo privado o sin espacio?). Así quedó cada carrera:", "err", lineas);
  }

  function aplicar(res){
    let importadas = 0;
    const quitadasPrevias = [], completas = [], ids = Object.keys(res.carreras);
    for (const k in res.carreras){
      const passed = new Set(res.carreras[k]);
      let extra = res.extras && res.extras[k];
      // Lo guardado que no se podía leer se reemplaza: se informa, nunca en silencio
      Progreso.erroresLectura(k).forEach(e => quitadasPrevias.push({carrera: k, codigo: null, motivo: "dato previo ilegible reemplazado: " + e}));
      if (!extra){
        // Versión 1: el archivo no trae cursando, notas ni electivas; se conservan los guardados
        // que sigan siendo válidos con las nuevas aprobadas y se avisa de los que no
        // (el error de lectura ya se informó arriba).
        const r = Registro.validarExtra(Rules.buildIndex(CAREERS[k]), passed, Progreso.loadExtra(k).raw);
        r.descartes.forEach(d => quitadasPrevias.push({carrera: k, codigo: d.codigo, motivo: "dato previo quitado: " + d.motivo}));
        extra = Registro.serializar(r.extra);
      }
      if (!Progreso.save(k, passed)){ avisarGuardadoFallido(ids, completas, []); return; }
      if (!Progreso.saveExtra(k, extra)){ avisarGuardadoFallido(ids, completas, [k]); return; }
      completas.push(k);
      importadas += res.carreras[k].length;
    }
    const lineas = resumenDescartes(res.descartes.concat(quitadasPrevias));
    if (res.ignoradas.length) lineas.push("Carreras desconocidas ignoradas: " + res.ignoradas.slice(0, 5).join(", ") + (res.ignoradas.length > 5 ? ", …" : ""));
    const nDesc = res.descartes.length + quitadasPrevias.length;
    informar("Importadas " + importadas + " materias." + (lineas.length ? " Avisos: " + lineas.join(" · ") : ""));
    showMenu();
    toast(nDesc || res.ignoradas.length ? "Importación con avisos" : "Progreso importado",
      "Se importaron <b>" + importadas + "</b> materias aprobadas" +
        (res.version === 1 ? " (archivo de la versión 1, sin cursando ni notas)" : "") +
        (nDesc ? " y se descartaron <b>" + nDesc + "</b> datos:" : "."),
      nDesc || res.ignoradas.length ? "warn" : "", lineas);
  }

  function procesar(texto){
    let data;
    try { data = JSON.parse(texto); }
    catch(e){ toast("No se pudo importar", "El archivo no es un JSON válido.", "err"); informar("Importación fallida: el archivo no es un JSON válido."); return; }
    const res = ProgresoIO.validar(CAREERS, Rules, data);
    if (res.error){ toast("No se pudo importar", esc(res.error), "err"); informar("Importación fallida: " + res.error); return; }
    // Si va a reemplazar progreso existente de alguna carrera del archivo, se pide confirmación
    const existentes = Object.keys(res.carreras).filter(k => {
      // Datos ilegibles (aprobadas o en curso/notas/electivas) también cuentan como progreso existente:
      // no se sobrescriben sin preguntar
      if (Progreso.erroresLectura(k).length) return true;
      const passed = Progreso.load(k).passed;
      return passed.size > 0 || Registro.tieneDatos(extraGuardado(k, passed).extra);
    });
    if (existentes.length){
      askConfirm("¿Sobrescribir tu progreso?",
        "El archivo reemplazará el progreso actual de: " + existentes.map(k => CAREERS[k].title).join(", ") +
        (res.version === 1
          ? ". Es un archivo de la versión 1: reemplaza las aprobadas y conserva tus materias en curso, notas y electivas que sigan siendo válidas."
          : " (aprobadas, en curso, notas y electivas).") +
        " Las carreras que el archivo no incluye no se tocan.",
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
