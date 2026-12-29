'use strict';
// Pruebas de la codificación del enlace de compartir de js/share-codec.js. Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Rules = require('../js/rules.js');
const Reg = require('../js/record.js');
const Router = require('../js/router.js');
const Compartir = require('../js/share-codec.js');

const CAREERS = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8') + '\nCAREERS');
const IDS = Object.keys(CAREERS);
const codigos = carrera => carrera.sem.flat().map(cu => cu.c);

// Generador pseudoaleatorio con semilla (mulberry32), para que las pruebas sean reproducibles.
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Estado válido al azar: aprueba materias en orden de la malla si cumplen requisitos y pone en
// curso algunas de las disponibles después.
function estadoValido(carrera, rnd, prob) {
  const idx = Rules.buildIndex(carrera);
  const aprobadas = new Set();
  for (const c of codigos(carrera)) if (rnd() < prob && Rules.canPass(idx, aprobadas, c).ok) aprobadas.add(c);
  const cursando = new Set(Rules.availableNow(carrera, idx, aprobadas).filter(() => rnd() < 0.5));
  return { aprobadas, cursando };
}

// Versión 1 (sin control) del mismo enlace: así son los enlaces que ya se compartieron.
const comoV1 = texto => '1' + texto.slice(1, texto.lastIndexOf('.'));
// Agrega el control a un texto de versión 2 armado a mano.
const firmar = cuerpo => cuerpo + '.' + Compartir.control(cuerpo);
// Bytes de huella y estados de un enlace (versión 1 o 2).
const bytesDe = texto => Buffer.from(texto.slice(1).split('.')[0], 'base64url');

const ida = (carrera, estado, nombre) => {
  const r = Compartir.codificar(carrera, estado, nombre);
  assert.equal(r.ok, true, r.error);
  return r;
};

test('ida y vuelta en las 8 carreras reales con estados al azar', () => {
  assert.equal(IDS.length, 8);
  const rnd = azar(2026);
  for (const id of IDS) {
    for (let i = 0; i < 40; i++) {
      const estado = estadoValido(CAREERS[id], rnd, rnd());
      const r = Compartir.decodificar(CAREERS[id], ida(CAREERS[id], estado).texto);
      assert.equal(r.ok, true, id);
      assert.deepEqual(r.aprobadas, estado.aprobadas, id);
      assert.deepEqual(r.cursando, estado.cursando, id);
      assert.equal(r.nombre, null);
      assert.deepEqual(r.descartes, []);
    }
  }
});

test('ida y vuelta con la carrera vacía y completa', () => {
  for (const id of IDS) {
    const carrera = CAREERS[id];
    const vacia = Compartir.decodificar(carrera, ida(carrera, {}).texto);
    assert.equal(vacia.ok, true);
    assert.equal(vacia.aprobadas.size + vacia.cursando.size, 0, id);

    const todas = new Set();
    Rules.approveMany(Rules.buildIndex(carrera), todas, codigos(carrera));
    assert.equal(todas.size, codigos(carrera).length, id);
    const completa = Compartir.decodificar(carrera, ida(carrera, { aprobadas: todas }).texto);
    assert.deepEqual(completa.aprobadas, todas, id);
    assert.deepEqual(completa.descartes, [], id);
  }
});

test('acepta arreglos y deja como aprobada una materia que también figura en curso', () => {
  const carrera = CAREERS.civ;
  const [a, b] = codigos(carrera);
  const r = Compartir.decodificar(carrera, ida(carrera, { aprobadas: [a], cursando: [a, b] }).texto);
  assert.deepEqual([...r.aprobadas], [a]);
  assert.deepEqual([...r.cursando], [b]);
});

