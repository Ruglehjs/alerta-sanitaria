# Interfaz del monitor

La portada abre en el Mapocho en modo oscuro y respeta el tema guardado por el visitante. La cabecera cambia el río y conserva la sección. El Mapocho mantiene su gráfico semanal. Los demás ríos muestran hasta siete tomas de la misma serie con sus fechas reales. Si dos laboratorios informan resultados para un mismo punto y fecha, el gráfico identifica a cada uno. Los selectores cambian el lugar y el parámetro. El enlace y la imagen de **Compartir** reflejan la selección. Los tres accesos bajo la portada usan [ilustraciones adaptadas al tema](../src/components/TopicArt.tsx).

## Imágenes para compartir

Las imágenes de **Compartir** usan el [marco común](../src/share/frame.ts). El logo y alertasanitaria.cl van juntos arriba a la izquierda, con el tema a la derecha. El pie identifica las fuentes de los datos. Los créditos fotográficos se conservan en Más → Fuentes y en los metadatos del archivo.

Ejemplos de descarga en [Inicio](imagenes/compartir-inicio.png) y [Mediciones](imagenes/compartir-mediciones.png). Las miniaturas de enlaces conservan la marca y el pie dentro del recorte cuadrado central. Las secciones sin una medición específica llevan una descripción breve en el pie.

## Cambiar los colores

Edita [src/themes.css](../src/themes.css). El primer bloque `:root` define el modo claro y `:root.dark` define el oscuro. Para cambiar el rojo principal, edita `--primary` en el primer bloque. Los botones, enlaces, ilustraciones, la gráfica semanal y el PNG de **Compartir** toman ese tono. Los fondos suaves y el color al pasar el cursor se calculan automáticamente.

| Para ajustar | Variables |
| --- | --- |
| Botones y texto sobre ellos | `--primary` y `--on-primary` |
| Fondo, paneles y texto | `--paper`, `--panel`, `--ink` y `--quiet` |
| Bordes de controles y separadores | `--input-border`, `--rule` y `--line2` |
| Cifra de portada, lectura y valor compartido, según la comparación | `--reading-high`, `--reading-ok` y `--reading-unknown` |
| Controles y trazos de portada y de la imagen compartida | `--highlight` y `--share-highlight` |
| Cauces y prestadores del mapa | `--waterway`, `--basin-river` y `--provider-1` a `--provider-10` |

Los bloques de cada sección permiten ajustar un detalle sin cambiar la paleta general. Conserva las referencias `var(...)` cuando quieras que dos elementos sigan usando el mismo tono. Los logotipos originales se mantienen como archivos independientes.

Prueba ambos modos con `npm run dev`. Para verificar el contraste de los controles, ejecuta `npm run build:pages` y luego `npm run qa:local`. Revisa también las cifras sobre las fotos en una pantalla angosta.

## Mediciones

En `/mediciones` hay cinco categorías. Antes del resultado aparece una explicación y, cuando hay varias fuentes, el selector de estudio. El enlace desde la portada conserva el lugar y el parámetro. El control de fecha muestra solo muestras disponibles.

Las fichas `/rios/{id}/mediciones` comparten con el Mapocho los [selectores y la conclusión](../src/explorer/ReadingControls.tsx) y el [gráfico](../src/explorer/Plot.tsx). La cifra se acompaña de una frase sobre el uso del límite. Un máximo y un rango de pH se distinguen con una o dos líneas discontinuas. Los umbrales «<» y «>» llevan triángulos huecos en sentidos opuestos. El rojo indica un valor fuera de la referencia y el verde uno dentro. La [guía de comparación](referencias-riego.md) documenta cuándo corresponde un color neutro.

Los parámetros de la URL `lectura` y `dato` identifican la selección de portada y el resultado individual. Compartir conserva el resultado exacto aunque se incorpore otra toma más reciente. Los enlaces a una vista avanzada llevan `vista`. La comparación regional exige coincidencia de estudio, parámetro, fracción y unidad y muestra la fecha de cada resultado. Las flechas y el gráfico recorren la misma serie. Las fechas ausentes no se interpolan.

