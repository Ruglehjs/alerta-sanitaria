# Interfaz del monitor

La portada abre en el Mapocho en modo oscuro y respeta el tema guardado por el visitante. En escritorio, el selector de la cabecera cambia el río y conserva la sección. En móvil se elige otro río desde el mapa. El Mapocho mantiene su gráfico semanal. Los demás ríos muestran hasta siete tomas de la misma serie con sus fechas reales. Si dos laboratorios informan resultados para un mismo punto y fecha, el gráfico identifica a cada uno. Los selectores cambian el lugar y el parámetro. El enlace y la imagen de **Compartir** reflejan la selección. Los tres accesos bajo la portada usan [ilustraciones adaptadas al tema](../src/components/TopicArt.tsx).

## Imágenes para compartir

Las imágenes de **Compartir** usan el [marco común](../src/share/frame.ts). El logo y alertasanitaria.cl van juntos arriba a la izquierda, con el tema a la derecha. El pie identifica las fuentes de los datos. Los créditos fotográficos se conservan en Más → Fuentes y en los metadatos del archivo.

Ejemplos de descarga en [Inicio](imagenes/compartir-inicio.png) y [Mediciones](imagenes/compartir-mediciones.png). Las miniaturas de enlaces conservan la marca y el pie dentro del recorte cuadrado central. Las secciones sin una medición específica llevan una descripción breve en el pie.

## Cambiar los colores

La paleta activa es **Rojo**. Los atributos `data-paleta="rojo"` y `class="dark"` de [index.html](../index.html) activan el modo oscuro en todas las rutas, salvo si el visitante ya eligió el modo claro. Los colores se editan en [src/themes.css](../src/themes.css). La cabecera, el icono de la pestaña, las curvas y las descargas de **Compartir** siguen el modo claro u oscuro. La base de Petróleo pasa a blanco en claro y negro en oscuro. El rojo identifica la marca y las acciones. La cifra se destaca en rojo si el resultado queda fuera de la referencia.

Con `npm run dev`, abre por ejemplo `/?paleta=carbon`. Puedes navegar y cambiar de modo. La prueba dura mientras esté abierto ese documento. Abre `/` de nuevo para volver a Rojo. La edición pública ignora el parámetro y Compartir lo omite.

Estas cinco paletas usan una base neutra. El logo y la curva principal comparten color. El botón usa otro tono para que el texto siga siendo legible. Los colores son adaptaciones de las siguientes escalas.

