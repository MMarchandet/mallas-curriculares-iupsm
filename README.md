# Mallas curriculares interactivas · IUPSM

Herramienta web que convierte los planes de estudio del Instituto Universitario Politécnico "Santiago Mariño" en mallas curriculares interactivas.

## Qué incluye

- 8 carreras: Ingeniería de Sistemas, Arquitectura (41), Civil (42), Eléctrica (43), Electrónica (44), Industrial (45), Mantenimiento Mecánico (46) y Diseño Industrial (48).
- Prelaciones conectadas con flechas y resaltado al seleccionar una materia. Los correquisitos (campo `co` en `js/data.js`: se aprueban antes o junto con la materia) se dibujan con líneas punteadas y no arrastran al desmarcar; el campo opcional `nt` muestra una nota en la tarjeta.
- Marcado de materias aprobadas (una a una o por semestre) con contador de unidades de crédito.
- Validación de prelaciones y de UC acumuladas: no permite aprobar una materia sin cumplir sus requisitos, e indica qué falta.
- Ruta crítica: calcula la cadena más larga de prelaciones pendientes y muestra el mínimo de semestres para terminar; el botón "Resaltar ruta crítica" marca esas materias en la malla. Un correquisito permite cursar ambas materias en el mismo semestre. No considera las prelaciones por UC acumuladas.
- Simulador de semestre: permite elegir materias disponibles y muestra el total de UC y horas. Avisa si una elegida no cumple prelaciones (deben estar aprobadas) o correquisitos (aprobados o elegidos juntos). Es un estado aparte: no modifica lo aprobado ni se guarda.
- Diseño adaptable a computador, tablet y teléfono. El progreso se guarda en el navegador de cada usuario.

## Uso

Es un sitio estático, sin dependencias, sin build ni servidor. Abre `index.html` con doble clic en cualquier navegador (también funciona desde `file://`). El despliegue a GitHub Pages lo hace el workflow `.github/workflows/ci.yml` desde `main`, solo si los tests pasan (Settings > Pages > Source: GitHub Actions).

## Fuente de los datos

Pensum oficial IUPSM, plan 2012-1, publicado en PDF: [42](http://www.psm.edu.ve/common/pensums/42.pdf) (Civil), [44](http://www.psm.edu.ve/common/pensums/44.pdf) (Electrónica), [45](http://www.psm.edu.ve/common/pensums/45.pdf) (Industrial), [46](http://www.psm.edu.ve/common/pensums/46.pdf) (Mantenimiento Mecánico) y [48](http://www.psm.edu.ve/common/pensums/48.pdf) (Diseño Industrial). Las prelaciones oficiales que se cruzan en el mismo semestre se modelan como correquisitos.

## Estructura

```
index.html        Estructura de la página; carga los scripts clásicos con defer
css/styles.css    Estilos
js/data.js        Datos: paleta, notas comunes y CAREERS (carreras, semestres, materias, prelaciones)
js/storage.js     Persistencia del progreso en localStorage (Progreso)
js/rules.js       Lógica pura sin DOM: prelaciones, UC acumuladas, cascada de desmarcado (Rules)
js/plan.js        Lógica pura sin DOM: ruta crítica y simulador de semestre (Plan)
js/ui.js          Interfaz: menú, malla, flechas, resaltado, avisos y accesibilidad
test/             Pruebas con el runner integrado de Node
```

El orden de carga en `index.html` importa: `data.js`, `storage.js`, `rules.js`, `plan.js` y al final `ui.js`.

## Tests

Requiere Node.js 20 o superior; no hay dependencias que instalar. Desde la raíz del repositorio:

```
node --test
```

- `test/data.test.js` valida los datos: códigos únicos por carrera, prelaciones existentes y a un semestre anterior (salvo materias con nota `nt`), correquisitos existentes y del mismo semestre o anterior, sin ciclos de prelación, suma de UC igual al total y áreas válidas.
- `test/rules.test.js` prueba la lógica de `js/rules.js`.
- `test/plan.test.js` prueba la ruta crítica y el simulador de `js/plan.js`.

## Autor

Moisés Marchandet · Estudiante de Ingeniería de Sistemas, IUPSM.

## Licencia

Copyright (c) 2026 Moisés Marchandet. Todos los derechos reservados. Ver [LICENSE](LICENSE).
