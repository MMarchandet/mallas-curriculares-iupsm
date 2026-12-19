'use strict';
// Pruebas de la parte pura de js/share-image.js: números del progreso y posición de cada forma de la
// imagen para compartir. El dibujo en canvas se comprueba en el navegador (pruebas E2E de e2e/).
// Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Rules = require('../js/rules.js');
const Img = require('../js/share-image.js');

const CAREERS = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8') + '\nCAREERS');
const IDS = Object.keys(CAREERS);
const codigos = carrera => carrera.sem.flat().map(cu => cu.c);

// Medidor falso: cada carácter (punto de código) mide 0,6 veces el tamaño de la fuente.
const medir = (texto, fuente) => Array.from(texto).length * Number(/(\d+)px/.exec(fuente)[1]) * 0.6;

// Estado válido: aprueba materias en orden de la malla mientras cumplan requisitos (una de cada
// `paso`) y pone en curso las primeras disponibles.
function estado(carrera, paso, nCursando) {
  const idx = Rules.buildIndex(carrera);
  const aprobadas = new Set();
  codigos(carrera).forEach((c, i) => { if (i % paso === 0 && Rules.canPass(idx, aprobadas, c).ok) aprobadas.add(c); });
  const cursando = new Set(Rules.availableNow(carrera, idx, aprobadas).slice(0, nCursando));
  return { aprobadas, cursando };
}

const textos = d => d.formas.filter(f => f.tipo === 'texto');
const celdas = d => d.formas.filter(f => f.codigo);
const anchoTexto = f => medir(f.texto, f.fuente);
const izquierda = f => f.alinear === 'center' ? f.x - anchoTexto(f) / 2 : f.x;

test('resumen: UC, materias aprobadas y en curso y porcentaje (sin contar en curso las aprobadas)', () => {
  const carrera = CAREERS.civ;
  const [a, b, c] = codigos(carrera);
  const ucA = carrera.sem.flat().find(cu => cu.c === a).uc;
  const r = Img.resumen(carrera, { aprobadas: [a], cursando: [a, b, c, 'NOEXISTE'] });
  assert.deepEqual(r, {
    uc: ucA, totalUC: carrera.total, aprobadas: 1, cursando: 2, materias: codigos(carrera).length,
    pct: Math.round(ucA / carrera.total * 100),
  });
  assert.equal(Img.resumen(carrera, {}).pct, 0);
  const todas = new Set();
  Rules.approveMany(Rules.buildIndex(carrera), todas, codigos(carrera));
  assert.equal(Img.resumen(carrera, { aprobadas: todas }).pct, 100);
});

test('una celda por materia, en orden, coloreada por estado, sin solaparse y dentro de la imagen', () => {
  for (const id of IDS) {
    const carrera = CAREERS[id];
    const est = estado(carrera, 2, 3);
    const d = Img.disenar(carrera, est, { nombre: 'Ana', acento: '#1D6FB8', sitio: 'ejemplo.org' }, medir);
    assert.equal(d.ancho, 1080);
    assert.equal(d.alto, 1350);
    const cs = celdas(d);
    assert.deepEqual(cs.map(c => c.codigo), Array.from(codigos(carrera)), id);
    for (const c of cs) {
      const esperado = est.aprobadas.has(c.codigo) ? 'aprobada' : est.cursando.has(c.codigo) ? 'cursando' : 'pendiente';
      assert.equal(c.estado, esperado, id + ' ' + c.codigo);
      const color = { aprobada: Img.COLOR.aprobada, cursando: Img.COLOR.cursandoSuave, pendiente: Img.COLOR.pendiente }[esperado];
      assert.equal(c.relleno, color);
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= d.ancho && c.y + c.h <= d.alto, id + ' fuera de la imagen');
      assert.ok(c.w >= 40 && c.h >= 24, id + ' celda demasiado chica para verse en el teléfono');
    }
    for (let i = 0; i < cs.length; i++) {
      for (let j = i + 1; j < cs.length; j++) {
        const p = cs[i], q = cs[j];
        const solapa = p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
        assert.equal(solapa, false, `${id}: ${p.codigo} y ${q.codigo} se solapan`);
      }
    }
    // Una etiqueta de semestre por columna
    const romanos = textos(d).filter(t => /^[IVX]+$/.test(t.texto));
    assert.equal(romanos.length, carrera.sem.length, id);
  }
});

