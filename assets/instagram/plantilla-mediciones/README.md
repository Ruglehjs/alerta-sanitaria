# Plantilla histórica de mediciones ciudadanas

> Para publicaciones nuevas, sigue la [guía de publicaciones](../README.md) y usa el [marco vigente](../plantilla/marco.mjs). Esta carpeta permite reproducir el carrusel original del 20 de diciembre. Su encabezado, pie y símbolos corresponden a esa edición.

El objetivo es que una persona pueda leer el resultado en su teléfono y contrastarlo con la fuente. El cierre documenta de dónde salió la información. Evitar invitaciones a visitar la web, QR, promoción de funciones y llamados a compartir.

## Guion para dos metales y dos laboratorios

| Lámina | Pregunta | Elemento central |
| --- | --- | --- |
| 01 | ¿Qué se encontró? | Un metal, fecha de toma, lugar, recuento y barras por punto y laboratorio. |
| 02 | ¿Qué pasó con el segundo metal? | Mismo orden de puntos y escala común cuando sean comparables. |
| 03 | ¿Dónde se midió? | Mapa con los códigos del informe, agua de río y de pozo diferenciadas. Aclarar si las posiciones son aproximadas. |
| 04 | ¿De dónde salen las cifras? | Recorte del original y rótulos ampliados. Indicar informe, figura o fila, qué se transcribió y cómo se comprobó. |

La cantidad de láminas sigue la evidencia disponible. Si hay un solo metal, omitir la segunda comparación. Si el documento no permite ubicar los puntos, omitir el mapa. Si los resultados difieren, mostrar ambos sin promediarlos.

## Reglas de lectura

- Una pregunta por imagen. Conservar espacio en blanco y comprobar el resultado a 360 × 450.
- El original usa un PNG vertical de 1080 × 1350, margen lateral de 48 px y número arriba a la derecha. Lleva Barlow Condensed para títulos e IBM Plex Sans para texto y valores.
- Mostrar valor, unidad y uso de la referencia. El límite va con línea discontinua. Un resultado bajo el límite de un metal no certifica el agua.
- Respetar los decimales y el signo «<». La trama representa una cota. Si la cota impide saber de qué lado del límite está la medición, escribir «No concluyente» y adaptar el gráfico antes de exportar.
- Separar la captación previa al tratamiento, el río, el riego y el agua potable. El recuento del titular incluye únicamente la serie nombrada. Distinguir puntos, muestras y mediciones.
- En las ediciones nuevas el dominio va junto al logo arriba a la izquierda. El pie conserva la fuente. Identificar un recorte como detalle y respetar la leyenda original.
- En la descripción, separar quién midió, quién difundió y cuándo. Añadir el enlace directo al original, limitaciones y créditos. Indicar la fecha de consulta en la ficha de fuentes. Escribir texto alternativo para cada imagen.

## Fuente y revisión

Conservar el documento original y su localizador, las fechas, la unidad, la matriz, la fracción y el método disponibles. Revisar el histórico para evitar duplicados. Registrar ausencias y discrepancias. Explicar cualquier rectificación.

Si se usó IA, describir la tarea concreta y el cotejo realizado. Una segunda lectura del gráfico puede confirmar la transcripción. La confirmación de un resultado de laboratorio requiere evidencia adicional. Evitar atribuir a la IA la medición o una conclusión sanitaria.

## Reutilizar la plantilla

El [caso del Maipo](../maipo-pucv-upla-20-dic/exportar.mjs) utiliza esta versión histórica. Cada campaña conserva su propia carpeta y sus fuentes.

1. Preparar los datos revisados. El ejemplo lee el [registro del estudio](../../../src/explorer/data/maipo-2026-12-20.json) y conserva los valores originales como texto.
2. Configurar en la edición la fecha, la matriz, los laboratorios, el uso de la referencia, el límite de cada parámetro y el recuento cotejado por separado. [El gráfico](grafico.mjs) está ajustado a dos laboratorios y cuatro puntos. Otros formatos requieren revisar el espacio y los recuentos.
3. Reutilizar el [marco](marco.mjs) y los [estilos](mediciones.css). El mapa y la cartografía deben corresponder a la nueva campaña.
4. Para [el cierre](fuente.mjs), elegir un ejemplo representativo del documento. En una vista de 1.100 px de ancho, anotar el marco del recorte en `box` como izquierda, arriba, ancho y alto. En `anchor` indicar los centros de los dos rótulos y en `threshold.y` la altura del límite, si existe. Revisar que las guías terminen junto a los números y dejen los originales visibles.
5. En una edición nueva comenzar con `aprobadas.json` vacío (`{}`). El exportador conserva las imágenes aprobadas e identifica cambios por su huella SHA-256. Al cambiar los datos de una lámina, preparar una nueva edición y cotejarla antes de aprobarla.

Desde la raíz, con las dependencias del proyecto y Chrome instalados, este comando genera la edición del Maipo con los tres PNG aprobados y el cierre actualizado.

```sh
node assets/instagram/maipo-pucv-upla-20-dic/exportar.mjs
```

Antes de distribuir, comprobar en el ZIP el orden, la legibilidad, los textos alternativos, las fuentes y que no queden borradores.
