// Imagen del progreso para compartir (PNG de 1080×1350, legible en WhatsApp): carrera, nombre opcional,
// porcentaje de avance, UC y materias aprobadas y en curso, una mini-malla por semestre con un cuadrito
// por materia coloreado por estado, su leyenda y la dirección del sitio.
// `resumen` y `disenar` son puros (se prueban con require() en Node): calculan los números y la
// posición de cada forma; medir el ancho de un texto se recibe como función. `dibujar` y `generar`
// pintan ese diseño en un <canvas> del navegador, sin librerías. Siempre con los colores del tema claro.
const ImagenCompartir = (() => {
  // Rules es global en el navegador (se carga antes) y se importa en Node.
  const R = typeof Rules !== "undefined" ? Rules : require("./rules.js");

  const ANCHO = 1080, ALTO = 1350, MARGEN = 72;
  const FAMILIA = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  // Colores del tema claro (css/styles.css): la imagen no cambia con el modo oscuro.
  const COLOR = Object.freeze({
    fondo: "#f7f8fa", tarjeta: "#ffffff", linea: "#dfe3ea", tinta: "#14213d", suave: "#4a5568",
    marca: "#0d2a66", sobreMarca: "#ffffff", sobreMarcaSuave: "#c9d6f2",
    aprobada: "#17803f", cursando: "#1f56b8", cursandoSuave: "#eaf1fd", pendiente: "#e3e7ef", pendienteBorde: "#b9c1d0"
  });
  const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  const fuente = (tam, peso) => peso + " " + tam + "px " + FAMILIA;

  // Números del progreso: UC y materias aprobadas, en curso (sin contar las aprobadas) y % de UC.
  // `estado` es {aprobadas, cursando} (Set o arreglo de códigos); no se modifica.
  function resumen(carrera, estado){
    const aprobadas = new Set(estado && estado.aprobadas || []);
    const enCurso = new Set(estado && estado.cursando || []);
    const st = R.stats(carrera, aprobadas);
    const cursando = carrera.sem.flat().filter(cu => enCurso.has(cu.c) && !aprobadas.has(cu.c)).length;
    return {uc: st.uc, totalUC: st.totalUC, aprobadas: st.n, cursando, materias: st.mat,
            pct: st.totalUC ? Math.round(st.uc / st.totalUC * 100) : 0};
  }

  // Ajusta un texto a `maxAncho`: baja el tamaño de 2 en 2 hasta `min` y, si aún no cabe, lo corta
  // (por caracteres completos, sin partir emojis) y añade "…". Devuelve {texto, tam}.
  function ajustar(texto, tam, min, peso, maxAncho, medir){
    let t = tam;
    while (t > min && medir(texto, fuente(t, peso)) > maxAncho) t -= 2;
    if (medir(texto, fuente(t, peso)) <= maxAncho) return {texto, tam: t};
    const letras = Array.from(texto);
    while (letras.length && medir(letras.join("") + "…", fuente(t, peso)) > maxAncho) letras.pop();
    return {texto: letras.join("").trimEnd() + "…", tam: t};
  }

  // Forma de texto; `y` es la línea base.
  function texto(t, x, y, tam, peso, color, alinear){
    return {tipo: "texto", texto: t, x, y, tam, peso, color, alinear: alinear || "left", fuente: fuente(tam, peso)};
  }
  function rect(x, y, w, h, relleno, opciones){
    return Object.assign({tipo: "rect", x, y, w, h, relleno, radio: 0, borde: null, grosor: 0}, opciones);
  }

  // Cuadrito de una materia según su estado. Además del color, la aprobada lleva una marca ✓ y la
  // que está en curso, media celda rellena (no depende solo del color).
  function celda(x, y, w, h, estado){
    const radio = Math.min(8, h / 4);
    if (estado === "aprobada"){
      return [rect(x, y, w, h, COLOR.aprobada, {radio, estado}), {tipo: "check", x, y, w, h, color: COLOR.sobreMarca}];
    }
    if (estado === "cursando"){
      return [rect(x, y, w, h, COLOR.cursandoSuave, {radio, borde: COLOR.cursando, grosor: 4, estado}),
              rect(x, y, w / 2, h, COLOR.cursando, {radio, esquinas: "izquierda"})];
    }
    return [rect(x, y, w, h, COLOR.pendiente, {radio, borde: COLOR.pendienteBorde, grosor: 2, estado})];
  }

  // Diseño completo de la imagen. opciones: {nombre (texto saneado o null), acento (color de la
  // carrera), sitio (dirección corta del sitio)}. medir(texto, fuente) -> ancho en px.
  // Devuelve {ancho, alto, fondo, formas, resumen}; las celdas de la malla llevan `codigo` y `estado`.
  function disenar(carrera, estado, opciones, medir){
    const op = opciones || {};
    const res = resumen(carrera, estado);
    const aprobadas = new Set(estado && estado.aprobadas || []);
    const enCurso = new Set(estado && estado.cursando || []);
    const util = ANCHO - 2 * MARGEN;
    const formas = [];

    // Cabecera: franja de la marca con el acento de la carrera
    formas.push(rect(0, 0, ANCHO, 300, COLOR.marca));
    formas.push(rect(0, 300, ANCHO, 12, op.acento || COLOR.cursando));
    formas.push(texto("MI AVANCE EN LA MALLA CURRICULAR · IUPSM", MARGEN, 92, 28, 700, COLOR.sobreMarcaSuave));
    const tit = ajustar(carrera.title, 68, 44, 800, util, medir);
    formas.push(texto(tit.texto, MARGEN, op.nombre ? 182 : 200, tit.tam, 800, COLOR.sobreMarca));
    if (op.nombre){
      const nom = ajustar(op.nombre, 40, 28, 600, util, medir);
      formas.push(texto(nom.texto, MARGEN, 252, nom.tam, 600, COLOR.sobreMarcaSuave));
    }

    // Porcentaje grande y totales
    const pct = ajustar(res.pct + " %", 140, 90, 800, 380, medir);
    formas.push(texto(pct.texto, MARGEN, 500, pct.tam, 800, COLOR.tinta));
    const xd = MARGEN + 420, anchoD = ANCHO - MARGEN - xd;
    const lineas = [
      [res.uc + " / " + res.totalUC + " UC aprobadas", 40, 800, COLOR.tinta, 412],
      [res.aprobadas + " de " + res.materias + " materias aprobadas", 32, 600, COLOR.aprobada, 460],
      [res.cursando + (res.cursando === 1 ? " materia en curso" : " materias en curso"), 32, 600, COLOR.cursando, 504]
    ];
    lineas.forEach(([t, tam, peso, color, y]) => {
      const a = ajustar(t, tam, 24, peso, anchoD, medir);
      formas.push(texto(a.texto, xd, y, a.tam, peso, color));
    });
    formas.push(rect(MARGEN, 540, util, 28, COLOR.pendiente, {radio: 14}));
    if (res.pct > 0) formas.push(rect(MARGEN, 540, Math.max(28, util * Math.min(100, res.pct) / 100), 28, COLOR.aprobada, {radio: 14}));

    // Mini-malla: una columna por semestre, un cuadrito por materia en el orden de la malla
    const caja = {x: MARGEN, y: 600, w: util, h: 630};
    formas.push(rect(caja.x, caja.y, caja.w, caja.h, COLOR.tarjeta, {radio: 24, borde: COLOR.linea, grosor: 2}));
    formas.push(texto("Malla por semestre", caja.x + 36, caja.y + 56, 32, 800, COLOR.tinta));
    const interior = {x: caja.x + 28, w: caja.w - 56, arriba: caja.y + 132, abajo: caja.y + 530};
    const nCol = carrera.sem.length;
    const nFil = Math.max(1, ...carrera.sem.map(s => s.length));
    const colW = interior.w / nCol, filH = (interior.abajo - interior.arriba) / nFil;
    const cw = Math.min(colW - 14, 84), ch = Math.min(filH - 8, 56);
    carrera.sem.forEach((materias, i) => {
      const cx = interior.x + i * colW + colW / 2;
      formas.push(texto(ROMANOS[i] || String(i + 1), cx, caja.y + 112, 26, 700, COLOR.suave, "center"));
      materias.forEach((cu, j) => {
        const st = aprobadas.has(cu.c) ? "aprobada" : enCurso.has(cu.c) ? "cursando" : "pendiente";
        const piezas = celda(cx - cw / 2, interior.arriba + j * filH + (filH - ch) / 2, cw, ch, st);
        piezas[0].codigo = cu.c;
        piezas.forEach(p => formas.push(p));
      });
    });

    // Leyenda dentro de la caja, centrada
    const items = [["aprobada", "Aprobada"], ["cursando", "En curso"], ["pendiente", "Pendiente"]];
    const muestra = 34, sepMuestra = 12, sepItem = 44, tamLey = 28;
    const anchos = items.map(([, t]) => muestra + sepMuestra + medir(t, fuente(tamLey, 600)));
    let lx = ANCHO / 2 - (anchos.reduce((s, a) => s + a, 0) + sepItem * (items.length - 1)) / 2;
    const ly = caja.y + caja.h - 62;
    items.forEach(([st, t], i) => {
      celda(lx, ly, muestra, muestra, st).forEach(p => { p.leyenda = true; formas.push(p); });
      formas.push(texto(t, lx + muestra + sepMuestra, ly + 27, tamLey, 600, COLOR.tinta));
      lx += anchos[i] + sepItem;
    });

    // Pie: dirección del sitio
    if (op.sitio){
      const s = ajustar(op.sitio, 30, 20, 700, util, medir);
      formas.push(texto(s.texto, ANCHO / 2, 1290, s.tam, 700, COLOR.marca, "center"));
    }
    return {ancho: ANCHO, alto: ALTO, fondo: COLOR.fondo, formas, resumen: res};
  }

  // Rectángulo con esquinas redondeadas (todas, o solo las de la izquierda)
  function trazarRect(ctx, f){
    const r = Math.min(f.radio || 0, f.w / 2, f.h / 2);
    ctx.beginPath();
    if (f.esquinas === "izquierda") ctx.roundRect(f.x, f.y, f.w, f.h, [r, 0, 0, r]);
    else ctx.roundRect(f.x, f.y, f.w, f.h, r);
  }

  // Pinta un diseño de `disenar` en un contexto 2D de canvas.
  function dibujar(ctx, d){
    ctx.fillStyle = d.fondo;
    ctx.fillRect(0, 0, d.ancho, d.alto);
    d.formas.forEach(f => {
      if (f.tipo === "rect"){
        trazarRect(ctx, f);
        ctx.fillStyle = f.relleno;
        ctx.fill();
        if (f.borde){
          // El borde va por dentro de la forma, para que las celdas no se toquen
          ctx.save(); ctx.clip();
          ctx.lineWidth = f.grosor * 2; ctx.strokeStyle = f.borde; ctx.stroke();
          ctx.restore();
        }
      } else if (f.tipo === "check"){
        ctx.beginPath();
        ctx.moveTo(f.x + f.w * 0.3, f.y + f.h * 0.52);
        ctx.lineTo(f.x + f.w * 0.45, f.y + f.h * 0.7);
        ctx.lineTo(f.x + f.w * 0.72, f.y + f.h * 0.3);
        ctx.lineWidth = Math.max(3, f.h * 0.12); ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.strokeStyle = f.color; ctx.stroke();
      } else if (f.tipo === "texto"){
        ctx.font = f.fuente; ctx.fillStyle = f.color; ctx.textAlign = f.alinear; ctx.textBaseline = "alphabetic";
        ctx.fillText(f.texto, f.x, f.y);
      }
    });
  }

  // Genera el PNG en el navegador. Devuelve una promesa con el Blob (image/png).
  function generar(carrera, estado, opciones){
    const canvas = document.createElement("canvas");
    canvas.width = ANCHO; canvas.height = ALTO;
    const ctx = canvas.getContext("2d");
    const medir = (t, f) => { ctx.font = f; return ctx.measureText(t).width; };
    dibujar(ctx, disenar(carrera, estado, opciones, medir));
    return new Promise((ok, mal) => canvas.toBlob(b => b ? ok(b) : mal(new Error("el navegador no pudo crear la imagen")), "image/png"));
  }

  return {ANCHO, ALTO, COLOR, resumen, ajustar, disenar, dibujar, generar};
})();

if (typeof module !== "undefined" && module.exports) module.exports = ImagenCompartir;
