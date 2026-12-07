'use strict';
// Valida la integridad de los datos de las mallas (CAREERS en js/data.js).
// Uso: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function loadCareers() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8');
  return new Function(src + '\nreturn {CAREERS, PAL};')();
}

const { CAREERS, PAL } = loadCareers();

// ---------------------------------------------------------------------------
// PENDIENTES CONOCIDOS: errores de datos detectados que esperan confirmación
// contra el pensum oficial. NO se corrigen aquí. Formato: [carrera, materia, prelación].
// Si alguno deja de ocurrir (porque se corrigió el dato), el test falla para que
// se elimine de esta lista. Cualquier problema fuera de esta lista hace fallar el test.
// ---------------------------------------------------------------------------
// Prelación a una materia del mismo semestre (o posterior).
// Incluye el ciclo de Mantenimiento 4601317 <-> 4604337 (ambas son del semestre VII).
const PENDIENTE_MISMO_SEMESTRE = [
  ['civ', '4203232', '4204232'],
  ['eln', '4401327', '4402337'],
  ['eln', '4402339', '4402329'],
  ['eln', '4403329', '4401349'],
  ['ind', '4501326', '4501346'],
  ['mnt', '4602339', '4602329'],
  ['mnt', '4601317', '4604337'],
  ['mnt', '4604337', '4601317'],
];
// Prelación a un código que no existe en la carrera.
const PENDIENTE_INEXISTENTE = [
  ['dsi', '4801237', '4802336'],
];
const clave = (k, c, p) => `${k}:${c}->${p}`;
const setPend = (lista) => new Set(lista.map(x => clave(...x)));
const pendSem = setPend(PENDIENTE_MISMO_SEMESTRE);
const pendInex = setPend(PENDIENTE_INEXISTENTE);

function indexar(C) {
  const mapa = new Map(), dup = [];
  C.sem.forEach((s, i) => s.forEach(cu => {
    if (mapa.has(cu.c)) dup.push(cu.c);
    mapa.set(cu.c, { cu, i });
  }));
  return { mapa, dup };
}

for (const [k, C] of Object.entries(CAREERS)) {
  const { mapa, dup } = indexar(C);

  test(`[${k}] códigos únicos`, () => {
    assert.deepEqual(dup, []);
  });

  test(`[${k}] la suma de uc coincide con el total`, () => {
    let suma = 0;
    mapa.forEach(({ cu }) => { suma += cu.uc; });
    assert.equal(suma, C.total);
  });

  test(`[${k}] cada materia tiene area existente y color de paleta válido`, () => {
    mapa.forEach(({ cu }) => assert.ok(C.areas[cu.a], `area inexistente ${cu.c}: ${cu.a}`));
    for (const a in C.areas) assert.ok(PAL[C.areas[a][1]], `color inválido en area ${a}`);
    assert.ok(PAL[C.color], 'color de carrera inválido');
  });

  test(`[${k}] las prelaciones existen (salvo pendientes conocidos)`, () => {
    const problemas = [], vistos = new Set();
    mapa.forEach(({ cu }) => (cu.p || []).forEach(p => {
      if (mapa.has(p)) return;
      const key = clave(k, cu.c, p);
      if (pendInex.has(key)) vistos.add(key); else problemas.push(`${cu.c} (${cu.n}) -> ${p} inexistente`);
    }));
    assert.deepEqual(problemas, []);
    const obsoletos = [...pendInex].filter(x => x.startsWith(k + ':') && !vistos.has(x));
    assert.deepEqual(obsoletos, [], 'pendiente ya corregido: quítalo de la lista');
  });

  test(`[${k}] las prelaciones apuntan a un semestre anterior (salvo pendientes conocidos)`, () => {
    const problemas = [], vistos = new Set();
    mapa.forEach(({ cu, i }) => (cu.p || []).forEach(p => {
      const t = mapa.get(p);
      if (!t || t.i < i) return;
      const key = clave(k, cu.c, p);
      if (pendSem.has(key)) vistos.add(key);
      else problemas.push(`${cu.c} (s${i + 1}) -> ${p} (s${t.i + 1})`);
    }));
    assert.deepEqual(problemas, []);
    const obsoletos = [...pendSem].filter(x => x.startsWith(k + ':') && !vistos.has(x));
    assert.deepEqual(obsoletos, [], 'pendiente ya corregido: quítalo de la lista');
  });

  test(`[${k}] sin ciclos de prelación (ignorando los pendientes conocidos)`, () => {
    const estado = {};
    const ciclos = [];
    const visitar = (c) => {
      if (estado[c] === 2) return;
      if (estado[c] === 1) { ciclos.push(c); return; }
      estado[c] = 1;
      for (const p of mapa.get(c).cu.p || []) {
        if (!mapa.has(p) || pendSem.has(clave(k, c, p))) continue;
        visitar(p);
      }
      estado[c] = 2;
    };
    mapa.forEach((_, c) => visitar(c));
    assert.deepEqual(ciclos, []);
  });

  test(`[${k}] los correquisitos (co) existen y están en el mismo semestre o uno anterior`, () => {
    const problemas = [];
    mapa.forEach(({ cu, i }) => (cu.co || []).forEach(c => {
      const t = mapa.get(c);
      if (!t) problemas.push(`${cu.c} (${cu.n}) -> co ${c} inexistente`);
      else if (t.i > i) problemas.push(`${cu.c} (s${i + 1}) -> co ${c} (s${t.i + 1}) es de un semestre posterior`);
    }));
    assert.deepEqual(problemas, []);
  });
}
