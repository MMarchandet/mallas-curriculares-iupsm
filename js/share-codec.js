// Codificación del enlace de compartir: el estado de cada materia (pendiente, cursando, aprobada)
// y un nombre opcional, en un texto corto y seguro para el hash ("#/<id>/c/<datos>").
// Lógica pura, sin DOM ni almacenamiento. Nunca lleva notas, índice ni nombres de electivas.
// Funciona como script clásico en el navegador (global Compartir) y con require() en Node.
//
// Formato de <datos> (versión 2, la que se genera):   2<estados>[.<nombre>].<control>
//   "2"        versión del formato (un carácter).
//   <estados>  base64url sin relleno de: 2 bytes de huella de la carrera (FNV-1a de sus códigos en
//              orden, plegado a 16 bits) + 2 bits por materia en el orden de la malla (semestre a
//              semestre), del bit más alto al más bajo de cada byte: 00 pendiente, 01 cursando,
//              10 aprobada (11 no se usa). Los bits sobrantes del último byte van en 0.
//   <nombre>   opcional: base64url sin relleno del nombre en UTF-8 (máx. MAX_NOMBRE unidades de texto).
//   <control>  2 caracteres base64url (12 bits) de un hash FNV-1a de todo lo anterior, incluida la
//              versión. Si el enlace llega cortado (o alterado) no cuadra: si las materias llegaron
//              completas se muestran sin nombre y con aviso (`cortado`); si no, se rechaza ("cortado").
// La versión 1 (1<estados>[.<nombre>], sin control) se sigue leyendo: son los enlaces ya compartidos.
// Todos los caracteres son A-Z a-z 0-9 - _ y ".", que no se escapan en el hash.
const Compartir = (() => {
  // Rules y Registro son globales en el navegador (se cargan antes) y se importan en Node.
  const R = typeof Rules !== "undefined" ? Rules : require("./rules.js");
  const Reg = typeof Registro !== "undefined" ? Registro : require("./record.js");

  const VERSION = "2";
  const VERSION_ANTERIOR = "1";
  const MAX_NOMBRE = 40;
  const SEP = ".";

  // Motivo de error -> texto para el usuario (única tabla de errores del enlace).
  const ERRORES = Object.freeze({
    vacio: "El enlace no trae datos de progreso.",
    version: "El enlace es de una versión que esta página no reconoce.",
    formato: "El enlace está dañado: tiene caracteres o partes que no corresponden.",
    longitud: "El enlace está incompleto o dañado: no trae una materia por cada una de la carrera.",
    cortado: "Este enlace llegó cortado. Pasa a veces al copiarlo o cuando el mensaje se divide. Pídele a quien te lo mandó que lo vuelva a enviar.",
    carrera: "El enlace no corresponde a esta carrera (o a esta versión de su malla).",
    bits: "El enlace está dañado: trae estados de materia inválidos.",
    nombre: "El enlace está dañado: el nombre no es válido.",
    codigo: "Hay materias que no existen en la carrera.",
    nombreLargo: "El nombre admite hasta " + MAX_NOMBRE + " caracteres."
  });
  const fallo = (motivo, detalle) => ({ok: false, motivo, error: ERRORES[motivo] + (detalle ? " " + detalle : "")});

  // Códigos de la carrera en el orden de la malla.
  function codigos(carrera){ return carrera.sem.flat().map(cu => cu.c); }

  // Huella de 16 bits de la lista de códigos: detecta enlaces de otra carrera o de una malla que cambió.
  function huella(lista){
    let h = 0x811c9dc5;
    const s = lista.join(",");
    for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return (h >>> 16) ^ (h & 0xffff);
  }

  // Control de 2 caracteres base64url (12 bits) de un texto: detecta enlaces cortados o alterados.
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function control(texto){
    let h = 0x811c9dc5;
    for (let i = 0; i < texto.length; i++){ h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    const v = (h >>> 20) ^ (h & 0xfff);
    return B64[v >> 6] + B64[v & 63];
  }

  function aBase64url(bytes){
    let bin = "";
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  // Devuelve un Uint8Array o null si no es base64url canónico (sin relleno ni bits sobrantes).
  function deBase64url(texto){
    if (!/^[A-Za-z0-9_-]*$/.test(texto) || texto.length % 4 === 1) return null;
    let bin;
    try { bin = atob(texto.replace(/-/g, "+").replace(/_/g, "/")); } catch (e) { return null; }
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    return aBase64url(bytes) === texto ? bytes : null;
  }

  // Limpia un nombre para mostrarlo: sin caracteres de control (C0, C1, que pasan a espacio), sin
  // marcas de dirección (U+061C, U+200E/F, U+202A-E, U+2066-9) ni espacio de ancho cero (U+200B),
  // que se eliminan; U+200D se conserva porque une los emojis compuestos. Sin sustitutos sueltos,
  // sin "<" ni ">", con los espacios unidos y recortados. No trunca.
  // NO escapa HTML (deja "&", comillas, etc.): la interfaz debe mostrar el nombre solo con
  // textContent, nunca con innerHTML ni dentro de un atributo armado como texto.
  function sanearNombre(texto){
    return String(texto == null ? "" : texto)
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
      .replace(/[\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
      .replace(/[<>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  const comoSet = v => v instanceof Set ? v : new Set(v || []);

  // Arma <datos> para el enlace. `estado` es {aprobadas, cursando} (Set o arreglo de códigos).
  // Devuelve {ok:true, texto, nombre:<nombre saneado o null>} o {ok:false, motivo, error}.
  // Rechaza (sin armar nada) códigos que no son de la carrera y nombres de más de MAX_NOMBRE.
  // Una materia aprobada que también figura en curso cuenta como aprobada (igual que Registro.estado).
  function codificar(carrera, estado, nombre){
    const lista = codigos(carrera);
    const aprobadas = comoSet(estado && estado.aprobadas), cursando = comoSet(estado && estado.cursando);
    const ajenos = [...aprobadas, ...cursando].filter(c => !lista.includes(c));
    if (ajenos.length) return fallo("codigo", [...new Set(ajenos)].join(", "));
    const limpio = sanearNombre(nombre);
    if (limpio.length > MAX_NOMBRE) return fallo("nombreLargo");

    const h = huella(lista);
    const bytes = new Uint8Array(2 + Math.ceil(lista.length / 4));
    bytes[0] = h >> 8; bytes[1] = h & 0xff;
    lista.forEach((c, i) => {
      const v = aprobadas.has(c) ? 2 : cursando.has(c) ? 1 : 0;
      bytes[2 + (i >> 2)] |= v << (6 - 2 * (i & 3));
    });
    let texto = VERSION + aBase64url(bytes);
    if (limpio) texto += SEP + aBase64url(new TextEncoder().encode(limpio));
    texto += SEP + control(texto);
    return {ok: true, texto, nombre: limpio || null};
  }

  // Lee <datos> de un enlace contra `carrera`. Devuelve {ok:false, motivo, error} si el texto está
  // dañado o es de otra versión o carrera (nunca datos a medias), o
  // {ok:true, aprobadas:Set, cursando:Set, nombre:texto|null, cortado:boolean, descartes:[{codigo, motivo}]}.
  // `cortado` (solo versión 2): el control no cuadra pero las materias llegaron completas; se devuelven
  // sin nombre, porque el corte cayó en el nombre o en el control.
  // Lo decodificado pasa por la misma depuración estricta que la importación (Rules.depurarAprobadas y
  // Registro.validarExtra); `descartes` informa lo que se quitó (codigo null: aviso sobre el nombre).
  function decodificar(carrera, texto){
    if (typeof texto !== "string" || !texto) return fallo("vacio");
    if (texto[0] === VERSION_ANTERIOR) return leer(carrera, texto.slice(1), {cortadoSiFalta: true});
    if (texto[0] !== VERSION) return fallo("version");
    const fin = texto.lastIndexOf(SEP);
    if (fin > 0 && texto.length - fin - 1 === 2 && control(texto.slice(0, fin)) === texto.slice(fin + 1)){
      return leer(carrera, texto.slice(1, fin), {});
    }
    // Control ausente o que no cuadra: si las materias llegaron completas se muestran sin nombre
    const materias = leer(carrera, texto.slice(1).split(SEP)[0], {cortadoSiFalta: true});
    if (!materias.ok) return materias.motivo === "carrera" ? materias : fallo("cortado");
    materias.cortado = true;
    return materias;
  }

  // Lee "<estados>[.<nombre>]" (sin la versión). Con cortadoSiFalta, menos bytes de los esperados se
  // informan como enlace cortado.
  function leer(carrera, cuerpo, {cortadoSiFalta}){
    const partes = cuerpo.split(SEP);
    if (partes.length > 2) return fallo("formato");
    const lista = codigos(carrera);
    const esperados = 2 + Math.ceil(lista.length / 4);
    const bytes = deBase64url(partes[0]);
    if (!bytes){
      // Un base64url que se cortó deja una cantidad imposible de caracteres
      const corto = cortadoSiFalta && /^[A-Za-z0-9_-]*$/.test(partes[0]) && partes.length === 1 && partes[0].length < Math.ceil(esperados * 4 / 3);
      return fallo(corto ? "cortado" : "formato");
    }
    if (bytes.length !== esperados) return fallo(cortadoSiFalta && bytes.length < esperados && partes.length === 1 ? "cortado" : "longitud");
    if (((bytes[0] << 8) | bytes[1]) !== huella(lista)) return fallo("carrera");

    const leidas = {aprobadas: new Set(), cursando: new Set()};
    for (let i = 0; i < (bytes.length - 2) * 4; i++){
      const v = (bytes[2 + (i >> 2)] >> (6 - 2 * (i & 3))) & 3;
      if (v === 3 || (i >= lista.length && v !== 0)) return fallo("bits");
      if (v === 2) leidas.aprobadas.add(lista[i]);
      else if (v === 1) leidas.cursando.add(lista[i]);
    }

    let nombre = null;
    const descartes = [];
    if (partes.length === 2){
      const nb = deBase64url(partes[1]);
      let crudo = null;
      try { crudo = nb && nb.length ? new TextDecoder("utf-8", {fatal: true}).decode(nb) : null; }
      catch (e) { crudo = null; /* UTF-8 inválido: se informa abajo como enlace dañado */ }
      if (crudo === null || crudo.length > MAX_NOMBRE) return fallo("nombre");
      nombre = sanearNombre(crudo) || null;
      if (nombre !== crudo) descartes.push({codigo: null, motivo: "se quitaron caracteres no permitidos del nombre"});
    }

    const idx = R.buildIndex(carrera);
    const passed = new Set(leidas.aprobadas);
    R.depurarAprobadas(idx, passed).forEach(d => descartes.push(d));
    const r = Reg.validarExtra(idx, passed, {cursando: [...leidas.cursando]});
    r.descartes.forEach(d => descartes.push(d));
    return {ok: true, aprobadas: passed, cursando: r.extra.cursando, nombre, cortado: false, descartes};
  }

  return {VERSION, MAX_NOMBRE, ERRORES, control, codificar, decodificar, sanearNombre};
})();

if (typeof module !== "undefined" && module.exports) module.exports = Compartir;
