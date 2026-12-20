// Utilidades del DOM que usan todos los archivos de la interfaz. Se carga antes que ellos.
const $ = id => document.getElementById(id);
// Escapa texto para insertarlo en HTML (todo dato interpolado en innerHTML pasa por aquí)
const ESC_MAP = {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"};
const esc = v => String(v).replace(/[&<>"']/g, ch => ESC_MAP[ch]);

// Descarga un Blob como archivo `nombre` (exportar el progreso, imagen para compartir)
function descargarArchivo(blob, nombre){
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Los colores de área (js/data.js) se pasan como variables; css/styles.css los adapta al tema claro u oscuro
function setArea(el, col){
  el.style.setProperty("--ml", col.m);
  el.style.setProperty("--tl", col.t);
}
