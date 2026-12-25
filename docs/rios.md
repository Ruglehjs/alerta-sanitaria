# Ríos de Chile · revisión del 25 de diciembre de 2026

La edición para revisión conserva el Mapocho como inicio. El selector de la cabecera cambia de río sin perder la sección. Los otros nueve ríos reúnen [3.024 resultados](mediciones-rios.md), [145 hitos y 69 noticias](investigacion-rios.md), además de 40 estaciones de referencia. El Blanco y el Aconcagua tienen fichas distintas. Los enlaces de la ficha conjunta se mantienen.

Las portadas usan [fotos de cada río o su entorno](../src/rios/paisajes.json) y la última toma de la serie elegida. La [guía del color](referencias-riego.md) explica los parámetros comparables. Las mediciones con hora desconocida conservan la fecha sin asignarles medianoche. La procedencia de las fotografías de los gobiernos está en [Retratos](retratos.md).

## Qué se pudo respaldar

Al 25 de diciembre de 2026, el [archivo privado](../deploy/database/README.md) contiene las filas, el catálogo general, las fotos y sus créditos, los informes de cotejo y las versiones disponibles de los documentos originales. Hay que distinguir la ficha guardada de la descarga de la fuente. La comprobación por dirección de origen, sin el fragmento de página, dio estos resultados para los nueve ríos.

| Contenido regional | Registros | Con copia del enlace citado | Con descarga pendiente |
| --- | ---: | ---: | ---: |
| Mediciones | 3.024 | 3.009 | 15 |
| Cronología | 145 | 135 | 10 |
| Noticias | 69 | 69 | 0 |

Las 15 lecturas históricas son las nueve del Damas y las seis del Choapa descritas abajo. Se conservaron el valor, la fecha, el signo y la localización en el expediente. Un enlace caído no borra una lectura. Cuando existe otro antecedente, se archiva con su propia URL y alcance. El [monitor editorial](../deploy/editorial/README.md) reintenta los anexos y guarda las referencias que necesitan revisión.