| Valor de `paleta` | Gráfico y logo en claro / oscuro | Botón en claro / oscuro | Referencia |
| --- | --- | --- | --- |
| `rojo` | `#B31224` / `#FF6068` | `#CC172B` en ambos modos | Adaptación de Petróleo |
| `carbon` | `#0043CE` / `#78A9FF` | `#0F62FE` en ambos modos | [IBM Carbon · azul](https://carbondesignsystem.com/data-visualization/color-palettes/) |
| `petroleo` | `#005D5D` / `#08BDBA` | `#007D79` en ambos modos | [IBM Carbon · verde petróleo](https://carbondesignsystem.com/data-visualization/color-palettes/) |
| `nord` | `#4C566A` / `#88C0D0` | `#2E3440` / `#D8DEE9` | [Nord · Polar Night, Frost y Snow Storm](https://www.nordtheme.com/docs/colors-and-palettes/) |
| `grafito` | `#1C2024` / `#EDEEF0` | `#272A2D` / `#FCFCFD` | [Radix Colors · Slate](https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette) |

Las otras opciones son `fiordo`, `cordillera`, `arcilla`, `bosque`, `faro`, `pizarra`, `malva` y `marea`. Faro, Pizarra, Malva y Marea toman como referencia las [armonías de Adobe](https://www.adobe.com/uk/creativecloud/design/discover/color-palette.html) y el uso de [neutros de Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette). Adaptamos los tonos para que la cifra, el botón y las series se lean en ambos modos.

| Paleta | Relación de color en modo oscuro | Referencia |
| --- | --- | --- |
| Faro | El azul de fondo se combina con los dos tonos a los lados de su complementario, rojo y amarillo. | [Color Hunt · azul marino y ámbar](https://colorhunt.co/palette/003049d62828f77f00fcbf49) |
| Pizarra | Los grises azulados y el logo blanco dejan el ámbar para el gráfico y las acciones. | [Color Hunt · gris y ámbar](https://colorhunt.co/palette/222831393e46ffd369eeeeee) |
| Malva | El violeta y el amarillo son complementarios en la rueda tradicional. | [Happy Hues](https://www.happyhues.co/) |
| Marea | El fondo verde azulado, la marca violeta y el trazo amarillo forman una tríada en HSL. | [Color Hunt · violeta, verde y amarillo](https://colorhunt.co/palettes/purple-green-yellow) |

Estas cuatro usan azul para la segunda serie. El trazo discontinuo y las etiquetas también ayudan a distinguir los resultados, como recomienda [Datawrapper](https://www.datawrapper.de/blog/colorblindness-part2).

Para cambiar la paleta del sitio, modifica `data-paleta` en la etiqueta `<html>` y ejecuta `npm run cards` antes de compilar. El [generador](../scripts/cards.mjs) usa esa misma etiqueta y los estilos del sitio para crear el logo de respaldo y las miniaturas de enlace de 1200 × 630 y 1200 × 600. Estas imágenes son estáticas. Las descargas de 1080 × 1350 se dibujan al abrir **Compartir** y conservan la selección del visitante.

| Para ajustar | Variables |
| --- | --- |
| Navegación, enlaces y botones generales | `--primary` y `--on-primary` |
| Triángulo y cauce del logo en cabecera, pestaña y PNG | `--logo-fill` y `--logo-ink` |
| Fondo, paneles y texto | `--paper`, `--panel`, `--ink` y `--quiet` |
| Bordes de controles y separadores | `--input-border`, `--rule` y `--line2` |
| Cifra de portada, lectura y valor compartido, según la comparación | `--reading-high`, `--reading-ok` y `--reading-unknown` |
| Curva principal, ilustraciones y gráfico del PNG | `--highlight` y `--on-highlight` |
| Botones de Compartir y descarga | `--action`, `--on-action` y `--action-hover` |
| Segunda serie | `--chart-second` |
| Cauces y prestadores del mapa | `--waterway`, `--basin-river` y `--provider-1` a `--provider-10` |

El [SVG original](../public/gota.svg) conserva el rojo para los carruseles anteriores. La edición web usa su misma geometría con los colores de la paleta activa.

Prueba ambos modos con `npm run dev`. Para verificar el contraste de los controles, ejecuta `npm run build:pages` y luego `npm run qa:local`. Revisa también las cifras sobre las fotos en una pantalla angosta.

## Mediciones

En `/mediciones` hay cinco categorías. Antes del resultado aparece una explicación y, cuando hay varias fuentes, el selector de estudio. El enlace desde la portada conserva el lugar y el parámetro. El control de fecha muestra solo muestras disponibles.

Las fichas `/rios/{id}/mediciones` comparten con el Mapocho los [selectores y la conclusión](../src/explorer/ReadingControls.tsx) y el [gráfico](../src/explorer/Plot.tsx). La cifra se acompaña de una frase sobre el uso del límite. Un máximo y un rango de pH se distinguen con una o dos líneas discontinuas. Los umbrales «<» y «>» llevan triángulos huecos en sentidos opuestos. La frase distingue un valor dentro de la referencia de uno que no se puede comparar. La [guía de comparación](referencias-riego.md) documenta cuándo corresponde un color neutro.

Los parámetros de la URL `lectura` y `dato` identifican la selección de portada y el resultado individual. Compartir conserva el resultado exacto aunque se incorpore otra toma más reciente. Los enlaces a una vista avanzada llevan `vista`. La comparación regional exige coincidencia de estudio, parámetro, fracción y unidad y muestra la fecha de cada resultado. Las flechas y el gráfico recorren la misma serie. Las fechas ausentes no se interpolan.

En Opciones avanzadas se puede elegir un período, comparar observaciones compatibles y consultar la tabla, las fuentes y los archivos. Las tablas de una o dos muestras muestran una columna por toma. Al cambiar de vista se conservan el foco y la posición de lectura. El [modelo de selección](../src/explorer/model.ts) mantiene los filtros en la URL.

Los gráficos de portada y Mediciones comparten el movimiento definido en [motion.css](../src/motion.css). El trazado y los puntos parten del eje horizontal con la misma duración y curva de aceleración. Los símbolos conservan su forma y las etiquetas muestran las cifras reales. Los cortes de la serie siguen visibles cuando faltan muestras o se desconoce el valor exacto. Con movimiento reducido se muestra directamente el resultado.

Las tablas largas usan páginas de hasta 25 filas por estudio, lugar y parámetro. La dirección conserva la página y el período. El enlace de una muestra específica la ubica aunque cambie de página después de una nueva publicación. La descarga incluye todas las filas del período seleccionado.

## Ríos de Chile

`/rios` reúne los casos de norte a sur. Cada cauce, rótulo y fila de la lista lleva a la portada del río. El botón de la mira permite examinarlo sin salir del mapa. El selector y las regiones con fichas filtran la lista. La URL conserva el filtro y el río de origen. Atrás recupera el encuadre y el foco.

La [cartografía](mapa-rios.md) muestra el sentido de la corriente. El color de selección vincula la zona, el trazado y la fila. La animación se puede pausar. Al reducir el movimiento, la portada se abre directamente. Con el foco en el mapa, las flechas desplazan la vista, las teclas + y − cambian la escala e Inicio restablece el encuadre. En pantalla táctil se puede ampliar con dos dedos y desplazar la vista ampliada con uno.

Dentro de una ficha, Mediciones y Cronología llevan a las secciones del río seleccionado. Las flechas recorren los resultados. La URL y la imagen compartida identifican la muestra. Los documentos, estaciones, métodos y descargas se abren a petición.

## Cronología

El hito 1 es el más antiguo. Al entrar se abre el más reciente. **Anterior** resta uno y **Siguiente** suma uno, incluso al pasar de página. En los extremos se desactiva el botón que no tiene destino. En [Todos los hitos](imagenes/cronologia-indice-movil.png) aparecen hasta diez títulos por página, con los más recientes arriba. La página 1 contiene los primeros diez hitos. La última contiene los más recientes.

En el Mapocho y en las fichas regionales, `?pagina=2` abre la segunda página y `?hito=…` ubica el hecho aunque haya cambiado su título. El [servidor](../src/timelinePages.ts) entrega la ficha y la página correspondientes. Los enlaces del índice funcionan sin JavaScript.

## Agua y alimentos

Los enlaces anteriores `/potable` y `/alimentos` siguen disponibles. Captación muestra agua cruda antes del tratamiento. Agua potable corresponde a la red de distribución. Riego distingue la bocatoma y el interior del canal. En Alimentos se explica el alcance de los análisis de cultivos y de las medidas comunicadas. Cada resultado conserva sus propias fechas y referencias. La frase que acompaña al dato indica su significado incluso sin color.

La vista por parámetro compara tomas entre canales. La vista por canal agrupa las horas en una sola tabla. La comparación usa el código y la unidad del parámetro. Las fuentes se pueden consultar en la sección de metodología. Los valores con «<» quedan sin cuantificar. La conductividad se muestra por tramos orientativos y el pH se compara con un rango.

Para añadir una campaña, guarda un archivo `public/data/riego-AAAA-MM-DD-cNN.json` con la estructura de [la primera publicación](../public/data/riego.json). Agrega su nombre a `additional` de ese índice. Conserva el orden de `parameters` en los valores de cada toma y usa coma decimal y punto de miles. El selector incorpora las campañas por fecha al compilar.

Si cambia el documento entre turnos, `samples[].source` identifica el original de esa toma. Conserva la página y la fracción. Un valor ausente se guarda como `null`. Si solo se conoce el turno, deja `time` vacío y usa `slot`. El gráfico ordena las rondas del mismo día por categoría. El enlace y el CSV conservan la campaña y el turno sin asignar una hora ficticia. Consulta el [cotejo del 27 de diciembre](cotejo-2026-12-27.md).

## Datos importantes

**Más → Datos importantes** abre el primer hallazgo del río seleccionado. Las flechas recorren todos los casos. **Ver índice** salta a los titulares. El enlace de cada uno contiene un identificador estable en `hallazgo`. Los enlaces con `vista=fuentes` o `vista=tabla` abren directamente el detalle. La tabla y el CSV comparten las mismas filas. En el [registro de la investigación](datos-importantes.md) se explica el criterio de selección.

## Preguntas con fuentes

En el teléfono, la [barra fija al pie](imagenes/mapocho-movil.png) permite ir a **Inicio**, **Mediciones**, **Chat**, **Noticias** o **Menú**. Desde [**Menú**](imagenes/menu-movil.png) se abren Cronología, Mi comuna, Datos importantes, Fuentes, Aportes ciudadanos y Contacto. Arriba quedan la marca en una línea, el mapa y el cambio de tema. Al abrir el chat, el logo y **alertasanitaria.cl** quedan centrados entre los controles. En escritorio, **Chat IA** está en la barra superior.

El chat se abre desde cualquier sección. Si ya conversaste, se abre el último hilo con su borrador. Puedes cambiar de sección o de río y seguir la conversación. Para preguntar sobre la nueva selección, usa **Nuevo chat**.

En celular, la estación y el parámetro comparten una fila bajo el acceso al chat. El botón de compartir queda al lado de la fecha. **Mediciones** en la barra inferior conserva la selección al abrir el detalle.

En Inicio, **Pregunta a la IA sobre este caso…** abre una consulta a pantalla completa sobre el río y el lugar seleccionados. El campo queda listo para escribir. Hay tres sugerencias para empezar. En las estaciones de la SMA con suficientes tomas, **Analizar gráfico** usa el parámetro y las fechas del gráfico visible.

En desarrollo, [A](http://127.0.0.1:4297/?propuesta=a) centra la entrada bajo el nombre del río. [B](http://127.0.0.1:4297/?propuesta=b) muestra primero la medición. Ambas conservan la selección de lugar y parámetro, el gráfico y **Compartir medición**.

Prueba «¿Cuánto cobre se midió en Los Almendros?» y luego «¿Y la anterior?». La fecha destacada permite distinguir las dos tomas. Cada respuesta conserva sus fuentes. El chat muestra hasta seis intercambios previos y mantiene el campo **Sigue preguntando** al pie. Enter envía el texto y Mayús + Enter agrega una línea. El lápiz permite corregir la última pregunta.

Prueba también abrir un hito de la cronología y preguntar «¿Quién era presidente cuando pasó esto?», «¿En qué lugar fue?» o «¿Quién era responsable?». El chat separa la fecha del hecho de la publicación, explica qué hizo cada organismo y distingue formular cargos de resolver una sanción. Puedes intercalar «¿Qué significa RCA?» o pedir «Explícame los conceptos de esta ficha». En **Más → Fuentes → Glosario del agua** se puede consultar cada término con su referencia.

Si falta un dato, el chat explica qué se puede comprobar, propone cómo precisar la consulta y, cuando hay una ficha cercana, la identifica como antecedente relacionado. Para una duda sobre el agua del hogar puedes indicar la comuna sin dar tu dirección.

Debajo de **Copiar enlace** aparecen tres preguntas sobre la respuesta actual. Tocar una la envía de inmediato y conserva lo que estabas escribiendo. En teléfono se apilan y quedan centradas. En escritorio se muestran en fila cuando caben. Si cambias de tema, también cambian las sugerencias.

Si preguntas «¿Cómo vamos?», la respuesta indica qué serie tomó como referencia. **Comparar con la anterior** contrasta dos tomas. **Ver evolución** revisa más fechas de esa serie, incluidos los valores intermedios. En una ficha de Los Bronces puedes preguntar qué documento respalda el hallazgo o qué falta por confirmar.

**Volver al sitio**, Escape o Atrás recuperan el punto de lectura y el foco en el botón que abrió el chat. Si abres una ficha, Atrás recupera el enlace que elegiste. **Retomar chat** permite volver al hilo anterior hasta que el nuevo reciba una respuesta. El último hilo, la posición de lectura y el borrador se conservan en memoria mientras la página siga abierta.

En escritorio se mantiene una columna de 720 px centrada desde la portada hasta el último turno. Desde Inicio, el campo se desplaza al centro. Desde la barra de navegación, aparece directamente en el centro. Al enviar la pregunta, baja al pie. Con movimiento reducido aparece directamente en su destino. La vista sigue el patrón de [conversación a página completa de Visa](https://design.visa.com/patterns/chat/usage/). La gestión del teclado y el retorno del foco siguen las [pautas del W3C para diálogos](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

El [índice de fuentes](../src/search/build.tsx) se genera con la misma edición que las fichas. Se descarga al enviar la primera pregunta o al abrir una respuesta compartida. Los enlaces del antiguo buscador abren el chat con el texto listo para editar. Solo se consulta a la IA si envías la pregunta.

**Copiar enlace** incluye la última pregunta, sus filtros y la ficha. El borrador y los turnos anteriores quedan fuera del enlace. Al abrirlo, el navegador usa el índice de la edición vigente sin volver a consultar a la IA.

Las capturas de `npm run docs:images` usan la interpretación simulada de la pregunta y las mediciones del índice local.

| Pantalla | Modo claro | Modo oscuro |
| --- | --- | --- |
| Inicio del chat en teléfono | [Ver entrada](imagenes/chat-inicio-movil-claro.png) | [Ver entrada](imagenes/chat-inicio-movil-oscuro.png) |
| Inicio del chat en escritorio | [Ver entrada](imagenes/chat-inicio-claro.png) | [Ver entrada](imagenes/chat-inicio-oscuro.png) |
| Teléfono | [Ver conversación](imagenes/chat-movil-claro.png) | [Ver conversación](imagenes/chat-movil-oscuro.png) |
| Escritorio | [Ver conversación](imagenes/chat-claro.png) | [Ver conversación](imagenes/chat-oscuro.png) |

Cuando necesita interpretar una consulta, el servicio recibe la pregunta, la selección de portada y el contexto de la última respuesta pertinente. Para ordenar resultados puede recibir hasta cinco alternativas. La búsqueda documental revisa hasta seis pasajes. En un análisis de mediciones, el modelo puede seleccionar una explicación del glosario a partir del resultado calculado por el sitio. Evita escribir datos personales. Las cifras y los límites salen de las fichas. La evolución se calcula dentro de una serie. Para comparar lugares se revisan la fecha, el estudio, la unidad, el parámetro y la fracción. Cuando falta evidencia, se indica en la respuesta. Las novedades consideran el día de Chile y distinguen una toma de una publicación.

## Navegación y accesibilidad

Las fichas y los controles son accesibles con teclado o toque. Las transiciones respetan la preferencia de movimiento reducido. Si falla la descarga se ofrece reintento y acceso al expediente de la SMA. La consulta de dirección en Mi comuna se procesa en el dispositivo. La geolocalización es opcional y solo se solicita al activar Usar mi ubicación.