test('el enlace completo mide menos de 200 caracteres con un nombre de 40', () => {
  const nombres = ['M'.repeat(40), 'ñ'.repeat(40), '中'.repeat(40), '😀'.repeat(20), '€'.repeat(40)];
  let maximo = 0;
  for (const id of IDS) {
    const carrera = CAREERS[id];
    const todas = new Set();
    Rules.approveMany(Rules.buildIndex(carrera), todas, codigos(carrera));
    for (const nombre of nombres) {
      assert.equal(nombre.length, 40);
      const enlace = Router.format(id, { compartido: ida(carrera, { aprobadas: todas }, nombre).texto });
      maximo = Math.max(maximo, enlace.length);
      assert.ok(enlace.length <= 200, id + ': ' + enlace.length);
      assert.match(enlace, /^#\/[a-z]+\/c\/[A-Za-z0-9_.-]+$/);
    }
  }
  assert.ok(maximo > 150, 'la medición usa el peor caso: ' + maximo);
});

test('codificar rechaza códigos ajenos a la carrera y nombres largos sin armar nada', () => {
  const carrera = CAREERS.sis;
  const ajeno = Compartir.codificar(carrera, { aprobadas: ['9999999'] });
  assert.equal(ajeno.ok, false);
  assert.equal(ajeno.motivo, 'codigo');
  assert.match(ajeno.error, /9999999/);
  assert.equal(ajeno.texto, undefined);
  const largo = Compartir.codificar(carrera, {}, 'x'.repeat(41));
  assert.equal(largo.ok, false);
  assert.equal(largo.motivo, 'nombreLargo');
  assert.equal(ida(carrera, {}, '  ' + 'x'.repeat(40) + '  ').nombre, 'x'.repeat(40));
});

test('el nombre se sanea: sin HTML, controles ni marcas bidireccionales; el emoji se conserva', () => {
  const carrera = CAREERS.arq;
  const casos = [
    ['<img src=x onerror=alert(1)>Ana', 'img src=x onerror=alert(1)Ana'],
    ['<script>x</script>', 'scriptx/script'],
    ['Ana\u0000\u0007\nPérez\u202e\u0085', 'Ana Pérez'],
    ['José 🎓👩🏽‍🎓', 'José 🎓👩🏽‍🎓'],
    ['  \t  ', null],
    ['\ud83d sola', 'sola'],
    ['An\u200ba \u061cP\u200eé\u200frez\u2066', 'Ana Pérez'],
    ['👩\u200d💻 Ana', '👩\u200d💻 Ana'],
  ];
  for (const [entrada, esperado] of casos) {
    const r = ida(carrera, {}, entrada);
    assert.equal(r.nombre, esperado, JSON.stringify(entrada));
    const d = Compartir.decodificar(carrera, r.texto);
    assert.equal(d.nombre, esperado, JSON.stringify(entrada));
    assert.deepEqual(d.descartes, []);
    if (esperado) assert.doesNotMatch(d.nombre, /[<>\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/);
  }
});

test('un enlace hecho a mano con un nombre sucio se sanea y se avisa', () => {
  const carrera = CAREERS.arq;
  const base = ida(carrera, {}).texto;
  const sucio = Buffer.from('<b>Ana</b>\u0000', 'utf8').toString('base64url');
  const r = Compartir.decodificar(carrera, firmar(base.slice(0, base.lastIndexOf('.')) + '.' + sucio));
  assert.equal(r.ok, true);
  assert.equal(r.nombre, 'bAna/b');
  assert.deepEqual(r.descartes, [{ codigo: null, motivo: 'se quitaron caracteres no permitidos del nombre' }]);
});

test('las notas, el índice y las electivas nunca van en el enlace', () => {
  const carrera = CAREERS.sis;
  const idx = Rules.buildIndex(carrera);
  const aprobadas = new Set();
  Rules.approveMany(idx, aprobadas, codigos(carrera));
  const elect = codigos(carrera).find(c => Reg.esElectiva(idx.byCode[c]));
  // Un estado con notas y electivas (como el de la interfaz) produce el mismo texto que sin ellas.
  const conExtras = {
    aprobadas, cursando: new Set(),
    notas: new Map([...aprobadas].map(c => [c, 19.5])), electivas: new Map([[elect, 'Robótica']]), indice: 19.5,
  };
  const r = ida(carrera, conExtras, 'Ana');
  assert.equal(r.texto, ida(carrera, { aprobadas }, 'Ana').texto);
  const d = Compartir.decodificar(carrera, r.texto);
  assert.deepEqual(Object.keys(d).sort(), ['aprobadas', 'cortado', 'cursando', 'descartes', 'nombre', 'ok']);
  const decodificado = Buffer.from(r.texto.slice(1).split('.')[0], 'base64url');
  assert.equal(decodificado.length, 2 + Math.ceil(codigos(carrera).length / 4), 'solo huella y 2 bits por materia');
});

test('rechaza versión desconocida, texto vacío y caracteres o partes de más', () => {
  const carrera = CAREERS.ele;
  const v2 = ida(carrera, estadoValido(carrera, azar(7), 0.6), 'Ana').texto;
  const bueno = comoV1(v2);
  assert.equal(Compartir.decodificar(carrera, v2).ok, true);
  assert.equal(Compartir.decodificar(carrera, bueno).ok, true);
  const cuerpo2 = v2.slice(0, v2.lastIndexOf('.'));
  const casos = {
    vacio: ['', null, undefined, 42],
    version: ['3' + bueno.slice(1), 'x' + bueno.slice(1), '0'],
    formato: [bueno + '.QQ', bueno.slice(0, 5) + '+' + bueno.slice(6), bueno.slice(0, 5) + '=' + bueno.slice(6), firmar(cuerpo2 + '.QQ')],
    cortado: ['1', '2'],
    nombre: [bueno.split('.')[0] + '.', bueno.split('.')[0] + '.' + Buffer.from([0xff, 0xfe]).toString('base64url'),
             bueno.split('.')[0] + '.' + Buffer.from('x'.repeat(41)).toString('base64url'),
             firmar(v2.split('.')[0] + '.' + Buffer.from([0xff, 0xfe]).toString('base64url'))],
  };
  for (const [motivo, textos] of Object.entries(casos)) {
    for (const t of textos) {
      const r = Compartir.decodificar(carrera, t);
      assert.deepEqual(Object.keys(r).sort(), ['error', 'motivo', 'ok'], String(t));
      assert.equal(r.ok, false, String(t));
      assert.equal(r.motivo, motivo, String(t));
      assert.equal(r.error, Compartir.ERRORES[motivo]);
    }
  }
});

test('versión 1: rechaza datos truncados o alargados', () => {
  const carrera = CAREERS.mnt;
  const bueno = comoV1(ida(carrera, estadoValido(carrera, azar(11), 0.5)).texto);
  for (let corte = 1; corte < bueno.length; corte++) {
    const r = Compartir.decodificar(carrera, bueno.slice(0, corte));
    assert.equal(r.ok, false, 'corte ' + corte);
    assert.ok(['formato', 'cortado'].includes(r.motivo), r.motivo);
  }
  assert.equal(Compartir.decodificar(carrera, bueno + 'AAAA').motivo, 'longitud');
});

test('versión 2: todo corte se detecta; si las materias llegaron completas se muestran sin nombre', () => {
  for (const id of IDS) {
    const carrera = CAREERS[id];
    const estado = estadoValido(carrera, azar(id.length * 31), 0.5);
    for (const nombre of [undefined, 'Ana Pérez', '😀'.repeat(20)]) {
      const bueno = ida(carrera, estado, nombre).texto;
      const largoMaterias = 1 + bytesDe(bueno).toString('base64url').length;
      for (let corte = 1; corte < bueno.length; corte++) {
        const r = Compartir.decodificar(carrera, bueno.slice(0, corte));
        const donde = id + ' ' + nombre + ' corte ' + corte;
        if (corte < largoMaterias) {
          assert.equal(r.ok, false, donde);
          assert.equal(r.motivo, 'cortado', donde);
        } else {
          assert.equal(r.ok, true, donde);
          assert.equal(r.cortado, true, donde);
          assert.equal(r.nombre, null, donde);
          assert.deepEqual(r.aprobadas, estado.aprobadas, donde);
          assert.deepEqual(r.cursando, estado.cursando, donde);
        }
      }
      const entero = Compartir.decodificar(carrera, bueno);
      assert.equal(entero.cortado, false);
      assert.equal(entero.nombre, nombre || null);
    }
  }
});

test('versión 2: el control cubre todo el texto y un enlace de otra carrera se sigue informando como tal', () => {
  const carrera = CAREERS.civ;
  const bueno = ida(carrera, {}, 'Ana').texto;
  assert.match(bueno, /^2[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{2}$/);
  // Cambiar una letra del nombre rompe el control: se muestran las materias, sin nombre y con aviso
  const partes = bueno.split('.');
  const otroNombre = [partes[0], Buffer.from('Ane').toString('base64url'), partes[2]].join('.');
  const r = Compartir.decodificar(carrera, otroNombre);
  assert.equal(r.ok, true);
  assert.equal(r.cortado, true);
  assert.equal(r.nombre, null);
  assert.equal(Compartir.decodificar(CAREERS.ele, ida(CAREERS.eln, {}).texto).motivo, 'carrera');
  assert.equal(Compartir.decodificar(CAREERS.ele, ida(CAREERS.eln, {}).texto.slice(0, -1)).motivo, 'carrera');
  assert.equal(Compartir.control('2abc').length, 2);
});

test('los enlaces de la versión 1 ya compartidos se siguen leyendo igual', () => {
  const carrera = CAREERS.civ;
  const estado = estadoValido(carrera, azar(5), 0.6);
  const v1 = comoV1(ida(carrera, estado, 'Ana Pérez').texto);
  assert.equal(v1[0], '1');
  const r = Compartir.decodificar(carrera, v1);
  assert.equal(r.ok, true);
  assert.equal(r.cortado, false);
  assert.equal(r.nombre, 'Ana Pérez');
  assert.deepEqual(r.aprobadas, estado.aprobadas);
});

test('rechaza estados inválidos (11) y bits de relleno distintos de cero', () => {
  const carrera = CAREERS.civ; // 66 materias: el último byte usa 2 de sus 4 pares de bits
  const n = codigos(carrera).length;
  const bytes = bytesDe(ida(carrera, {}).texto);
  const con = (i, v) => { const b = Buffer.from(bytes); b[i] |= v; return '1' + b.toString('base64url'); };
  assert.equal(Compartir.decodificar(carrera, con(2, 0b11000000)).motivo, 'bits');
  assert.equal(n % 4, 2);
  assert.equal(Compartir.decodificar(carrera, con(bytes.length - 1, 0b00000010)).motivo, 'bits');
  assert.equal(Compartir.decodificar(carrera, con(bytes.length - 1, 0b00100000)).ok, true);
});

test('rechaza el enlace de otra carrera, incluso con la misma cantidad de materias', () => {
  assert.equal(codigos(CAREERS.ele).length, codigos(CAREERS.eln).length);
  const texto = ida(CAREERS.eln, {}).texto;
  assert.equal(Compartir.decodificar(CAREERS.ele, texto).motivo, 'carrera');
  assert.equal(Compartir.decodificar(CAREERS.sis, texto).motivo, 'longitud');
  for (const id of IDS) {
    const t = ida(CAREERS[id], {}).texto;
    for (const otro of IDS) if (otro !== id) assert.equal(Compartir.decodificar(CAREERS[otro], t).ok, false, id + ' en ' + otro);
  }
});

test('un estado imposible se depura como en la importación y se informa lo descartado', () => {
  const carrera = CAREERS.sis;
  const lista = codigos(carrera);
  const idx = Rules.buildIndex(carrera);
  // Matemática II aprobada sin Matemática I; Física I en curso sin Matemática I.
  const r = Compartir.decodificar(carrera, ida(carrera, { aprobadas: ['4701242'], cursando: ['4702232'] }).texto);
  assert.equal(r.ok, true);
  assert.equal(r.aprobadas.size + r.cursando.size, 0);
  assert.deepEqual(r.descartes.map(d => d.codigo).sort(), ['4701242', '4702232']);
  assert.ok(r.descartes.every(d => typeof d.motivo === 'string' && d.motivo));

  // Tan estricto como la importación: Metodología de la investigación II (exige 97 UC) con solo su
  // prelación aprobada se descarta por UC, aunque sus prelaciones se cumplan.
  const uc = Compartir.decodificar(carrera, ida(carrera, { aprobadas: ['4703121', '4701236'] }).texto);
  assert.equal(Rules.reqUC(idx.byCode['4701236']), 97);
  assert.deepEqual([...uc.aprobadas], ['4703121']);
  assert.deepEqual(uc.descartes, [{ codigo: '4701236', motivo: 'no cumple prelaciones, correquisitos o UC exigidas' }]);

  // Al azar: el resultado es exactamente lo que deja la depuración y todo lo quitado se informa.
  const rnd = azar(99);
  for (let i = 0; i < 50; i++) {
    const aprobadas = lista.filter(() => rnd() < 0.4), cursando = lista.filter(() => rnd() < 0.2);
    const d = Compartir.decodificar(carrera, ida(carrera, { aprobadas, cursando }).texto);
    const esperadas = new Set(aprobadas);
    const quitadas = Rules.depurarAprobadas(idx, esperadas);
    const ext = Reg.validarExtra(idx, esperadas, { cursando: cursando.filter(c => !aprobadas.includes(c)) });
    assert.deepEqual(d.aprobadas, esperadas);
    assert.deepEqual(d.cursando, ext.extra.cursando);
    assert.equal(d.descartes.length, quitadas.length + ext.descartes.length);
  }
});

test('alterar los bits de una materia nunca descarta nada en silencio', () => {
  // Para cada carrera, sobre el estado vacío y el completo, se fuerza cada materia a cada estado
  // (pendiente, cursando, aprobada) directamente en los bytes: lo que se pidió y no quedó debe estar
  // en `descartes`, y lo que quedó debe cumplir sus requisitos.
  for (const id of IDS) {
    const carrera = CAREERS[id];
    const lista = codigos(carrera);
    const idx = Rules.buildIndex(carrera);
    const todas = new Set();
    Rules.approveMany(idx, todas, lista);
    for (const base of [new Set(), todas]) {
      const bytes = bytesDe(ida(carrera, { aprobadas: base }).texto);
      lista.forEach((codigo, i) => {
        for (const v of [0, 1, 2]) {
          const b = Buffer.from(bytes);
          const desp = 6 - 2 * (i % 4);
          b[2 + (i >> 2)] = (b[2 + (i >> 2)] & ~(3 << desp)) | (v << desp);
          const pedidas = { aprobadas: [], cursando: [] };
          lista.forEach((c, j) => {
            const w = (b[2 + (j >> 2)] >> (6 - 2 * (j % 4))) & 3;
            if (w === 2) pedidas.aprobadas.push(c); else if (w === 1) pedidas.cursando.push(c);
          });
          const d = Compartir.decodificar(carrera, '1' + b.toString('base64url'));
          const donde = id + ' ' + codigo + '=' + v;
          assert.equal(d.ok, true, donde);
          const informadas = new Set(d.descartes.map(x => x.codigo));
          const perdidas = [...pedidas.aprobadas.filter(c => !d.aprobadas.has(c)),
                            ...pedidas.cursando.filter(c => !d.cursando.has(c))];
          assert.deepEqual(perdidas.filter(c => !informadas.has(c)), [], donde);
          assert.equal(informadas.size, perdidas.length, donde);
          for (const c of d.aprobadas) {
            const sin = new Set(d.aprobadas); sin.delete(c);
            assert.equal(Rules.canPass(idx, sin, c).ok, true, donde + ': ' + c + ' aprobada sin requisitos');
          }
          for (const c of d.cursando) assert.equal(Rules.canPass(idx, d.aprobadas, c).ok, true, donde + ': ' + c + ' en curso sin requisitos');
        }
      });
    }
  }
});
