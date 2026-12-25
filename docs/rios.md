# Ríos de Chile · revisión del 25 de diciembre de 2026

Este primer corte reúne [23 hitos de siete casos](../src/rios/casos.json) y [42 resultados de cuatro ríos](../src/rios/muestras.json). Son antecedentes históricos. No permiten establecer si hoy el agua sirve para beber o regar. Cada lugar conserva la fecha de su última muestra.

## Cómo se revisó

Dos agentes cotejaron de forma independiente los hitos y las mediciones. Cada uno revisó contra los originales lo que extrajo el otro. Se contrastaron hechos, fechas y fuentes con `main` y la edición pública, ambas en `f1b7856e5b7e7b422c28046f60cee3ca7fcf114e`.

Se consultaron las páginas pertinentes de los PDF del Loa y del Cruces. Algunas descargas de la Superintendencia del Medio Ambiente (SMA) y la Cámara fallaron. En esos casos se usaron las páginas de los documentos oficiales indexadas en la web.

Se distinguen la fecha del hecho o la toma, la publicación y la consulta. La fecha de emisión se conserva en el documento. La hora de muestreo y la publicación quedan en `null` cuando se desconocen. Los signos «<» y «>» indican umbrales.

## Resultados cotejados

- **Choapa, 27 de junio de 2024.** Seis resultados en terreno, aguas arriba y abajo de la unión con la quebrada de Quilmenco. El [memorándum 09, documento 1, pp. 6 y 7](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/481) identifica las coordenadas. Se excluyeron los pozos. Falta confirmar la unidad de conductividad.
- **Damas, 8 y 26 de febrero de 2019.** Nueve resultados en la [formulación de cargos, documento 2, pp. 9 a 11, tablas 4 y 5](https://snifa.sma.gob.cl/Sancionatorio/Ficha/2734). Los ensayos 139, 140 y 197 corresponden al río. El 196 corresponde al efluente. Se conservó «>2.419,6 ger/100ml» del ensayo 139. El numeral 20 cita el oficio 476 y la tabla 4, el 467.
- **Cruces, abril y julio de 2015.** Veinte promedios de cobre y manganeso disueltos en cinco estaciones. El [informe anual de la Universidad Austral de Chile](https://sub.cehum.org/bitstream/CEHUM2018/1249/1/UACH.%20Programa%20de%20monitoreo%20ambiental%20actualizado%20del%20humedal%20del%20r%C3%ADo%20Cruces%20y%20sus%20r%C3%ADos%20tributarios.%20Informe%20anual%20correspondiente%20al%20periodo%20abril%202015%20%E2%80%93%20marzo%202016.pdf#page=42) detalla fechas y método en las pp. 42 y 43 del PDF. Las tablas 4.1.1.31 y 4.1.1.32, pp. 86 y 87, incluyen las desviaciones estándar en µg/L.
- **Loa, marzo de 1997.** Siete resultados del tranque Sloman en el [informe de la CONAMA, pp. 7 y 11](https://metadatos.mma.gob.cl/sinia/F433.pdf#page=7). Se separaron las dos tomas del día 13 por institución y laboratorio. El arsénico de Quillagua quedó pendiente por la diferencia entre mg/L en la p. 5 y ppm en la p. 10.

En el Blanco y el Aconcagua faltan los resultados finales por punto. En el Estrecho hay que aclarar el período del monitoreo y separar la descarga de la planta. En La Ligua falta comprobar si hay análisis del río aguas abajo de la confluencia.

## Ubicación y estaciones

El [listado nacional de la DGA del 25 de septiembre de 2026](https://dga.mop.gob.cl/uploads/sites/13/2026/09/Informe-Nacional-25.09.2026.xlsx) aporta 29 estaciones. Se cotejaron las filas de la hoja Nacional, códigos, nombres y coordenadas. Son referencias de ubicación. No indican que se haya tomado una muestra en esos puntos para los casos descritos. Se excluyeron dos estaciones del Huasco que no correspondían al Estrecho. La fila 907 asigna Huentelauquén a Salamanca. Se conserva el texto de origen sin atribuir esa comuna en la ficha pública.

El [mapa continental](../src/rios/regiones.json) procede de [Natural Earth, Admin 1 a escala 1:10 millones, versión 5.1.1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), de [dominio público](https://www.naturalearthdata.com/about/terms-of-use/). El [generador](../scripts/regions.py) simplifica los límites de las 16 regiones y excluye la Antártica y las islas oceánicas lejanas. El color identifica regiones con fichas disponibles.

## Huellas SHA-256 del corte revisado

| Archivo | SHA-256 |
| --- | --- |
| `src/rios/casos.json` | `a8f72dc930d672b28e25aa7b8a67186163378e6cee591d1f2569c7db0c2d7d6f` |
| `src/rios/muestras.json` | `8c1f41ae282fdb1cc7099539fc8144ef05156bf4e6a5aaddb2e1828dadc6caeb` |
| `src/rios/estaciones.json` | `f2e2a64239792d5648f03dde41dd3309307843e7d497772e8a1be1dc037cf6f8` |
| DGA, informe nacional en Excel | `3d781c8476c7042ebb8de2d3e2cc6816e03f1275265eecb72ca82008e5df36e7` |
| Cruces, PDF de la Universidad Austral de Chile | `7200f807ad3d8778e2c41274f5fff992c38b4b4e672cacc0fb7aa1f98aa0755e` |
| Loa, PDF de la CONAMA | `313a582640abe340920f17f22264c0b578b4028b4adcf9c057659bdf2d52fffb` |
| Loa, [informe del SAG de mayo de 2000, copia en Edición Cero](https://edicioncero.cl/wp-content/uploads/2019/02/Informe_SAG_Contaminacion_Rio_Loa_1997-2.pdf#page=8) | `7243cf3eeacab2e60ebcca729b2857529842ff1fd61ab55ec147d8fcd0da35df` |

Las [pruebas de regresión](../tests/rios-data.test.mjs) se ejecutan con `node --test tests/rios-data.test.mjs`. Al añadir una campaña, conserva el registro de revisiones anteriores y documenta cualquier rectificación.
