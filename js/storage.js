// Persistencia del progreso en localStorage, por carrera.
// - iupsm-passed-<id>: arreglo de códigos aprobados (formato original, se mantiene intacto).
// - iupsm-extra-<id>: {cursando:[códigos], notas:{código: nota}, electivas:{código: nombre}}.
// Nota: no se llama "Storage" para no chocar con la interfaz global del navegador.
const Progreso = {
  key(k){ return "iupsm-passed-" + k; },
  keyExtra(k){ return "iupsm-extra-" + k; },
  // Devuelve {passed: Set de códigos aprobados} o, si lo guardado no se pudo leer (dañado, con otro
  // formato o almacenamiento bloqueado), {passed: Set vacío, error: texto}. Quien llama decide cómo avisar;
  // aquí nunca se borra ni se reescribe lo guardado.
  load(k){
    try {
      const txt = localStorage.getItem(this.key(k));
      if (txt == null) return {passed: new Set()};
      const v = JSON.parse(txt);
      if (!Array.isArray(v)) return {passed: new Set(), error: "la lista de materias aprobadas guardada no tiene el formato esperado"};
      return {passed: new Set(v)};
    } catch(e){
      return {passed: new Set(), error: "no se pudo leer la lista de materias aprobadas guardada (está dañada o el navegador bloqueó el acceso)"};
    }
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
  // Errores de lectura de las dos claves de una carrera (vacío si ambas se leen bien o no existen).
  // Sirve para tratar los datos ilegibles como progreso existente y avisar de ellos.
  erroresLectura(k){
    return [this.load(k).error, this.loadExtra(k).error].filter(Boolean);
  },
  // `extra` en forma serializable (Registro.serializar). Devuelve true si se pudo guardar.
  saveExtra(k, extra){
    try { localStorage.setItem(this.keyExtra(k), JSON.stringify(extra)); return true; }
    catch(e){ return false; }
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = Progreso;