Dos revisiones del 25 de diciembre confirmaron esas 15 cifras en páginas indexadas de los documentos de la SMA. En el Damas se cotejaron los ensayos 140, 139 y 197 de las tablas 4 y 5. Se excluyó el efluente del ensayo 196. La resolución del 27 de octubre de 2021 figura bajo los identificadores [20601056150](https://snifa.sma.gob.cl/General/Descargar/20601056150#page=11) y [20601048110](https://snifa.sma.gob.cl/General/Descargar/20601048110#page=11). Ambos enlaces se revisan por separado hasta comparar los archivos. En el Choapa se cotejaron los dos puntos de la unión con la quebrada de Quilmenco en el [memorándum ORC 09 de 2024, pp. 6 y 7](https://snifa.sma.gob.cl/General/Descargar/20701007326#page=6). Las páginas indexadas permiten comprobar los valores, pero sigue pendiente la copia íntegra de los documentos.

Las últimas tomas por punto y estudio se detallan en [Mediciones de los ríos](mediciones-rios.md). La fecha de la portada es la de la muestra de la serie elegida, aunque haya una noticia más reciente.

| Insumo del 25 de diciembre | SHA-256 |
| --- | --- |
| `src/rios/casos.json` | `4d4aaf83858d602b176312fdce6ed3b6b0134a6305cc2d2a998f609c42d17e8d` |
| `src/rios/muestras.json` | `738b4094b69b66340324061ddd7f77ceead5a76a1c29e823ce62f38ac61ca9f1` |
| `src/rios/noticias.json` | `eb43863a7b4110986b8dc9219e302b3b32c7ffcba7a4a5a6914f2f5295b06a4e` |
| `src/rios/estaciones.json` | `7f79da639772994f0f9f1f1565900e55a6e27f86a54a239f3bc0cd7d50e70001` |

## Primer corte conservado

Los datos y huellas que siguen corresponden al corte anterior a la ampliación. Las mediciones que entonces faltaban se distinguen de los resultados históricos incorporados en esta revisión.

Este primer corte reúne [23 hitos de siete casos](../src/rios/casos.json) y [42 resultados de cuatro ríos](../src/rios/muestras.json). Son antecedentes históricos. No permiten establecer si hoy el agua sirve para beber o regar. Cada lugar conserva la fecha de su última muestra.

### Cómo se revisó

Dos agentes cotejaron de forma independiente los hitos y las mediciones. Cada uno revisó contra los originales lo que extrajo el otro. Se contrastaron hechos, fechas y fuentes con `main` y la edición pública, ambas en `f1b7856e5b7e7b422c28046f60cee3ca7fcf114e`.

Se consultaron las páginas pertinentes de los PDF del Loa y del Cruces. Algunas descargas de la Superintendencia del Medio Ambiente (SMA) y la Cámara fallaron. En esos casos se usaron las páginas de los documentos oficiales indexadas en la web.

Se distinguen la fecha del hecho o la toma, la publicación y la consulta. La fecha de emisión se conserva en el documento. La hora de muestreo y la publicación quedan en `null` cuando se desconocen. Los signos «<» y «>» indican umbrales.

### Resultados cotejados

- **Choapa, 27 de junio de 2024.** Seis resultados en terreno, aguas arriba y abajo de la unión con la quebrada de Quilmenco. El [memorándum 09, documento 1, pp. 6 y 7](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/481) identifica las coordenadas. Se excluyeron los pozos. Falta confirmar la unidad de conductividad.
- **Damas, 8 y 26 de febrero de 2019.** Nueve resultados en la [formulación de cargos, documento 2, pp. 9 a 11, tablas 4 y 5](https://snifa.sma.gob.cl/Sancionatorio/Ficha/2734). Los ensayos 139, 140 y 197 corresponden al río. El 196 corresponde al efluente. Se conservó «>2.419,6 ger/100ml» del ensayo 139. El numeral 20 cita el oficio 476 y la tabla 4, el 467.
- **Cruces, abril y julio de 2015.** Veinte promedios de cobre y manganeso disueltos en cinco estaciones. El [informe anual de la Universidad Austral de Chile](https://sub.cehum.org/bitstream/CEHUM2018/1249/1/UACH.%20Programa%20de%20monitoreo%20ambiental%20actualizado%20del%20humedal%20del%20r%C3%ADo%20Cruces%20y%20sus%20r%C3%ADos%20tributarios.%20Informe%20anual%20correspondiente%20al%20periodo%20abril%202015%20%E2%80%93%20marzo%202016.pdf#page=42) detalla fechas y método en las pp. 42 y 43 del PDF. Las tablas 4.1.1.31 y 4.1.1.32, pp. 86 y 87, incluyen las desviaciones estándar en µg/L.
- **Loa, marzo de 1997.** Siete resultados del tranque Sloman en el [informe de la CONAMA, pp. 7 y 11](https://metadatos.mma.gob.cl/sinia/F433.pdf#page=7). Se separaron las dos tomas del día 13 por institución y laboratorio. El arsénico de Quillagua quedó pendiente por la diferencia entre mg/L en la p. 5 y ppm en la p. 10.

En el Blanco y el Aconcagua faltan los resultados finales por punto. En el Estrecho hay que aclarar el período del monitoreo y separar la descarga de la planta. En La Ligua falta comprobar si hay análisis del río aguas abajo de la confluencia.

### Ubicación y estaciones

El [listado nacional de la DGA del 25 de septiembre de 2026](https://dga.mop.gob.cl/uploads/sites/13/2026/09/Informe-Nacional-25.09.2026.xlsx) aporta 29 estaciones. Se cotejaron las filas de la hoja Nacional, códigos, nombres y coordenadas. Son referencias de ubicación. No indican que se haya tomado una muestra en esos puntos para los casos descritos. Se excluyeron dos estaciones del Huasco que no correspondían al Estrecho. La fila 907 asigna Huentelauquén a Salamanca. Se conserva el texto de origen sin atribuir esa comuna en la ficha pública.

El [mapa continental](../src/rios/regiones.json) procede de [Natural Earth, Admin 1 a escala 1:10 millones, versión 5.1.1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), de [dominio público](https://www.naturalearthdata.com/about/terms-of-use/). El [generador](../scripts/regions.py) simplifica los límites de las 16 regiones y excluye la Antártica y las islas oceánicas lejanas. El color identifica regiones con fichas disponibles.

### Huellas SHA-256 del primer corte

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
