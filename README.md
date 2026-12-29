# Mallas curriculares interactivas · IUPSM

Herramienta web que convierte los planes de estudio del Instituto Universitario Politécnico "Santiago Mariño" en mallas curriculares interactivas.

## Qué incluye

- 8 carreras: Ingeniería de Sistemas (47), Arquitectura (41), Civil (42), Eléctrica (43), Electrónica (44), Industrial (45), Mantenimiento Mecánico (46) y Diseño Industrial (48).
- Prelaciones conectadas con flechas y resaltado al seleccionar una materia. Los correquisitos (campo `co` en `js/data.js`: se aprueban antes o junto con la materia) se dibujan con líneas punteadas y no arrastran al desmarcar; el campo opcional `nt` muestra una nota en la tarjeta.
- Marcado de materias aprobadas (una a una o por semestre) con contador de unidades de crédito.
- Tres estados por materia: pendiente, en curso ("cursando") o aprobada. Al fijar una materia (clic, toque, o Enter/espacio con el teclado) aparece debajo un panel con los botones Aprobar, Cursando y Quitar (de al menos 40 px de alto, también en el teléfono); Escape lo cierra. Marcar una materia como en curso exige lo mismo que aprobarla (prelaciones aprobadas, correquisitos aprobados o cursados a la vez y UC exigidas). Las materias en curso llevan la etiqueta "EN CURSO" y un anillo azul (no dependen solo del color), tienen entrada en la leyenda y un contador "N cursando · X UC". Aprobar una materia en curso la pasa a aprobada.
- Cascada al desmarcar: quitar una aprobada desmarca las aprobadas que dependían de ella por prelación, quita de "en curso" las que dejaron de cumplir sus requisitos (prelaciones o UC) y borra las notas de las materias que ya no están aprobadas; un aviso lista todo lo que se perdió.
- Notas e índice académico: cada materia aprobada admite una nota opcional (entero o con un decimal, con punto o coma). El índice académico es el promedio de las notas ponderado por UC, se muestra con 2 decimales en la barra de progreso junto con cuántas materias tienen nota. **Supuesto configurable:** escala de 1 a 20 con nota aprobatoria 10, definida en la constante `ESCALA` de `js/record.js`; una nota menor que la aprobatoria se rechaza con aviso, porque la materia está aprobada. Las materias de 0 UC (servicio comunitario) no llevan nota: no se muestra el campo y no cuentan en el índice.
- Electivas: en las materias electivas (nombre que empieza por "Electiva" o prelación `*`) se puede escribir el nombre de la electiva cursada (hasta 80 caracteres), que se muestra en la tarjeta.
- Validación de prelaciones y de UC acumuladas: no permite aprobar una materia sin cumplir sus requisitos, e indica qué falta.
- Materias disponibles ahora: las no aprobadas cuyas prelaciones, correquisitos aprobables y UC exigidas ya se cumplen se marcan con borde verde y la etiqueta "DISPONIBLE" (no depende solo del color), tienen entrada en la leyenda y un contador "N disponibles".
- Búsqueda por nombre o código, sin distinguir tildes ni mayúsculas: atenúa las materias que no coinciden. Se maneja con teclado (Enter salta a la primera coincidencia, Escape o el botón "Limpiar" borran la búsqueda).
- Ruta crítica: calcula la cadena más larga de prelaciones pendientes y muestra el mínimo de semestres para terminar; el botón "Resaltar ruta crítica" marca esas materias en el tablero y en la vista de lista (con la etiqueta «★ Ruta crítica»). Un correquisito permite cursar ambas materias en el mismo semestre. No considera las prelaciones por UC acumuladas. El mínimo de semestres también respeta el tope de 21 UC por semestre del reglamento (sin excepciones): es el mayor entre la cadena de prelaciones y las UC pendientes divididas entre 21, redondeado hacia arriba; cuando manda el tope, el mensaje lo explica (por ejemplo, Mantenimiento Mecánico desde cero: cadena de 7 semestres, pero 184 UC exigen 9). Es un mínimo: no reparte las materias semestre a semestre. El valor está en la constante `MAX_UC` de `js/plan.js`.
- Simulador de semestre: permite elegir materias disponibles y muestra el total de UC y horas. Avisa si una elegida no cumple prelaciones (deben estar aprobadas) o correquisitos (aprobados o elegidos juntos), y si las elegidas pasan del máximo de 21 UC por semestre (solo avisa, no impide elegirlas). El contador de materias en curso también avisa, en rojo, si pasan de 21 UC. Es un estado aparte: no modifica lo aprobado ni se guarda.
- Vista de lista para pantallas estrechas: cada semestre es un desplegable (`<details>`) con su contador de materias y UC aprobadas, una barra de avance y el botón de aprobar o desmarcar el semestre completo, y una fila por materia con nombre, código, UC, estado en texto (aprobada, en curso, disponible o bloqueada, con lo que falta), prelaciones y la nota de la materia si la tiene. Tocar una fila abre el mismo panel de acciones que el tablero (Aprobar, Cursando, Quitar, nota y electiva); además, la lista muestra solo lo relacionado con esa materia: sus prelaciones («◀ Prelación de…», con «ya aprobada» si corresponde), lo que desbloquea («▶ Se desbloquea con…») y sus correquisitos («⇄ Correquisito»), cada una con su etiqueta y su color, abre solo los semestres que las tienen y oculta las demás materias (cada semestre dice cuántas; si la materia no tiene ninguna relación, la lista queda completa y el resumen lo dice); bajo el panel, un resumen «Necesita / Desbloquea» tiene un botón por materia que lleva a ella y la fija. Tocar fuera o Escape desfija y deja la lista y sus semestres como estaban y la búsqueda oculta las filas que no coinciden y abre sus semestres. El botón «Vista de lista» (`aria-pressed`) cambia entre tablero y lista; sin elección se abre la lista si la ventana mide menos de 700 px de ancho y el tablero si no, y la elección se recuerda en `localStorage` (clave `iupsm-vista`), así que cambiar el tamaño de la ventana ya no la alterna. Con la lista no se dibujan las flechas y la página no tiene scroll horizontal; al imprimir desde la lista se imprime el tablero.
- Diseño adaptable a computador, tablet y teléfono. El progreso se guarda en el navegador de cada usuario, por carrera, en dos claves de `localStorage`: `iupsm-passed-<id>` (arreglo de códigos aprobados, el formato original, que no cambia) e `iupsm-extra-<id>` (`{"cursando": [...], "notas": {"<código>": 15.5}, "electivas": {"<código>": "<nombre>"}}`). Lo guardado se valida al abrir la carrera: lo que no cuadra (aprobadas cuyas prelaciones ya no se cumplen, materias en curso, notas o electivas inválidas) o está dañado se ignora y se avisa. Abrir una carrera no reescribe nada: lo guardado solo se actualiza cuando marcas o cambias algo, así que unos datos ilegibles no se pierden por el mero hecho de abrirla (se pueden recuperar importando un respaldo).
- Exportar e importar el progreso en un archivo JSON (botones en el menú principal), útil para respaldarlo o pasarlo a otro navegador. Se exporta la versión 2: `{"version": 2, "carreras": {"<id>": {"aprobadas": [...], "cursando": [...], "notas": {...}, "electivas": {...}}}}`. Se sigue aceptando la versión 1 (`{"version": 1, "carreras": {"<id>": ["<código>", ...]}}`): reemplaza las aprobadas y conserva las materias en curso, notas y electivas guardadas que sigan siendo válidas, avisando de las que no. Al importar se valida la estructura y se descartan, avisando cuántas y por qué, las materias con códigos inexistentes o repetidos, de tipo inválido, o que incumplan prelaciones, correquisitos o UC exigidas, y las materias en curso, notas o electivas inválidas. Si ya hay progreso en alguna carrera del archivo, se pide confirmación antes de sobrescribirlo; las carreras que el archivo no incluye no se tocan.
- Un aviso de ayuda, mostrado una sola vez (se recuerda en `localStorage`), explica cómo ver prelaciones, aprobar materias y usar el teclado.
- Modo claro y oscuro: sigue la preferencia del sistema (`prefers-color-scheme`) y el botón de la esquina superior derecha la sobrescribe; la elección se recuerda en `localStorage` (clave `iupsm-tema`). Todos los colores son variables CSS; los de área salen de `PAL` en `js/data.js` y se aclaran/oscurecen en CSS, así que añadir un color a `PAL` no requiere tocar el tema. El contraste de texto es de al menos 4.5:1 en ambos modos (incluidas las materias aprobadas y bloqueadas). Requiere un navegador con `light-dark()` y `color-mix()` (Chrome/Edge 123+, Firefox 120+, Safari 17.5+); en uno anterior la malla no se ve bien.
- Enlace propio por carrera: el menú es `#/` y cada carrera `#/<id>` (por ejemplo [`#/civ`](https://mmarchandet.github.io/mallas-curriculares-iupsm/#/civ); los ids son las claves de `CAREERS` en `js/data.js`: `sis`, `arq`, `civ`, `ele`, `eln`, `ind`, `mnt`, `dsi`). Abrir una carrera o pulsar "Volver al menú" cambia el hash, así que los botones Atrás y Adelante del navegador alternan entre el menú y las carreras, y al recargar se queda en la misma carrera. El título de la pestaña cambia con la carrera. Un id inexistente muestra el menú y deja la dirección en `#/`. El segmento `#/<id>/c/<datos>` es el enlace para compartir el progreso (ver [Enlace para compartir](#enlace-para-compartir)); `js/router.js` lo reconoce, pero la interfaz todavía no lo abre ni lo genera, así que hoy esa dirección muestra la carrera sin aplicar los datos.
- Vista previa al compartir el enlace (Open Graph y tarjeta grande de Twitter/X con `img/og.png`, 1200×630), favicon (`img/icon.svg`, y `img/apple-touch-icon.png` de 180×180 para iOS) y color de la barra del navegador (`theme-color`, claro y oscuro). Las URL de `og:image` y `og:url` en `index.html` son absolutas al sitio de GitHub Pages; si cambia la dirección del sitio hay que actualizarlas.
- Uso sin conexión: publicado (por http/https) se puede instalar como aplicación y, tras la primera visita, abre sin internet con lo último que descargó. Avisa con «Hay una versión nueva · Recargar» cuando se publica una versión. Ver [Uso sin conexión](#uso-sin-conexión).
- Compartir el progreso con un enlace y una imagen PNG generada en el navegador, por ejemplo por WhatsApp (ver [Compartir tu progreso](#compartir-tu-progreso)).
- Impresión o PDF (Ctrl+P): hoja A4 horizontal con el tablero de la carrera completo en una página, leyenda y colores conservados, siempre en tema claro y sin botones ni controles; las tarjetas no se cortan entre páginas y las notas pasan a la hoja siguiente. Activa «Gráficos de fondo» si tu navegador no lo hace solo.

## Uso

Es un sitio estático, sin dependencias, sin build ni servidor. Abre `index.html` con doble clic en cualquier navegador (también funciona desde `file://`, incluidos los enlaces `index.html#/civ`). El despliegue a GitHub Pages lo hace el workflow `.github/workflows/ci.yml` desde `main`, solo si pasan los tests y las pruebas en el navegador (Settings > Pages > Source: GitHub Actions); publica `index.html`, `manifest.webmanifest`, `sw.js`, `css/`, `js/` e `img/`, y al preparar el sitio cambia la `VERSION` de `sw.js` por el SHA del commit.

## Uso sin conexión

Solo funciona en el sitio publicado (http o https). Por `file://` no hay service worker: `js/pwa.js` no hace nada y la app funciona igual que antes, con red o sin ella, porque todo está en el disco.

- `manifest.webmanifest` permite instalarla («Agregar a la pantalla de inicio» o «Instalar aplicación»): se abre en `./` (la raíz del sitio, también bajo `/mallas-curriculares-iupsm/`), en su propia ventana, sin la barra del navegador (`standalone`), con los iconos `img/icon-192.png`, `img/icon-512.png` e `img/icon-maskable-512.png` (fondo completo, para las máscaras de Android), generados desde `img/icon.svg`.
- `sw.js` (service worker, en la raíz para que su alcance sea todo el sitio) guarda una copia en la caché `mallas-iupsm-<VERSION>`. Al instalarse precarga `index.html`, el manifiesto, `css/styles.css`, todos los `js/` que carga la página y los iconos (`PRECARGA`; `img/og.png` no, porque solo la usan las redes sociales). `test/sw.test.js` falla si `index.html` o el manifiesto piden algo que no está en la lista o si la lista nombra un archivo que no existe: **al añadir un script, una hoja de estilos o un icono hay que sumarlo a `PRECARGA`**.
- Estrategia de caché: la página ejecuta siempre **una sola versión**, la del service worker activo, nunca archivos de dos despliegues mezclados (por ejemplo, el HTML nuevo con un script viejo que llegó tarde por una red lenta).
  - Todo lo precargado (y la navegación a la raíz o a `index.html`): **caché primero**, desde la caché de la versión activa, con o sin conexión. Esas copias no se reescriben nunca: solo cambian con una versión nueva.
  - Lo demás del mismo origen y dentro del alcance (por ejemplo `img/og.png`): red, con respaldo a una copia guardada en la caché de la versión activa.
  - La primera visita, todavía sin service worker, se carga de la red.
  - Nada de esto toma copias de la caché HTTP del navegador (GitHub Pages la fija en 10 minutos): la precarga pide cada archivo con `cache: "reload"`, la búsqueda de versiones nuevas usa `updateViaCache: "none"` y las navegaciones no precargadas revalidan con `cache: "no-cache"`.
  - Peticiones de otros orígenes, fuera del alcance o que no son GET: no se interceptan.
- Versiones: el despliegue reemplaza `const VERSION = "dev";` por el SHA del commit, así que cada publicación estrena caché. La versión nueva se descarga entera en segundo plano, en su propia caché, y no toma el control mientras la página está abierta: aparece el aviso «Hay una versión nueva · Recargar» y, al pulsar el botón, se activa y la página se recarga una vez, ya entera con la versión nueva. Si en 2 s la versión nueva no toma el control (por ejemplo, porque la reemplazó otra más nueva), la página se recarga igual. «Más tarde» cierra el aviso hasta la próxima carga o hasta que llegue una versión todavía más nueva; si otro aviso lo tapa, vuelve a aparecer cuando ese se cierra. Si no se pulsa «Recargar», el cambio ocurre al cerrar todas las pestañas de la app y volver a abrirla. Mientras tanto se sigue usando la versión anterior completa. Al activarse borra las cachés `mallas-iupsm-*` anteriores (solo esas: el origen `usuario.github.io` lo comparten otros sitios del mismo usuario). Lo guardado en `localStorage` no se toca.
- Limitación, caché incompleta: si el navegador borra parte de la caché activa (por falta de espacio, o la persona limpia los datos del sitio a medias), lo que falte se pide a la red sin guardarlo, para no mezclar versiones. Con conexión la app funciona igual; sin conexión, lo que falte falla hasta que se instale la próxima versión, que vuelve a precargarlo todo. Si se borra la caché completa pasa lo mismo con todo: con conexión carga de la red y sin conexión no abre hasta la próxima versión (o hasta borrar también el service worker, que se vuelve a instalar en la siguiente visita).
- En el equipo, `node e2e/serve.js` sirve el sitio por http con `VERSION` `dev`; como la `VERSION` no cambia, con el service worker ya instalado los cambios en los archivos no se ven aunque recargues: recarga con Ctrl+Mayús+R (salta el service worker) o marca «Update on reload» o «Bypass for network» en DevTools > Application > Service workers.

### Salida de emergencia

Si una versión publicada deja la app rota para quien ya la tiene instalada (por ejemplo, responde siempre con archivos viejos), se publica un `sw.js` que se desregistra:

1. En `sw.js`, cambia `const EMERGENCIA = false;` por `const EMERGENCIA = true;` (no toques nada más; las pruebas siguen pasando y el despliegue sale como siempre).
2. Haz commit en `main` y push. El workflow publica el sitio en un par de minutos.
3. El navegador vuelve a pedir `sw.js`, sin usar la caché HTTP, cada vez que se abre o recarga la página. Al ver el cambio instala esta versión **sin esperar al aviso**, borra las cachés `mallas-iupsm-*`, se desregistra y recarga una vez las pestañas que controlaba; desde ahí todo se carga de la red, como antes del service worker. En las visitas siguientes `js/pwa.js` lo vuelve a registrar, pero se instala y se desregistra solo, sin recargar ni guardar nada.
4. Cuando el problema esté arreglado, vuelve a `const EMERGENCIA = false;` y publica: el uso sin conexión se restablece en la siguiente visita.

Lo prueba `e2e/pwa.spec.js` («la salida de emergencia…»). Si además se quiere dejar de registrar el service worker para siempre, quita `<script src="js/pwa.js" defer>` de `index.html` (y `js/pwa.js` de `PRECARGA`) pero publica igual el `sw.js` de emergencia, para limpiar a quien ya lo tenía.

## Compartir tu progreso

Pensado para mandarle a alguien, por ejemplo por WhatsApp, un enlace y una imagen con tu avance.

1. Abre tu carrera y pulsa **Compartir mi progreso** (está arriba, en el tablero y en la lista).
2. Escribe tu nombre si quieres (opcional, hasta 40 caracteres). El diálogo muestra la vista previa de la imagen; **Compartir** se activa cuando la imagen de ese nombre está lista, para que el navegador acepte abrir su menú de compartir con tu clic.
3. Pulsa **Compartir**:
   - En el teléfono (y en los navegadores que permiten compartir archivos) se abre el menú de compartir del sistema con la imagen, un texto como «Llevo 45 % de Ingeniería Civil (86/190 UC). Mira mi malla:» y el enlace. Elige WhatsApp y el chat. Cerrar ese menú sin elegir nada no es un error; si el menú no se puede abrir, se pasa al respaldo de abajo.
   - Si el navegador permite compartir pero no archivos, se comparte solo el texto con el enlace.
   - Si no permite compartir (la mayoría de los navegadores de escritorio), se descarga la imagen (`progreso-<id>.png`), el enlace se copia al portapapeles (si no se puede, queda en un cuadro para copiarlo a mano) y aparece el botón **Abrir WhatsApp**, que abre `wa.me` con el texto y el enlace ya escritos; ahí adjuntas la imagen descargada.

El enlace siempre apunta al sitio publicado (la dirección de `og:url` en `index.html`), también si abriste la página desde `file://`, para que funcione a quien lo recibe. Si a la página le falta ese `og:url` o no es una dirección `https` absoluta, el diálogo lo avisa y no ofrece ningún enlace.

La imagen (`js/share-image.js`) es un PNG de 1080×1350 generado en el navegador con canvas, siempre con los colores del tema claro: la carrera, tu nombre si lo escribiste, el % de avance (UC aprobadas sobre el total, como la barra de progreso), las UC aprobadas, cuántas materias tienes aprobadas y en curso, una mini-malla con un cuadrito por materia y semestre (verde con ✓ aprobada, azul a medias en curso, gris pendiente) con su leyenda, y la dirección corta del sitio.

### Abrir un enlace compartido

Al abrir `#/<id>/c/<datos>` se ve el progreso de quien lo envió, en el tablero y en la lista, con una banda arriba: «Estás viendo el progreso de <nombre> · Volver a mi progreso» («otra persona» si el enlace no trae nombre; el nombre se muestra siempre como texto, nunca como HTML). Es de **solo lectura**: se puede mirar, fijar materias, buscar, ver la ruta crítica y simular un semestre, pero aprobar, cursar, quitar, poner notas o electivas, aprobar un semestre o reiniciar solo muestran el aviso «Estás viendo un progreso compartido» y **no se guarda nada**: tu progreso y el resto de `localStorage` quedan idénticos (el aviso de ayuda de la primera visita tampoco se muestra). Lo que sí se recuerda, como siempre, es si eliges el tema claro/oscuro o la vista de tablero/lista con sus botones, porque son preferencias tuyas y no progreso. **Volver a mi progreso** lleva a `#/<id>` y muestra el tuyo. Si el enlace trae materias que no cuadran con la malla (por ejemplo, aprobadas sin sus prelaciones), se quitan y un aviso dice cuáles y por qué. Si el enlace está dañado, es de otra carrera o de una versión desconocida, una banda de aviso dice el motivo, la dirección queda en `#/<id>` y se abre tu propio progreso.

**Privacidad.** El enlace y la imagen llevan solo qué materias están aprobadas y cuáles en curso, y el nombre si lo escribes. **No** llevan notas, índice académico, nombres de electivas ni nada más de tu navegador. Los datos van en el hash de la dirección (lo que sigue a `#`), que el navegador no envía al servidor: ni el nombre ni el progreso llegan a GitHub Pages ni a ningún otro servidor; solo los ve quien tenga el enlace. Todo se genera en tu navegador, sin servicios externos (el botón de WhatsApp solo abre `wa.me` con el texto que tú envías).

**Limitación.** La vista previa que WhatsApp muestra del enlace es la imagen general del sitio (`img/og.png`), porque WhatsApp la lee del servidor y el hash no le llega: no puede saber tu progreso. Tu imagen personalizada se envía adjunta (o la adjuntas tú con la descarga).

## Enlace para compartir

`js/share-codec.js` (`Compartir`) arma y lee los `<datos>` de `#/<id>/c/<datos>`: el estado de cada materia y un nombre opcional. Es lógica pura; la usa el diálogo de compartir (`js/share-ui.js`). **Nunca lleva notas, índice académico ni nombres de electivas.**

Formato (versión 2, la que se genera): `2<estados>[.<nombre>].<control>`, solo con los caracteres `A-Z a-z 0-9 - _ .`, que no se escapan en el hash.

- `2`: versión del formato. Una versión desconocida se rechaza.
- `<estados>`: base64url sin relleno de 2 bytes de huella de la carrera (FNV-1a de sus códigos en el orden de la malla, plegado a 16 bits) seguidos de 2 bits por materia en ese mismo orden (semestre a semestre, del bit más alto al más bajo de cada byte): `00` pendiente, `01` cursando, `10` aprobada; `11` no se usa y los bits sobrantes del último byte van en `0`. La huella hace que un enlace de otra carrera, o de una malla que cambió de materias u orden, se rechace en vez de marcar materias equivocadas.
- `.<nombre>` (opcional): base64url sin relleno del nombre en UTF-8, de hasta 40 caracteres (unidades UTF-16, como `String.length`). Se sanea al armar y al leer: se quitan los caracteres de control, las marcas de dirección de texto (incluida U+061C), el espacio de ancho cero (U+200B; U+200D se conserva porque une los emojis compuestos), los sustitutos sueltos y `<` `>`, y se unen los espacios. Debe mostrarse con `textContent`.
- `.<control>`: 2 caracteres base64url (12 bits) de un hash FNV-1a de todo lo anterior, incluida la versión. Detecta el enlace que llega cortado (WhatsApp o el portapapeles a veces cortan el final) o alterado. Si no cuadra pero las materias llegaron completas, se muestra el progreso sin nombre y la banda avisa: «El enlace llegó cortado y el nombre no se pudo leer completo. Las materias sí llegaron bien…». Si las materias llegaron incompletas, la banda dice «Este enlace llegó cortado… Pídele a quien te lo mandó que lo vuelva a enviar» y se abre el progreso propio. Un corte que por azar deje un control válido es improbable (1 en 4096).

La versión 1 (`1<estados>[.<nombre>]`, sin control) se sigue leyendo, porque son los enlaces que ya se compartieron. En ella, un corte en las materias también da el aviso de enlace cortado, pero un corte en el nombre no se puede detectar (se ve el nombre recortado).

Ejemplo, Ingeniería Civil con el primer semestre aprobado, Matemáticas II y Álgebra lineal en curso, a nombre de «Ana Pérez»: `#/civ/c/2rCqqqlAAAAAAAAAAAAAAAAAAAA.QW5hIFDDqXJleg.m2` (en versión 1: `#/civ/c/1rCqqqlAAAAAAAAAAAAAAAAAAAA.QW5hIFDDqXJleg`).

Largo del enlace (`#/<id>/c/<datos>`, sin la dirección del sitio): de 34 a 39 caracteres sin nombre y como máximo 200 con un nombre de 40 en el peor caso (40 caracteres de 3 bytes en UTF-8, como `中`; con letras ASCII son 94 y con `ñ` o emoji, 147).

`Compartir.decodificar(carrera, texto)` valida versión, control, caracteres, longitud, huella, estados y nombre; ante cualquier error devuelve `{ok: false, motivo, error}` (con el texto para el usuario de la tabla `Compartir.ERRORES`) y nunca datos a medias. Si el texto es válido, lo leído pasa por la misma depuración estricta que la importación (`Rules.depurarAprobadas`: prelaciones, correquisitos y UC exigidas; y `Registro.validarExtra`) y devuelve `{ok: true, aprobadas, cursando, nombre, cortado, descartes}` (`cortado`: el control no cuadró pero las materias llegaron completas; viene sin nombre), donde `descartes` lista lo que se quitó y por qué. `Compartir.codificar(carrera, {aprobadas, cursando}, nombre)` rechaza códigos que no son de la carrera y nombres de más de 40 caracteres.

## Fuente de los datos

Pensum oficial IUPSM, plan 2012-1, publicado en PDF: [42](http://www.psm.edu.ve/common/pensums/42.pdf) (Civil), [44](http://www.psm.edu.ve/common/pensums/44.pdf) (Electrónica), [45](http://www.psm.edu.ve/common/pensums/45.pdf) (Industrial), [46](http://www.psm.edu.ve/common/pensums/46.pdf) (Mantenimiento Mecánico) y [48](http://www.psm.edu.ve/common/pensums/48.pdf) (Diseño Industrial). Sistemas (47), Arquitectura (41) y Eléctrica (43) se verificaron con los pensums oficiales que publican las extensiones Mérida ([47](https://www.psmmerida.edu.ve/descargas/pensum/47.pdf), [41](https://www.psmmerida.edu.ve/descargas/pensum/41.pdf), [43](https://www.psmmerida.edu.ve/descargas/pensum/43.pdf)) y Porlamar ([47](https://www.psmporlamar.edu.ve/descargas/pensum/Pensum%20de%20Sistemas.pdf), [41](https://www.psmporlamar.edu.ve/descargas/pensum/Pensum%20de%20Arquitectura.pdf), [43](https://www.psmporlamar.edu.ve/descargas/pensum/Pensum%20de%20El%C3%A8ctrica.pdf)), porque el sitio principal no respondía; solo se corrigió lo que ambas extensiones publican igual. Excepción: el servicio comunitario no se toma de las extensiones, porque lo publican distinto que la sede en todas las carreras (el taller de inducción con 0 horas y el proyecto sin UC exigidas, también en Civil, donde la sede pone 4 HT y 121 UC); se mantiene el formato de la sede. Las prelaciones oficiales que se cruzan en el mismo semestre se modelan como correquisitos.

## Estructura

```
index.html        Estructura de la página; carga los scripts clásicos con defer
manifest.webmanifest  Manifiesto para instalar la app (nombre, colores, iconos)
sw.js             Service worker: precarga y caché para el uso sin conexión (VERSION, PRECARGA)
css/styles.css    Estilos (variables de tema claro/oscuro y @media print)
js/data.js        Datos: paleta, notas comunes y CAREERS (carreras, semestres, materias, prelaciones)
js/storage.js     Persistencia del progreso en localStorage (Progreso)
js/rules.js       Lógica pura sin DOM: prelaciones, UC acumuladas, cascada de desmarcado (Rules)
js/record.js      Lógica pura sin DOM: estado en curso, notas, índice académico, electivas y su validación (Registro)
js/io.js          Validación pura de la exportación/importación del progreso (ProgresoIO)
js/io-ui.js       Botones y flujo de exportar/importar (descarga, lectura del archivo, confirmación y avisos)
js/share-ui.js    Compartir el progreso: enlace público, texto y WhatsApp son puros (MensajeCompartir); DialogoCompartir es el diálogo y el envío
js/share-view.js  Modo solo lectura al abrir un enlace compartido: decodifica, activa soloLectura y pinta la banda (ModoCompartido)
js/onboarding.js  Aviso de ayuda de la primera visita
js/search.js      Búsqueda de materias (normalizar y coincide son puras; el resto cablea el DOM)
js/plan.js        Lógica pura sin DOM: ruta crítica y simulador de semestre (Plan)
js/share-codec.js Lógica pura sin DOM: datos del enlace para compartir el progreso (Compartir)
js/share-image.js Imagen PNG del progreso para compartir: diseño puro (resumen, disenar) y dibujo en canvas (ImagenCompartir)
js/router.js      Lógica pura sin DOM: rutas con hash #/<id> y #/<id>/c/<datos> (parse, resolve, format, title) (Router)
js/theme.js       Tema claro/oscuro: preferencia guardada e interruptor (se carga en <head>, sin defer)
js/nav.js         Navegación: cambia entre menú y carrera según el hash, Atrás/Adelante y título de la pestaña
js/dom.js         Utilidades del DOM: $, esc (escapar HTML), descargarArchivo y setArea (colores de área)
js/toast.js       Avisos breves (toast)
js/confirm.js     Modal de confirmación propio (askConfirm)
js/state.js       Estado compartido de la carrera abierta (ver más abajo)
js/progress-ui.js Carga y guardado del progreso de la carrera abierta, con sus avisos
js/wires.js       Flechas SVG de prelaciones y correquisitos: geometría, dibujo y marcado
js/selection.js   Selección: resaltado de una materia y sus relaciones y materia fijada (pin/unpin)
js/plan-ui.js     Interfaz de la ruta crítica y del simulador de semestre
js/actions.js     Acciones de registro: aprobar, cursar o quitar materias y semestres, nota, electiva, reiniciar y avisos de cascada
js/tracker.js     Barra de progreso (UC, materias, índice, en curso); solo pinta
js/menu.js        Menú de carreras con su avance y botón "Volver al menú"
js/legend.js      Leyenda de áreas y estados de la carrera abierta
js/board.js       Tablero de la carrera: columnas, tarjetas y sus eventos, y estado visual de cada tarjeta
js/record-ui.js   Panel de acciones de la materia fijada (Aprobar, Cursando, Quitar, nota y electiva)
js/list-view.js   Vista de lista: elegir, modelo y partesPrelacion (también la usa el tablero) son puros (Vista); ListaVista pinta el acordeón de semestres y sus filas
js/view-switch.js Interruptor tablero/lista: preferencia guardada, ancho de la ventana e impresión
js/pwa.js         Registra sw.js (solo por http/https) y muestra el aviso de versión nueva
img/              Imagen para compartir (og.png), favicon (icon.svg), icono de iOS (apple-touch-icon.png) e iconos de la app (icon-192.png, icon-512.png, icon-maskable-512.png)
test/             Pruebas con el runner integrado de Node
test-helpers/     Ayudantes de las pruebas (careers.js carga los datos reales de js/data.js); fuera de test/ para que node --test no los ejecute como pruebas
e2e/              Pruebas E2E con Playwright (paquete aparte, no se publica)
```

`theme.js` va en `<head>` (sin `defer`) para evitar el parpadeo al abrir. Los demás son scripts clásicos con `defer` (sin módulos, para que funcione desde `file://`) que comparten el ámbito global, y el orden de carga en `index.html` importa: primero la lógica pura y los datos (`data.js`, `storage.js`, `rules.js`, `record.js`, `io.js`, `onboarding.js`, `search.js`, `plan.js`, `router.js`, `share-codec.js`, `share-image.js`); después la interfaz (`dom.js`, `toast.js`, `confirm.js`, `state.js`, `progress-ui.js`, `wires.js`, `selection.js`, `plan-ui.js`, `actions.js`, `tracker.js`, `menu.js`, `legend.js`, `board.js`, `record-ui.js`, `list-view.js`, `view-switch.js`, `io-ui.js`, `share-ui.js`, `share-view.js`) y al final `nav.js`, que abre la vista inicial, y `pwa.js`, que registra el service worker cuando termina de cargar la página. `dom.js` va antes que el resto de la interfaz porque varios archivos usan `$` al cargarse para enganchar sus botones; `state.js` necesita `Registro` (`record.js`). Entre los archivos de la interfaz las llamadas cruzadas (por ejemplo, `board.js` llama a `pin` de `selection.js` y `selection.js` a `renderActs` de `actions.js`) ocurren solo en respuesta a eventos o desde `nav.js`, cuando ya está todo cargado.

### Estado compartido de la interfaz

El único estado global se declara en `js/state.js`; cada variable tiene un dueño que la escribe y el resto solo la lee:

| Variable | Qué es | Quién la escribe |
|---|---|---|
| `current` | id de la carrera abierta | `openCareer` (`board.js`) |
| `byCode` | código → `{data, el, main}` de cada tarjeta | `openCareer` (`board.js`) |
| `idx` | índice de prelaciones (`Rules.buildIndex`) | `openCareer` (`board.js`) |
| `passed` | `Set` de materias aprobadas | lo asigna `openCareer` (`board.js`): el guardado, depurado con `Rules.cleanPassed`, o el de un enlace compartido que entrega `ModoCompartido.abrir` (`ModoCompartido.salir` lo vacía al dejar el progreso ajeno); lo modifican solo las acciones de `actions.js` (`setEstado`, `alternarSemestre` y `doReset`), nunca en modo solo lectura |
| `extra` | materias en curso, notas y electivas (`Registro`) | lo asigna `cargarExtra` (`progress-ui.js`) al abrir la carrera, u `openCareer` (`board.js`) con las materias en curso de un enlace compartido (sin notas ni electivas); lo modifican solo las acciones de `actions.js` (`setEstado`, `setNota`, `setElectiva`, `alternarSemestre`; `doReset` lo reasigna), nunca en modo solo lectura |
| `soloLectura` | `true` mientras se ve un progreso ajeno (`#/<id>/c/<datos>`) | solo `ModoCompartido` (`share-view.js`): `abrir` al abrir cada carrera y `salir` en cualquier salida (`route` la llama al ir al menú; al salir también vacía `passed` y `extra` del progreso ajeno); con `true`, `savePassed` (`progress-ui.js`) y las acciones de `actions.js` no escriben y avisan |
| `pinned` | código de la materia fijada o `null` | solo `selection.js` (`pin`, `unpin`, `reiniciarResaltado`) |

El resto del estado es privado de su archivo: las flechas dibujadas (`paths`, `wires.js`), las columnas de semestre (`semCols`, `board.js`), la ruta crítica y el simulador (`critOn`, `simSel`, `plan-ui.js`; se reinician con `reiniciarPlan` al abrir una carrera), el temporizador del toast (`toast.js`), el callback del modal (`confirm.js`), el aviso único de guardado fallido (`progress-ui.js`), las filas y semestres de la lista (`filas`, `semestres`, `list-view.js`; se rearman al abrir otra carrera), las filas que filtra la búsqueda (`search.js`) la vista elegida (`elegida`, `view-switch.js`) y la imagen preparada del diálogo de compartir (`preparado`, `share-ui.js`) y lo que hace el botón de la banda del modo solo lectura (`alPulsar`, `share-view.js`). La lista no escribe estado compartido: sus filas fijan la materia con `pin`/`unpin` y sus botones usan las acciones de `actions.js` (`alternarSemestre` y, desde el panel, `setEstado`, `setNota` y `setElectiva`).

## Tests

Requiere Node.js 20 o superior; no hay dependencias que instalar. Desde la raíz del repositorio:

```
node --test
```

- `test/data.test.js` valida los datos: códigos únicos por carrera, prelaciones existentes y a un semestre anterior (salvo materias con nota `nt`), correquisitos existentes y del mismo semestre o anterior, sin ciclos de prelación, suma de UC igual al total y áreas válidas.
- `test/rules.test.js` prueba la lógica de `js/rules.js` (incluidas `availableNow` y `depurarAprobadas`).
- `test/io.test.js` prueba la exportación y la validación de importación de `js/io.js` en las versiones 1 y 2: estructura, tipos, códigos inexistentes, repetidos, prelaciones/UC/correquisitos, materias en curso, notas, electivas y un recorrido con los datos reales.
- `test/storage.test.js` prueba `js/storage.js` con un `localStorage` en memoria: lectura del formato original, datos dañados o bloqueados (se informan sin tocar lo guardado) y escritura en claves separadas.
- `test/record.test.js` prueba la lógica de `js/record.js`: estados y sus requisitos, cascada, validación de notas, índice académico, electivas y validación de lo guardado.
- `test/search.test.js` prueba la normalización y la coincidencia de `js/search.js`.
- `test/list-view.test.js` prueba la parte pura de `js/list-view.js`: la elección de vista por ancho y preferencia (incluidas preferencias no válidas) las partes de la prelación que comparten tablero y lista (S/P, texto extra, correquisitos y nota `nt`) y el modelo de filas por semestre (estados, nota, electiva, totales, que no modifica lo que recibe y que las disponibles coinciden con `Rules.availableNow` en las carreras reales). También prueba `relaciones` (prelaciones, lo que desbloquea y correquisitos en ambos sentidos, con los datos reales).
- `test/rules.test.js` prueba la lógica de `js/rules.js`.
- `test/plan.test.js` prueba la ruta crítica y el simulador de `js/plan.js`, con el tope de 21 UC por semestre (mínimo de semestres, aviso del simulador y que ningún semestre oficial lo supera).
- `test/share-codec.test.js` prueba `js/share-codec.js`: ida y vuelta con estados al azar, vacíos y completos en las 8 carreras, largo del enlace con un nombre de 40, saneado del nombre (HTML, emoji, controles), que notas y electivas no viajan, que alterar los bits de cualquier materia nunca descarta nada sin informarlo, y el rechazo de datos dañados, truncados, de versión desconocida o de otra carrera. Con la versión 2: todo corte en las 8 carreras se detecta (sin nombre y con `cortado` si las materias llegaron completas, `cortado` como error si no), el control cubre el nombre, y los enlaces de la versión 1 se siguen leyendo.
- `test/sw.test.js` comprueba que `sw.js` precarga todo `<script src>` y `<link href>` local de `index.html` y los iconos del manifiesto, que todo lo precargado existe, que está la línea `const VERSION = "dev";` que reemplaza el despliegue, que existe la constante `EMERGENCIA` y que `ci.yml` publica `sw.js` y el manifiesto y despliega solo si pasan los tests y las pruebas en el navegador (trabajo `e2e`).
- `test/share-image.test.js` prueba la parte pura de `js/share-image.js` con un medidor de texto falso: los números del progreso, una celda por materia en el orden de la malla con el color y la marca de su estado, sin solaparse y dentro de la imagen, los textos (carrera, nombre solo si lo hay, %, UC, materias, leyenda y sitio) dentro del ancho, el ajuste de un nombre largo (sin partir emojis) y que no modifica el estado recibido.
- `test/share-ui.test.js` prueba la parte pura de `js/share-ui.js`: que `index.html` tiene `og:url` como dirección `https` absoluta (falla si se pierde) y que las que no lo son se rechazan; el enlace usa la dirección pública de `og:url` (sin importar consulta, hash o barra final) y la ruta de `Router`, el texto del mensaje, el enlace de WhatsApp con todo codificado y el nombre del archivo.
- `test/router.test.js` prueba el parser de rutas de `js/router.js`: menú, id de carrera, segmento de compartir `c/<datos>` (y que otros restos se ignoran), ids inválidos (incluidos `toString` y `__proto__`), `format` inverso de `parse` (también con los datos de compartir), una ruta por cada carrera real y que el título base coincide con el de `index.html`.

### Pruebas E2E (navegador real)

Viven en `e2e/`, un paquete aparte que no se publica en GitHub Pages. En GitHub corren en cada push y pull request (trabajo `e2e` de `.github/workflows/ci.yml`, con el Google Chrome que trae la máquina) y el despliegue solo ocurre si pasan; si fallan, el rastro de Playwright queda como artefacto `rastro-e2e` durante 7 días. Sus archivos se llaman `*.spec.js`, así que `node --test` no los recoge. Usan el Google Chrome instalado en el equipo (no descargan navegadores). Desde la raíz del repositorio:

```
cd e2e
npm ci
npm test
```

Cada prueba corre en dos proyectos: `file` abre `index.html` por `file://` y `http` sirve el sitio con `e2e/serve.js` (servidor estático sin dependencias) bajo `/mallas-curriculares-iupsm/`, como GitHub Pages, y solo con lo que publica el workflow. Para correr uno solo: `npx playwright test --project=file`. El puerto por defecto es 4173; se cambia con la variable `E2E_PORT`.

- `e2e/smoke.spec.js` comprueba el cableado: el menú muestra las 8 carreras, abrir Sistemas desde el menú muestra todas sus tarjetas y Atrás vuelve al menú, y el enlace directo `#/sis` abre la carrera; en todas, sin errores de consola, excepciones, peticiones fallidas ni respuestas 404. Las reglas se prueban en `test/`.
- `e2e/lista.spec.js` usa un teléfono de 390×844: la lista se abre sola, sin tablero, sin flechas y sin scroll horizontal; desde las filas se aprueba, se cursa, se pone nota y nombre de electiva y se aprueba un semestre completo, con la marca de disponible y de bloqueada, y al pasar al tablero cada tarjeta tiene el mismo estado que su fila; la búsqueda filtra las filas, abre sus semestres y Enter lleva a la primera coincidencia de la malla; la vista sigue el ancho mientras no se elija y la elegida se mantiene al cambiar el tamaño y al recargar; al fijar una materia solo se ven sus relaciones con sus etiquetas y el resumen, sus botones llevan a cada materia, y al desfijar la lista y sus semestres quedan como estaban.
- `e2e/pwa.spec.js` prueba el uso sin conexión. Por http: con el service worker activo, corta la red (y comprueba que el corte también lo alcanza), recarga y abre carreras; simula un despliegue (`serve.js` cambia la `VERSION` de `sw.js` según la cookie `e2e-sw-version`): aparece el aviso (que vuelve si otro aviso lo tapa y no vuelve tras «Más tarde»), «Recargar» recarga una sola vez y queda solo la caché nueva; con red lenta tras un despliegue (cookie `e2e-lento=toast`, que retrasa `js/toast.js` 4,5 s; `serve.js` marca el HTML y cada script con su versión) comprueba que la página ejecuta una sola versión antes y después de «Recargar», con y sin conexión; y publica la salida de emergencia (cookie `e2e-sw-emergencia=1`, que pone `EMERGENCIA = true`): recarga una vez y quedan sin service worker ni cachés. Las cookies solo se atienden con `E2E_SW_COOKIES=1`, que pone `playwright.config.js`. Por `file://`: no se llama a `register` y no hay errores. No prueba la caché HTTP de GitHub Pages.
- `e2e/compartir.spec.js` comparte el progreso guardado de Civil: «Compartir» está desactivado mientras se prepara la imagen y, con el compartir del sistema simulado, se llama con el gesto de la persona aún vigente y se recibe un PNG de 1080×1350 (firma y cabecera comprobadas), el texto y el enlace público, que se lee con el progreso y el nombre; cancelar ese menú no da error ni descarga nada; si falla, se usa el respaldo con un mensaje claro, sin detalles técnicos; sin `og:url` se avisa y no se ofrece enlace; el diálogo se cierra al cambiar de ruta y no se abre con un progreso ajeno; sin compartir del sistema se descarga el PNG, el enlace queda en el portapapeles y el botón de WhatsApp lleva el texto y el enlace.
- `e2e/solo-lectura.spec.js` guarda progreso propio (con nota y materia en curso) y abre un enlace compartido de Civil: en el tablero se ve el progreso ajeno con la banda (el nombre con caracteres de HTML se ve como texto) y sin el botón de compartir; clics, el panel de acciones (quitar, cursar, nota), ✓, los botones de semestre, Reiniciar y la ruta crítica avisan sin cambiar nada y `localStorage` queda idéntico (comparado completo); «Volver a mi progreso» restaura el propio con su nota y vuelve a guardar. En la lista (390 px) lo mismo, y lo que el enlace traía sin cumplir prelaciones se informa. Un enlace dañado o de otra carrera avisa con el motivo, deja `#/civ` y abre el progreso propio. Atrás/Adelante entre la carrera propia y la compartida, recargar con el hash compartido y salir por el menú entran y salen del modo solo lectura (`soloLectura` en `false` al salir, progreso propio restaurado y avance propio en el menú) sin tocar `localStorage`. Un enlace cortado en el nombre muestra el progreso ajeno como de «otra persona» con el aviso, y uno cortado en las materias pide reenviarlo y abre el propio sin tocar `localStorage`.
- `e2e/tope-uc.spec.js` comprueba en Mantenimiento Mecánico el mensaje del mínimo de semestres cuando manda el tope de 21 UC, el aviso del simulador al pasarlo (y que desaparece al bajar) y el del contador de materias en curso.
- `e2e/vigilancia.js` es la fixture que comparten los specs: hace fallar cualquier prueba con errores de consola, excepciones, peticiones fallidas o respuestas 4xx/5xx.

Dependencia: `@playwright/test` 1.65.2 (devDependency de `e2e/`, versión exacta con `package-lock.json`). Es la versión estable más reciente con al menos dos semanas publicada al añadirla (salió el 1 de diciembre de 2026), para no adoptar una recién lanzada sin margen para correcciones.

## Autor

Moisés Marchandet · Estudiante de Ingeniería de Sistemas, IUPSM.

## Licencia

Copyright (c) 2026 Moisés Marchandet. Todos los derechos reservados. Ver [LICENSE](LICENSE).
