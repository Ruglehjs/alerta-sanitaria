# Interfaz del monitor

La portada abre en modo oscuro y respeta la elección guardada del visitante. Muestra la última lectura y los siete días de la estación. Los selectores cambian el lugar y el parámetro. El enlace y la imagen de **Compartir** reflejan la selección. Cada curso tiene una foto de contexto con su crédito.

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

En `/mediciones` se elige una estación y una fecha. El enlace desde la portada conserva la estación y el parámetro. Al superar 31 muestras en varios meses aparece un filtro mensual. El período de evolución termina en la fecha elegida. La línea mantiene los cortes cuando faltan muestras o solo se conoce el límite de cuantificación. En períodos largos, los botones se espacian según el ancho disponible y la tabla conserva el acceso a cada ficha. Los estudios de otras entidades se presentan por separado.

## Agua y alimentos

El menú agrupa Agua potable y Riego y alimentos. La portada también tiene un acceso directo a cada sección. En las tablas, el rojo identifica los resultados sobre el límite o fuera de rango. Los resultados dentro del límite se muestran en negro en el modo claro y en verde en el oscuro. Las etiquetas de texto permiten leer el resultado sin depender del color.

La vista por parámetro compara tomas entre canales. La vista por canal agrupa las horas en una sola tabla. La comparación usa el código y la unidad del parámetro. Las fuentes se pueden consultar en la sección de metodología. Los valores con «<» quedan sin cuantificar. La conductividad se muestra por tramos orientativos y el pH se compara con un rango.

Para añadir una campaña, guarda un archivo `public/data/riego-AAAA-MM-DD.json` con la estructura de [la primera publicación](../public/data/riego.json). Conserva el orden de `parameters` en los valores de cada toma y usa coma decimal y punto de miles. El selector incorpora las campañas por fecha al compilar.

## Navegación y accesibilidad

Las fichas y los controles son accesibles con teclado o toque. Las transiciones respetan la preferencia de movimiento reducido. Si falla la descarga se ofrece reintento y acceso al expediente de la SMA. La consulta de dirección en Mi comuna se procesa en el dispositivo. La geolocalización es opcional y solo se solicita al activar Usar mi ubicación.
