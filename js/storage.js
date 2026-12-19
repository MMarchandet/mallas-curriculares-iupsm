// Persistencia del progreso en localStorage, por carrera.
// - iupsm-passed-<id>: arreglo de códigos aprobados (formato original, se mantiene intacto).
// - iupsm-extra-<id>: {cursando:[códigos], notas:{código: nota}, electivas:{código: nombre}}.
// Nota: no se llama "Storage" para no chocar con la interfaz global del navegador.
const Progreso = {
  key(k){ return "iupsm-passed-" + k; },
  keyExtra(k){ return "iupsm-extra-" + k; },
  // Devuelve un Set de códigos aprobados; ante datos ausentes o corruptos, un Set vacío.
  load(k){
    try {
      const v = JSON.parse(localStorage.getItem(this.key(k)) || "[]");
      return new Set(Array.isArray(v) ? v : []);
    } catch(e){ return new Set(); }
  },
  // Devuelve true si se pudo guardar y false si el navegador lo impidió.
  save(k, passed){
    try { localStorage.setItem(this.key(k), JSON.stringify([...passed])); return true; }
    catch(e){ return false; }
  },
  // Devuelve {raw} con lo guardado sin validar (null si no hay nada) o {raw:null, error} si no se
  // pudo leer. La validación contra la carrera la hace Registro.validarExtra (js/record.js).
  loadExtra(k){
    try {
      const txt = localStorage.getItem(this.keyExtra(k));
      return {raw: txt == null ? null : JSON.parse(txt)};
    } catch(e){
      return {raw: null, error: "no se pudieron leer los datos de cursando, notas y electivas (están dañados o el navegador bloqueó el acceso)"};
    }
  },
  // `extra` en forma serializable (Registro.serializar). Devuelve true si se pudo guardar.
  saveExtra(k, extra){
    try { localStorage.setItem(this.keyExtra(k), JSON.stringify(extra)); return true; }
    catch(e){ return false; }
  }
};