test('la aprobada lleva marca ✓ y la que está en curso media celda (no dependen solo del color)', () => {
  const carrera = CAREERS.sis;
  const est = estado(carrera, 1, 2);
  const d = Img.disenar(carrera, est, {}, medir);
  const checks = d.formas.filter(f => f.tipo === 'check' && !f.leyenda);
  assert.equal(checks.length, celdas(d).filter(c => c.estado === 'aprobada').length);
  const mitades = d.formas.filter(f => f.esquinas === 'izquierda' && !f.leyenda);
  assert.equal(mitades.length, est.cursando.size);
});

test('textos: carrera, nombre si lo hay, %, UC, materias, leyenda y sitio, todos dentro del ancho útil', () => {
  const carrera = CAREERS.civ;
  const est = estado(carrera, 3, 1);
  const r = Img.resumen(carrera, est);
  const d = Img.disenar(carrera, est, { nombre: 'Ana Pérez', sitio: 'mmarchandet.github.io/mallas-curriculares-iupsm' }, medir);
  const t = textos(d).map(f => f.texto);
  for (const esperado of ['Ingeniería Civil', 'Ana Pérez', r.pct + ' %', `${r.uc} / ${carrera.total} UC aprobadas`,
    `${r.aprobadas} de ${r.materias} materias aprobadas`, '1 materia en curso', 'Aprobada', 'En curso', 'Pendiente',
    'mmarchandet.github.io/mallas-curriculares-iupsm']) {
    assert.ok(t.includes(esperado), 'falta el texto ' + esperado);
  }
  for (const f of textos(d)) {
    assert.ok(izquierda(f) >= 0 && izquierda(f) + anchoTexto(f) <= d.ancho, 'texto fuera de la imagen: ' + f.texto);
    assert.ok(f.tam >= 20, 'texto ilegible: ' + f.texto);
  }
});

test('sin nombre no aparece ninguna línea de nombre', () => {
  const carrera = CAREERS.arq;
  const con = textos(Img.disenar(carrera, {}, { nombre: 'Luis' }, medir)).map(f => f.texto);
  const sin = textos(Img.disenar(carrera, {}, { nombre: null }, medir)).map(f => f.texto);
  assert.ok(con.includes('Luis'));
  assert.equal(sin.length, con.length - 1);
});

test('un nombre largo se achica y, si no cabe, se corta con "…" sin partir emojis', () => {
  const largo = 'W'.repeat(40);
  const a = Img.ajustar(largo, 40, 28, 600, 600, medir);
  assert.equal(a.tam, 28);
  assert.ok(a.texto.endsWith('…'));
  assert.ok(medir(a.texto, `600 ${a.tam}px x`) <= 600);
  const emojis = '👩🏽‍🎓'.repeat(20);
  const e = Img.ajustar(emojis, 40, 28, 600, 300, medir);
  assert.ok(e.texto.endsWith('…'));
  assert.equal(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(e.texto), false, 'no deja sustitutos sueltos');
  // Lo que cabe no se toca
  assert.deepEqual(Img.ajustar('Ana', 40, 28, 600, 936, medir), { texto: 'Ana', tam: 40 });
});

test('no modifica el estado que recibe', () => {
  const carrera = CAREERS.eln;
  const est = estado(carrera, 2, 2);
  const copia = { aprobadas: new Set(est.aprobadas), cursando: new Set(est.cursando) };
  Img.disenar(carrera, est, { nombre: 'X' }, medir);
  assert.deepEqual(est, copia);
});
