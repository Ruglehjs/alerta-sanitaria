# Interfaz del monitor

La portada abre en el Mapocho en modo oscuro y respeta el tema guardado por el visitante. En escritorio, el selector de la cabecera cambia el río y conserva la sección. En móvil se elige otro río desde el mapa. El Mapocho mantiene su gráfico semanal. Los demás ríos muestran hasta siete tomas de la misma serie con sus fechas reales. Si dos laboratorios informan resultados para un mismo punto y fecha, el gráfico identifica a cada uno. Los selectores cambian el lugar y el parámetro. El enlace y la imagen de **Compartir** reflejan la selección. Los tres accesos bajo la portada usan [ilustraciones adaptadas al tema](../src/components/TopicArt.tsx).

## Recorrido por la cuenca

Durante la [carga inicial](imagenes/inicio-carga-movil.png) se ve el ícono de Alerta Sanitaria. **Saltar a datos** está disponible desde el principio y permanece en su lugar. La primera escena aparece con el relieve, el agua y la iluminación ya preparados. Un enlace a otra parada abre directamente ese lugar.

En esta propuesta, Inicio abre en [Los Bronces](imagenes/inicio-movil-oscuro.png). Deslizar la página mueve la cámara entre 12 lugares del [recorrido](recorrido.md). **Paradas** permite ir a cualquiera. En las estaciones, el texto muestra la fecha de la muestra, el valor, la unidad, la comparación y su uso. **Saltar a datos** da paso al gráfico con un fundido desde cualquier parada. **Ver medición** abre la ficha de la estación en Mediciones. Las demás páginas muestran una foto de referencia detrás del título. En Mediciones la imagen cambia con la categoría o el río.

