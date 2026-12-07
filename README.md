# Mallas curriculares interactivas · IUPSM

Herramienta web que convierte los planes de estudio del Instituto Universitario Politécnico "Santiago Mariño" en mallas curriculares interactivas.

## Qué incluye

- 8 carreras: Ingeniería de Sistemas, Arquitectura (41), Civil (42), Eléctrica (43), Electrónica (44), Industrial (45), Mantenimiento Mecánico (46) y Diseño Industrial (48).
- Prelaciones conectadas con flechas y resaltado al seleccionar una materia.
- Marcado de materias aprobadas (una a una o por semestre) con contador de unidades de crédito.
- Validación de prelaciones y de UC acumuladas: no permite aprobar una materia sin cumplir sus requisitos, e indica qué falta.
- Diseño adaptable a computador, tablet y teléfono. El progreso se guarda en el navegador de cada usuario.

## Uso

Es un sitio estático, sin dependencias, sin build ni servidor. Abre `index.html` con doble clic en cualquier navegador (también funciona desde `file://`). El despliegue a GitHub Pages lo hace el workflow `.github/workflows/ci.yml` desde `main`, solo si los tests pasan (Settings > Pages > Source: GitHub Actions).

## Estructura

```
index.html        Estructura de la página; carga los scripts clásicos con defer
css/styles.css    Estilos
js/data.js        Datos: paleta, notas comunes y CAREERS (carreras, semestres, materias, prelaciones)
js/storage.js     Persistencia del progreso en localStorage (Progreso)
js/rules.js       Lógica pura sin DOM: prelaciones, UC acumuladas, cascada de desmarcado (Rules)
js/ui.js          Interfaz: menú, malla, flechas, resaltado, avisos y accesibilidad
test/             Pruebas con el runner integrado de Node
```

El orden de carga en `index.html` importa: `data.js`, `storage.js`, `rules.js` y al final `ui.js`.

## Tests

Requiere Node.js 20 o superior; no hay dependencias que instalar. Desde la raíz del repositorio:

```
node --test
```

- `test/data.test.js` valida los datos: códigos únicos por carrera, prelaciones existentes y a un semestre anterior, sin ciclos, suma de UC igual al total y áreas válidas. Los errores de datos que esperan confirmación contra el pensum oficial están en una lista explícita de pendientes conocidos dentro del propio test; cualquier problema nuevo hace fallar la prueba.
- `test/rules.test.js` prueba la lógica de `js/rules.js`.

## Autor

Moisés Marchandet · Estudiante de Ingeniería de Sistemas, IUPSM.

## Licencia

Copyright (c) 2026 Moisés Marchandet. Todos los derechos reservados. Ver [LICENSE](LICENSE).
