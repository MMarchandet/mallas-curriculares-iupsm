'use strict';
// Ayudante de las pruebas (no es una prueba): carga los datos reales de js/data.js, que es un script
// clásico sin module.exports, y devuelve sus constantes. Uso: const { CAREERS } = require('../test-helpers/careers.js');
// Vive fuera de test/ porque `node --test` ejecuta como prueba todo archivo .js que esté dentro de una carpeta test/.
const fs = require('node:fs');
const path = require('node:path');

function cargarDatos() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8');
  return new Function(src + '\nreturn {CAREERS, PAL};')();
}

module.exports = cargarDatos();