En Opciones avanzadas se puede elegir un período, comparar observaciones compatibles y consultar la tabla, las fuentes y los archivos. Las tablas de una o dos muestras muestran una columna por toma. Al cambiar de vista se conservan el foco y la posición de lectura. El [modelo de selección](../src/explorer/model.ts) mantiene los filtros en la URL.

Los gráficos de portada y Mediciones comparten el movimiento definido en [motion.css](../src/motion.css). El trazado y los puntos parten del eje horizontal con la misma duración y curva de aceleración. Los símbolos conservan su forma y las etiquetas muestran las cifras reales. Los cortes de la serie siguen visibles cuando faltan muestras o se desconoce el valor exacto. Con movimiento reducido se muestra directamente el resultado.

Las tablas largas usan páginas de hasta 25 filas por estudio, lugar y parámetro. La dirección conserva la página y el período. El enlace de una muestra específica la ubica aunque cambie de página después de una nueva publicación. La descarga incluye todas las filas del período seleccionado.

## Ríos de Chile

`/rios` reúne los casos de norte a sur. Cada cauce, rótulo y fila de la lista lleva a la portada del río. El botón de la mira permite examinarlo sin salir del mapa. El selector y las regiones con fichas filtran la lista. La URL conserva el filtro y el río de origen. Atrás recupera el encuadre y el foco.

La [cartografía](mapa-rios.md) muestra el sentido de la corriente. El color de selección vincula la zona, el trazado y la fila. La animación se puede pausar. Al reducir el movimiento, la portada se abre directamente. Con el foco en el mapa, las flechas desplazan la vista, las teclas + y − cambian la escala e Inicio restablece el encuadre. En pantalla táctil se puede ampliar con dos dedos y desplazar la vista ampliada con uno.

Dentro de una ficha, Mediciones y Cronología llevan a las secciones del río seleccionado. Las flechas recorren los resultados. La URL y la imagen compartida identifican la muestra. Los documentos, estaciones, métodos y descargas se abren a petición.

## Agua y alimentos

Los enlaces anteriores `/potable` y `/alimentos` siguen disponibles. Captación muestra agua cruda antes del tratamiento. Agua potable corresponde a la red de distribución. Riego corresponde al agua de los canales. En Alimentos se explica el alcance de los análisis de cultivos y de las medidas comunicadas. Cada resultado conserva sus propias fechas y referencias. La frase que acompaña al dato indica su significado incluso sin color.

La vista por parámetro compara tomas entre canales. La vista por canal agrupa las horas en una sola tabla. La comparación usa el código y la unidad del parámetro. Las fuentes se pueden consultar en la sección de metodología. Los valores con «<» quedan sin cuantificar. La conductividad se muestra por tramos orientativos y el pH se compara con un rango.

Para añadir una campaña, guarda un archivo `public/data/riego-AAAA-MM-DD.json` con la estructura de [la primera publicación](../public/data/riego.json). Conserva el orden de `parameters` en los valores de cada toma y usa coma decimal y punto de miles. El selector incorpora las campañas por fecha al compilar.

## Datos importantes

**Más → Datos importantes** abre el primer hallazgo del río seleccionado. Las flechas recorren todos los casos. **Ver índice** salta a los titulares. El enlace de cada uno contiene un identificador estable en `hallazgo`. Los enlaces con `vista=fuentes` o `vista=tabla` abren directamente el detalle. La tabla y el CSV comparten las mismas filas. En el [registro de la investigación](datos-importantes.md) se explica el criterio de selección.

## Navegación y accesibilidad

Las fichas y los controles son accesibles con teclado o toque. Las transiciones respetan la preferencia de movimiento reducido. Si falla la descarga se ofrece reintento y acceso al expediente de la SMA. La consulta de dirección en Mi comuna se procesa en el dispositivo. La geolocalización es opcional y solo se solicita al activar Usar mi ubicación.
