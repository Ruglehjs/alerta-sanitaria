# Interfaz del monitor

La portada abre en modo oscuro y respeta la elección guardada del visitante. Muestra la última lectura y los siete días de la estación. Los selectores cambian el lugar y el parámetro. El enlace y la imagen de **Compartir** reflejan la selección. Los créditos están en Más → Fuentes y en la imagen para compartir. Los tres accesos bajo la portada usan [ilustraciones adaptadas al tema](../src/components/TopicArt.tsx).

## Cambiar los colores

Edita [src/themes.css](../src/themes.css). El primer bloque `:root` define el modo claro y `:root.dark` define el oscuro. Para cambiar el rojo principal, edita `--primary` en el primer bloque. Los botones, enlaces, ilustraciones, la gráfica semanal y el PNG de **Compartir** toman ese tono. Los fondos suaves y el color al pasar el cursor se calculan automáticamente.

| Para ajustar | Variables |
| --- | --- |
| Botones y texto sobre ellos | `--primary` y `--on-primary` |
| Fondo, paneles y texto | `--paper`, `--panel`, `--ink` y `--quiet` |
| Bordes de controles y separadores | `--input-border`, `--rule` y `--line2` |
| Mediciones sobre el límite, dentro de él y sin comparación | `--high`, `--within` y `--neutral` |
| Cifra de portada e imagen para compartir | `--highlight` y `--share-highlight` |
| Cauces y prestadores del mapa | `--waterway`, `--basin-river` y `--provider-1` a `--provider-10` |

Los bloques de cada sección permiten ajustar un detalle sin cambiar la paleta general. Conserva las referencias `var(...)` cuando quieras que dos elementos sigan usando el mismo tono. Los logotipos originales se mantienen como archivos independientes.

Prueba ambos modos con `npm run dev`. Para verificar el contraste de los controles, ejecuta `npm run build:pages` y luego `npm run qa:local`. Revisa también las cifras sobre las fotos en una pantalla angosta.

## Mediciones

En `/mediciones` hay cinco categorías. Antes del resultado aparece una explicación y, cuando hay varias fuentes, el selector de estudio. El enlace desde la portada conserva el lugar y el parámetro. El control de fecha muestra solo muestras disponibles.

En Opciones avanzadas se puede elegir un período, comparar observaciones compatibles y consultar la tabla, las fuentes y los archivos. Las tablas de una o dos muestras muestran una columna por toma. Al cambiar de vista se conservan el foco y la posición de lectura. El [modelo de selección](../src/explorer/model.ts) mantiene los filtros en la URL.

Los gráficos de portada y Mediciones comparten el movimiento definido en [motion.css](../src/motion.css). El trazado y los puntos parten del eje horizontal con la misma duración y curva de aceleración. Los símbolos conservan su forma y las etiquetas muestran las cifras reales. Los cortes de la serie siguen visibles cuando faltan muestras o se desconoce el valor exacto. Con movimiento reducido se muestra directamente el resultado.

Las tablas largas usan páginas de hasta 25 filas por estudio, lugar y parámetro. La dirección conserva la página y el período. El enlace de una muestra específica la ubica aunque cambie de página después de una nueva publicación. La descarga incluye todas las filas del período seleccionado.

## Ríos de Chile

`/rios` reúne los casos de norte a sur. El selector de región ofrece la misma acción que el mapa. Dentro de una ficha, Mediciones y Cronología llevan a las secciones del río seleccionado. Las flechas recorren los resultados. La URL y la imagen compartida identifican la muestra. Los documentos, estaciones, métodos y descargas se abren a petición. El mapa solo identifica regiones que tienen fichas.

## Agua y alimentos

Los enlaces anteriores `/potable` y `/alimentos` siguen disponibles. Captación muestra agua cruda antes del tratamiento. Agua potable corresponde a la red de distribución. Riego corresponde al agua de los canales. En Alimentos se explica el alcance de los análisis de cultivos y de las medidas comunicadas. Cada resultado conserva sus propias fechas y referencias. La frase que acompaña al dato indica su significado incluso sin color.

La vista por parámetro compara tomas entre canales. La vista por canal agrupa las horas en una sola tabla. La comparación usa el código y la unidad del parámetro. Las fuentes se pueden consultar en la sección de metodología. Los valores con «<» quedan sin cuantificar. La conductividad se muestra por tramos orientativos y el pH se compara con un rango.

Para añadir una campaña, guarda un archivo `public/data/riego-AAAA-MM-DD.json` con la estructura de [la primera publicación](../public/data/riego.json). Conserva el orden de `parameters` en los valores de cada toma y usa coma decimal y punto de miles. El selector incorpora las campañas por fecha al compilar.

## Navegación y accesibilidad

Las fichas y los controles son accesibles con teclado o toque. Las transiciones respetan la preferencia de movimiento reducido. Si falla la descarga se ofrece reintento y acceso al expediente de la SMA. La consulta de dirección en Mi comuna se procesa en el dispositivo. La geolocalización es opcional y solo se solicita al activar Usar mi ubicación.