- El punto se puede tocar. En computadora muestra el nombre del lugar al enfocarlo o al pasar el cursor. En las paradas con mediciones hay enlaces a los datos.
- El cauce es azul. El rojo destaca los rebalses y la conducción declarados. Un punto rojo de muestreo corresponde a un resultado fuera de referencia. La animación no indica el aspecto del agua ni hasta dónde llegó la descarga.
- El río continúa bajo los caminos con pasos registrados. Los afluentes se unen en sus nodos comunes. En Pérez Caldera la línea punteada conecta las dos bocas conocidas del túnel. [Cómo se unen los cauces](recorrido.md#cómo-se-unen-los-cauces).
- Tocar el punto junto a la fecha pausa o reanuda la corriente. Se respeta la preferencia de movimiento reducido. **Explorar** permite girar, inclinar o acercar. Con el teclado se usan las flechas, +, − y 0. Escape vuelve al relato.
- El enlace de una parada termina en `#recorrido/` y el nombre del lugar. El gráfico tiene el enlace `#resultado-rio`. Atrás recupera la parada. La imagen compartida desde el gráfico conserva la lectura seleccionada.
- Sin WebGL se muestra el [render de Blender](../assets/territorio/README.md) del lugar, con el agua superpuesta. La foto del río queda de fondo en la lectura. **Más → Fuentes** reúne los créditos fotográficos y el apartado **Recorrido en 3D**, que explica la precisión de cada capa.

## Imágenes para compartir

Las imágenes de **Compartir** usan el [marco común](../src/share/frame.ts). El logo y alertasanitaria.cl van juntos arriba a la izquierda, con el tema a la derecha. El pie identifica las fuentes de los datos. Los créditos fotográficos se conservan en Más → Fuentes y en los metadatos del archivo.

Ejemplos de descarga en [Inicio](imagenes/compartir-inicio.png) y [Mediciones](imagenes/compartir-mediciones.png). Las miniaturas de enlaces conservan la marca y el pie dentro del recorte cuadrado central. Las secciones sin una medición específica llevan una descripción breve en el pie.

## Cambiar los colores

La paleta activa es **Rojo**. Los atributos `data-paleta="rojo"` y `class="dark"` de [index.html](../index.html) activan el modo oscuro en todas las rutas, salvo si el visitante ya eligió el modo claro. Los colores se editan en [src/themes.css](../src/themes.css). La cabecera, el icono de la pestaña, las curvas y las descargas de **Compartir** siguen el modo claro u oscuro. La base de Petróleo pasa a blanco en claro y negro en oscuro. Las acciones usan rojo en claro y amarillo en oscuro. En ambos temas el rojo de `--adverse` indica un resultado fuera de referencia. En los gráficos, la línea gris azulada une las muestras y la línea discontinua marca la referencia. En Inicio y su imagen para compartir, todas las muestras llevan círculos sin leyenda. Los resultados con «<» o «>» conservan el signo y se dibujan con un círculo hueco sin unirlo a la curva.

En Mediciones, la leyenda explica las formas. El rombo rojo indica que está fuera de la referencia. El círculo verde indica que está dentro, incluido el límite. Un círculo vacío en gris indica que no se puede concluir. Los triángulos huecos conservan la dirección de «<» y «>» y no se unen a la curva. Al comparar, un anillo discontinuo identifica las muestras de la segunda serie.

Con `npm run dev`, abre por ejemplo `/?paleta=carbon`. Puedes navegar y cambiar de modo. La prueba dura mientras esté abierto ese documento. Abre `/` de nuevo para volver a Rojo. La edición pública ignora el parámetro y Compartir lo omite.

Estas cinco paletas usan una base neutra. En Rojo, la curva usa #526477 en claro y #A6B9CA en oscuro. En las otras cuatro, el logo y la curva principal comparten color. El botón usa otro tono para que el texto siga siendo legible. Los colores son adaptaciones de las siguientes escalas.

| Valor de `paleta` | Logo en claro / oscuro | Botón en claro / oscuro | Referencia |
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
| Ilustraciones y acentos de marca | `--highlight` y `--on-highlight` |
| Botones de Compartir y descarga | `--action`, `--on-action` y `--action-hover` |
| Curva principal en pantalla y en el PNG | `--chart-first` |
| Segunda serie | `--chart-second` |
| Cauces y prestadores del mapa | `--waterway`, `--basin-river` y `--provider-1` a `--provider-10` |

El [SVG original](../public/gota.svg) conserva el rojo para los carruseles anteriores. La edición web usa su misma geometría con los colores de la paleta activa.

Prueba ambos modos con `npm run dev`. Para verificar el contraste de los controles, ejecuta `npm run build:pages` y luego `npm run qa:local`. Revisa también las cifras sobre las fotos en una pantalla angosta.

## Mediciones

En `/mediciones` hay cinco categorías. En [móvil](imagenes/mediciones-movil.png) los cinco íconos ocupan el mismo ancho y la explicación comienza con el nombre de la categoría activa. Al [girar el teléfono](imagenes/mediciones-horizontal.png) la fila queda junto al título para dejar espacio a la lectura. En escritorio se ven también los cinco nombres junto a los íconos. Antes del resultado aparece una explicación y, cuando hay varias fuentes, el selector de estudio. El enlace desde la portada conserva el lugar y el parámetro. El control de fecha muestra solo muestras disponibles.

**Captación** abre la serie de San Enrique con la fecha de medición más reciente. Si coinciden los días, se conserva el máximo diario como primera opción. El selector permite consultar las lecturas puntuales y los máximos por separado. Los enlaces a estudios específicos se mantienen.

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

## Portada y búsqueda por palabras

En Inicio, elige la estación y el parámetro bajo el nombre del río. La fecha corresponde a la última toma disponible de esa serie. El gráfico ocupa todo el ancho bajo la lectura. Si falta una toma, se conserva la fecha y se interrumpe la serie. Cada día con muestra abre su ficha. **Compartir** y **Ver mediciones** conservan la selección.

Después del gráfico, [las dos novedades](imagenes/novedades.png) identifican la publicación y la última medición de la cuenca con su propia fecha. Cada enlace lleva a la noticia o toma correspondiente. Las lecturas de San Enrique y los canales mantienen el detalle desplegable.

La [barra inferior del teléfono](imagenes/mapocho-movil.png) permite ir a **Inicio**, **Mediciones**, **Cronología** y **Noticias**. [Más](imagenes/menu-movil.png) reúne Mi comuna, Datos importantes, Fuentes, Aportes ciudadanos y Contacto. En la cabecera están el mapa, la lupa y el cambio de tema.

La lupa abre el buscador desde cualquier sección. Escribe «arsénico Loa» o «DGA 423/26». Puedes combinar palabras sin tildes, una fecha o un código de muestra. Cada grupo muestra el total y hasta dos coincidencias. **Ver más** abre el grupo en páginas de 15 resultados. **Todos** vuelve al resumen.

El navegador descarga el [índice de la edición](../src/search/build.tsx) al abrir el buscador y busca las palabras en el dispositivo. **Copiar enlace** conserva la consulta, el grupo y la página. Los enlaces del chat anterior abren el buscador con el tema o, si falta, con el texto original. La búsqueda funciona sin IA.

Desde el campo, Enter o la flecha hacia abajo llevan al primer resultado. Escape vuelve a la lupa. Si abres una ficha, Atrás recupera la lista y el foco en el resultado elegido.

| Pantalla | Modo claro | Modo oscuro |
| --- | --- | --- |
| Inicio en teléfono | [Ver captura](imagenes/inicio-movil-claro.png) | [Ver captura](imagenes/inicio-movil-oscuro.png) |
| Descarga informada | [Muro en escritorio](imagenes/cuenca-claro.png) | [Planta en teléfono](imagenes/cuenca-movil-oscuro.png) |
| Gráfico semanal | [En teléfono](imagenes/mapocho-movil-claro.png) | [En teléfono](imagenes/mapocho-movil.png) |
| Inicio en escritorio | [Ver captura](imagenes/inicio-claro.png) | [Ver captura](imagenes/inicio-oscuro.png) |
| Buscador en teléfono | [Ver captura](imagenes/buscador-movil-claro.png) | [Ver captura](imagenes/buscador-movil-oscuro.png) |
| Buscador en escritorio | [Ver captura](imagenes/buscador-claro.png) | [Ver captura](imagenes/buscador-oscuro.png) |

## Navegación y accesibilidad

Las fichas y los controles son accesibles con teclado o toque. Las transiciones respetan la preferencia de movimiento reducido. Si falla la descarga se ofrece reintento y acceso al expediente de la SMA. La consulta de dirección en Mi comuna se procesa en el dispositivo. La geolocalización es opcional y solo se solicita al activar Usar mi ubicación.

## Cómo probar la edición pública

El histórico de la SMA se actualiza por separado de Git. Al clonar el proyecto, Vite usa la copia de prueba de `public/data`. Para ver la edición pública en local se necesita el entorno de Python de la [guía de contribución](../CONTRIBUTING.md).

```sh
.venv/bin/python -m scripts.edicion_local
npm run dev
```

El primer comando consulta la edición que ya sirve el sitio. Coteja el recibo al inicio y al final, comprueba el esquema, la versión, la fecha y el contenido del CSV. Guarda solo los tres archivos públicos del histórico en `.cache/edicion-local`. Si la edición cambia durante la descarga, el verificador avisa y conserva la copia anterior. Comprueba que el commit informado esté en la rama.

Vite toma esa copia al arrancar si es tan reciente como la de Git. La usan el gráfico, Mediciones, la descarga CSV y el buscador. Para renovarla vuelve a ejecutar el primer comando. Para probar la copia de Git, arranca con `ALERTA_DATA=public/data npm run dev`. El recolector y sus horarios siguen siendo independientes.

Para compilar y verificar el mismo corte local en Pages, ejecuta estos comandos desde la raíz.

```sh
npm run lint
ALERTA_DATA="$PWD/.cache/edicion-local" npm run build:pages
npm run qa:local
npm run docs:images
```
