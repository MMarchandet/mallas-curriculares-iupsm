# Mallas curriculares interactivas · IUPSM

Herramienta web que convierte los planes de estudio del Instituto Universitario Politécnico "Santiago Mariño" en mallas curriculares interactivas.

## Qué incluye

- 8 carreras: Ingeniería de Sistemas, Arquitectura (41), Civil (42), Eléctrica (43), Electrónica (44), Industrial (45), Mantenimiento Mecánico (46) y Diseño Industrial (48).
- Prelaciones conectadas con flechas y resaltado al seleccionar una materia. Los correquisitos (campo `co` en `js/data.js`: se aprueban antes o junto con la materia) se dibujan con líneas punteadas y no arrastran al desmarcar; el campo opcional `nt` muestra una nota en la tarjeta.
- Marcado de materias aprobadas (una a una o por semestre) con contador de unidades de crédito.
- Validación de prelaciones y de UC acumuladas: no permite aprobar una materia sin cumplir sus requisitos, e indica qué falta.
- Diseño adaptable a computador, tablet y teléfono. El progreso se guarda en el navegador de cada usuario.
- Modo claro y oscuro: sigue la preferencia del sistema (`prefers-color-scheme`) y el botón de la esquina superior derecha la sobrescribe; la elección se recuerda en `localStorage` (clave `iupsm-tema`). Todos los colores son variables CSS; los de área salen de `PAL` en `js/data.js` y se aclaran/oscurecen en CSS, así que añadir un color a `PAL` no requiere tocar el tema. El contraste de texto es de al menos 4.5:1 en ambos modos (incluidas las materias aprobadas y bloqueadas). Requiere un navegador con `light-dark()` y `color-mix()` (Chrome/Edge 123+, Firefox 120+, Safari 17.5+); en uno anterior la malla no se ve bien.
- Impresión o PDF (Ctrl+P): hoja A4 horizontal con el tablero de la carrera completo en una página, leyenda y colores conservados, siempre en tema claro y sin botones ni controles; las tarjetas no se cortan entre páginas y las notas pasan a la hoja siguiente. Activa «Gráficos de fondo» si tu navegador no lo hace solo.

## Uso

Es un sitio estático, sin dependencias, sin build ni servidor. Abre `index.html` con doble clic en cualquier navegador (también funciona desde `file://`). El despliegue a GitHub Pages lo hace el workflow `.github/workflows/ci.yml` desde `main`, solo si los tests pasan (Settings > Pages > Source: GitHub Actions).

## Fuente de los datos

Pensum oficial IUPSM, plan 2012-1, publicado en PDF: [42](http://www.psm.edu.ve/common/pensums/42.pdf) (Civil), [44](http://www.psm.edu.ve/common/pensums/44.pdf) (Electrónica), [45](http://www.psm.edu.ve/common/pensums/45.pdf) (Industrial), [46](http://www.psm.edu.ve/common/pensums/46.pdf) (Mantenimiento Mecánico) y [48](http://www.psm.edu.ve/common/pensums/48.pdf) (Diseño Industrial). Las prelaciones oficiales que se cruzan en el mismo semestre se modelan como correquisitos.

## Estructura

```
index.html        Estructura de la página; carga los scripts clásicos con defer
css/styles.css    Estilos (variables de tema claro/oscuro y @media print)
js/data.js        Datos: paleta, notas comunes y CAREERS (carreras, semestres, materias, prelaciones)
js/storage.js     Persistencia del progreso en localStorage (Progreso)
js/rules.js       Lógica pura sin DOM: prelaciones, UC acumuladas, cascada de desmarcado (Rules)
js/theme.js       Tema claro/oscuro: preferencia guardada e interruptor (se carga en <head>, sin defer)
js/ui.js          Interfaz: menú, malla, flechas, resaltado, avisos y accesibilidad
test/             Pruebas con el runner integrado de Node
```

`theme.js` va en `<head>` para evitar el parpadeo al abrir. El orden de carga del resto en `index.html` importa: `data.js`, `storage.js`, `rules.js` y al final `ui.js`.

## Tests

Requiere Node.js 20 o superior; no hay dependencias que instalar. Desde la raíz del repositorio:

```
node --test
```

- `test/data.test.js` valida los datos: códigos únicos por carrera, prelaciones existentes y a un semestre anterior (salvo materias con nota `nt`), correquisitos existentes y del mismo semestre o anterior, sin ciclos de prelación, suma de UC igual al total y áreas válidas.
- `test/rules.test.js` prueba la lógica de `js/rules.js`.

## Autor

Moisés Marchandet · Estudiante de Ingeniería de Sistemas, IUPSM.

## Licencia

Copyright (c) 2026 Moisés Marchandet. Todos los derechos reservados. Ver [LICENSE](LICENSE).
