// Persistencia del progreso (materias aprobadas) en localStorage, por carrera.
// Nota: no se llama "Storage" para no chocar con la interfaz global del navegador.
const Progreso = {
  key(k){ return "iupsm-passed-" + k; },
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
  }
};
