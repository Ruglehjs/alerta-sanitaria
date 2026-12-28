# Los Bronces en los documentos

Alerta Sanitaria cotejó los registros entre el 25 y el 27 de diciembre de 2026, hora de Chile. En **Más → Aportes ciudadanos → Ver hallazgos** cada tema parte con una conclusión y su alcance. Los documentos se refieren al plan de control de Los Bronces y a dos incidentes de 2019. El material se consulta dentro de Aportes ciudadanos.

En `/aportes-ciudadanos/los-bronces` se cambia de tema con Mapocho, Quilapilún o Colina. En Mapocho, **Mediciones, diferencias y fuentes** permite revisar las diferencias con las actas. En Quilapilún y Colina, **Análisis y fuentes** abre el detalle. La selección se conserva al compartir el enlace. Con `?ficha=monitoreo&vista=fuentes` se llega directamente a las referencias. Las vistas `terreno`, `redox-yl` y `redox-sf` abren el cotejo de las lecturas de terreno. Las vistas `manganeso`, `san-francisco` y `yerba-loca` abren el sector elegido para comparar los dos laboratorios. La vista `rotulos` contrasta dos informes de la DGA. Las vistas `cobre`, `unidad` y `plan` abren los demás apartados del Mapocho. Las fichas de los incidentes permiten revisar las medidas con `plazos` y comparar los registros de avance con `cierres`.

Los gráficos reutilizan los componentes de Mediciones. La planilla de octubre identifica los lugares y los anexos de diciembre aportan las mediciones de agua superficial. Al preparar cada edición se verifican los resultados. Si falta un documento, hay muestras duplicadas o los valores dejan de respaldar una conclusión, se oculta el hallazgo afectado.

![Apartados del análisis del Mapocho en Aportes ciudadanos](imagenes/cruces-archivo.png)

## Antecedentes revisados el 27 de diciembre de 2026

Las [doce fichas](../src/aportes/antecedentes.json) identifican el documento, la página o las filas y el alcance de cada lectura. Para abrir el recuento de agua usa `/aportes-ciudadanos/los-bronces?antecedente=registro-agua`. La fecha de revisión corresponde al cotejo. Cuando se desconoce la fecha del documento, la ficha lo señala.

En la planilla adjunta al documento 16112, hoja Data 2016-2020, 124 de 333 registros mencionan agua entre enero de 2016 y el 13 de mayo de 2020. La columna O contiene 26 menciones y la Q contiene 111. Se descontaron los 13 registros que aparecen en ambas. Una mención no acredita contaminación. Hay códigos repetidos y 2020 tiene cobertura parcial.

El cotejo en Linux contrasta la planilla con un segundo lector y verifica por separado las páginas citadas de seis PDF. Gemini Neon ayudó a ordenar temas a partir de grupos y recuentos. El texto y las cifras de las fichas se revisaron con los originales. El archivo de trabajo y los extractos pendientes quedan fuera del índice del sitio.

## Tres lecturas de terreno difieren entre la planilla diaria y el acta

El 13 de diciembre, en Los Almendros, el CEA anotó un pH de terreno de 10,153 en la planilla diaria y de 6,153 en el acta. El segundo valor aparece también en la planilla complementaria. El certificado 70138, página 1, informa 6,437 de pH **de laboratorio**. Esa medición se hizo por separado.

| Fecha en 2026 y punto | Inicio y lectura del equipo, hora de Chile | Diaria | Acta, pág. 4 | Complementaria del 17 |
| --- | --- | --- | --- | --- |
| 13 dic · Mapocho en Los Almendros · pH | 10:49 y 10:52 | F60 · 10,153 | E-IAT1406 · 6,153 | F31855 · 6,153 |
| 13 dic · Yerba Loca antes de San Francisco · potencial redox | 10:31 y 10:33 | F47 · 306,4 mV | E-IAT1405 · 304,6 mV | F31870 · 306,4 mV |
| 15 dic · San Francisco antes de Yerba Loca · potencial redox | 10:58 y 11:01 | F33 · 293,3 mV | E-IAT1488 · 293,5 mV | F32066 · 293,5 mV |

El [anexo del 13, publicado el 14](https://snifa.sma.gob.cl/General/Descargar/2072100009386) identifica las muestras 70138-1/2026.0 y 70139-1/2026.0. El [anexo del 15](https://snifa.sma.gob.cl/General/Descargar/2072100009389) identifica la 70808-1/2026.0. En los tres casos revisamos la hoja DatosMonitoreo y la página 1 del certificado. La página 3 del acta indica el intervalo de muestreo. Para el día 13, el texto extraído de las actas muestra «20260» donde el certificado dice «2026.0». El número de acta del certificado, el punto, el día y la hora inicial coinciden.

La [planilla complementaria del 17](https://snifa.sma.gob.cl/General/Descargar/2071200009393) omite el sufijo «.0». Se preservó cada identificador original. Los tres cotejos se hicieron por lugar, fecha, hora, número de muestra, parámetro, grupo, signo y unidad. La complementaria coincide con el acta en dos casos y con la diaria en el de Yerba Loca. No hay antecedentes suficientes para atribuir la causa o hablar de una rectificación formal. Las tres diferencias se refieren a los anexos públicos. La planilla filtrada sirvió para identificar los lugares del plan.

### Cobertura y reproducción

Revisamos las 75 tomas de cinco puntos en los 15 anexos diarios del 9 al 23. Para cada una cotejamos conductividad, oxígeno disuelto, pH, potencial redox, sólidos disueltos totales y temperatura con el acta. De las 450 lecturas de terreno, 447 coinciden y tres difieren. Los 75 valores de pH de laboratorio coinciden con sus certificados. La diferencia de hora de inicio en otras dos tomas se registra aparte. Este cotejo evalúa la concordancia de documentos. No mide la precisión del instrumento ni la condición sanitaria del cauce.

El [programa de cotejo](../scripts/cotejo_terreno.py) utiliza Python 3.11 o posterior, pypdf y openpyxl. Con los 15 anexos públicos guardados como `9.zip` hasta `23.zip` en una carpeta, se ejecuta en Linux con `python scripts/cotejo_terreno.py CARPETA src/aportes/edicion.json`. Verifica las [huellas de la edición revisada](../src/aportes/edicion.json), lee solo los libros, actas y certificados pertinentes y produce el [resumen de diferencias](../src/aportes/terreno.json). No escribe en el histórico. Una segunda extracción con otro lector de los documentos dio las mismas tres discrepancias.

## Los Almendros, 10 y 17 de diciembre de 2026

El 10 y el 17 de diciembre, el Centro de Ecología Aplicada (CEA) registró más del doble de manganeso disuelto que la DGA en Los Almendros. Son las dos fechas del 9 al 23 con resultados de ambos laboratorios identificados para ese sector y esa fracción en las series cotejadas. El lugar figura en la fila 70 de la planilla filtrada. Las concentraciones provienen de los informes públicos.

### 17 de diciembre · Seguimiento de la cuenca del Maipo

| Hora de Chile | Manganeso disuelto | Muestra y método | Documento |
| --- | ---: | --- | --- |
| 10:48 | 2,05 mg/L | CEA, 71674-1/2026.0, DI-212 v2, ICP-MS | [Anexo del 17](https://snifa.sma.gob.cl/General/Descargar/2071200009393), certificado pág. 1 y DatosMonitoreo, F182 |
| 11:05 | 0,898 mg/L | DGA, muestra 1, MP1, BNA 05722002-3, SM 3120 B | [Informe 423/26 emitido el 22, págs. 1 y 3](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20423-26.pdf#page=3) |

La resta da 1,152 mg/L. Entre las tomas transcurrieron 17 minutos. Los laboratorios usaron métodos diferentes. Ambas fuentes identifican Los Almendros, pero no se pudo verificar la coincidencia exacta de coordenadas. Dos tomas independientes no permiten atribuir la diferencia a un error ni estimar cómo cambió el río en ese intervalo. El límite de riego para el manganeso total no se aplica a la fracción disuelta.

**Hay una discrepancia de 22 minutos dentro del anexo del CEA.** En la planilla de datos, las celdas H180 a H183 registran las 10:26. El acta de terreno del informe E-IAT1580 y el certificado de la misma muestra registran las 10:48. Conservamos ambos horarios y usamos el que respaldan el acta y el certificado.

**Rectificación de la lectura del informe 423/26.** Antes la interfaz interpretaba como totales las columnas As, Cd, Cu, Fe, Mn y Mo. Al cotejar las páginas 2 y 3 el 25 de diciembre, vimos que el informe separa las columnas disueltas pero no especifica «total» junto a esos símbolos. Hasta confirmar esa fracción, las seis cifras quedan sin evaluación de riego y sin calcular diferencias de concentración. Por ejemplo, el CEA informa 4,48 mg/L de hierro total en F181 y la DGA consigna 5,120 mg/L en «Fe». La referencia de 5 mg/L se aplica solo al resultado del CEA. Se conservan los valores originales, las fechas y las direcciones anteriores.

![Dos muestras de manganeso disuelto del río Mapocho en el gráfico de Mediciones](imagenes/contraste-los-almendros.png)

### 10 de diciembre · Seguimiento del derrame

| Hora de Chile | Manganeso disuelto | Muestra y método | Documento |
| --- | ---: | --- | --- |
| 10:43 | 3,17 mg/L | CEA, 69315-1/2026.0, DI-212 v2, ICP-MS | [Anexo del 10](https://snifa.sma.gob.cl/General/Descargar/2072100009375), certificado pág. 1, acta E-IAT1317 pág. 3 y DatosMonitoreo, F70 |
| 11:35 | 1,340 mg/L | DGA, muestra 1, SM 3120 B | [Informe 411-A/26 emitido el 17, págs. 1 y 3](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20411-A-26.pdf#page=3) |

La diferencia fue de 1,83 mg/L en dos tomas iniciadas con 52 minutos de separación. La DGA emitió el certificado el 17, una semana después de la toma. El selector de fecha conserva cada campaña por separado y no traza una curva entre los dos laboratorios. Para contrastar las dos fechas se usó solo la columna disuelta identificada expresamente en los cuatro documentos.

## San Francisco y Yerba Loca, 10 y 15 de diciembre de 2026

En ambos cauces, el CEA tomó la muestra antes que la DGA y registró una concentración mayor de manganeso disuelto en cada fecha. Las horas corresponden a Chile continental. Las cuatro tomas del CEA se analizaron con DI-212 v2, ICP-MS. Las de la DGA usaron SM 3120 B. No se pudo confirmar que los puntos tuvieran las mismas coordenadas.

| Día y sector antes de la confluencia | CEA en mg/L y hora | Muestra del CEA | DGA en mg/L y hora | Informe DGA y muestra | Separación |
| --- | --- | --- | --- | --- | ---: |
| [15 dic](https://snifa.sma.gob.cl/General/Descargar/2072100009389), San Francisco | 5,79 a las 10:58 | 70808-1/2026.0 | 5,450 a las 14:04 | [418/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20418-26.pdf#page=3), 5 | 186 min |
| 15 dic, Yerba Loca | 0,655 a las 11:05 | 70807-1/2026.0 | 0,508 a las 14:26 | 418/26, 6 | 201 min |
| [10 dic](https://snifa.sma.gob.cl/General/Descargar/2072100009375), San Francisco | 8,09 a las 10:21 | 69317-1/2026.0 | 5,430 a las 10:30 | [412-A/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-A-26.pdf#page=3), 1 | 9 min |
| 10 dic, Yerba Loca | 0,721 a las 10:26 | 69316-1/2026.0 | 0,493 a las 10:50 | 412-A/26, 2 | 24 min |

En DatosMonitoreo, F42 corresponde a San Francisco antes de Yerba Loca (SF-AYL) y F56 a Yerba Loca antes de San Francisco (YL-ASF). Los códigos identifican dos cauces distintos. Solo el primero figura en la fila 70 del plan. Las cuatro concentraciones de cada fecha provienen de informes públicos.

### Dos informes de la DGA repiten seis cifras con otros rótulos

El [informe 412-A/26, pág. 3](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-A-26.pdf#page=3), emitido el 17 de diciembre para el seguimiento del derrame, presenta dos columnas de manganeso. Las seis cifras de los tres registros aparecen en columnas de níquel del [informe 412/26, pág. 2](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-26.pdf#page=2), emitido el 22 para el programa de observación del Maipo. El [níquel en el propio 412-A/26, pág. 4](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-A-26.pdf#page=4), tiene otras cifras.

| Registro del 10 dic y hora | Mn y Mn disuelto en 412-A/26 | Ni y Ni disuelto en 412/26 | Ni y Ni disuelto en 412-A/26 |
| --- | --- | --- | --- |
| 1, San Francisco, 10:30 | 5,550 y 5,430 | 5,550 y 5,430 | 0,067 y 0,058 |
| 2, Yerba Loca, 10:50 | 0,541 y 0,493 | 0,541 y 0,493 | 0,016 y 0,014 |
| 3, Molina, 09:55 | 0,113 y 0,011 | 0,113 y 0,011 | &lt;0,007 y &lt;0,007 |

Todas las cifras están en mg/L. La primera página de cada informe permite cotejar el número, la hora y el lugar. La coincidencia no acredita que se analizara la misma muestra ni permite corregir un resultado. Se conserva el rótulo original. El 412/26 no se agregó a la serie de manganeso.

El [cotejo reproducible](../scripts/cotejo_rotulos.py) usa una carpeta con `lab.json` del catálogo de la DGA y los archivos públicos `412-A-26.pdf` y `412-26.pdf`. Con Python y pypdf, `python scripts/cotejo_rotulos.py CARPETA` imprime el resultado para compararlo con el [extracto revisado](../src/aportes/rotulos.json). Comprueba las huellas de ambos archivos y contrasta encabezados, muestras, unidades, métodos, signos y cifras. Una edición que cambie exige revisar nuevamente las páginas antes de actualizar la ficha.

### Alcance del cruce

Entre el 9 y el 23 de diciembre, el CEA informó 75 tomas en cinco puntos. Revisamos 26 registros de siete informes del catálogo de la DGA. Exigimos el mismo día de toma, sector, tipo de agua, parámetro, fracción y unidad. Seis pares cumplieron el criterio. Ocho registros de la DGA eran de canales, ocho correspondían a otros sectores y cuatro no informaban manganeso disuelto. Quedaron 69 tomas del CEA sin par. Los seis pares tienen una separación de 9 a 201 minutos. Sus diferencias no permiten estimar un sesgo de laboratorio.

El 26 de diciembre contrastamos las 525 lecturas de los 15 anexos con el histórico público, incluidas las 22 con signo «&lt;». Coincidieron las concentraciones, las unidades y los signos. Además de la hora de Los Almendros del 17, la muestra 72365-1/2026.0 del [19 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2071200009398) en SF-VTO registra las 08:25 en la planilla (filas 50, 51 y 53 a 57) y las 08:08 en el histórico respaldado por el acta y el certificado. Los dos horarios se conservan. Este sector no pertenece a los tres puntos de la fila 70.

## Los tres puntos del plan de monitoreo

En `/aportes-ciudadanos/los-bronces/graficos?estudio=monitoreo` se consultan las mismas muestras que en la serie de Anglo American publicada en la SMA. El recorte abarca del 9 al 23 de diciembre, incluso si luego se amplía la serie original. Se conservan los identificadores de muestra, certificados, filas, horas de toma y de planilla y fecha de publicación. La vista de comparación permite cambiar el par y consultar, debajo del gráfico, el valor del tercer punto en esa fecha.

El registro de compromisos de Los Bronces 544889 indica el 15 de octubre de 2026 en Hoja1, A2. La fila 70 identifica el compromiso LB-0014-0381. Las celdas B70 y F70 describen la toma diaria de calidad del agua mientras dure una descarga excepcional de drenajes y durante uno o dos días posteriores, hasta verificar una tendencia decreciente. El registro continuo corresponde al caudal vertido. La verificación semestral propuesta en U70 a W70 se refiere a otra actividad.

La [SMA reproduce el considerando 7.8 f en la página 3](https://snifa.sma.gob.cl/General/Descargar/2070300009338#page=3). La [resolución de 2007, págs. 145 y 149, copia alojada por CIPER](https://www.ciperchile.cl/wp-content/uploads/6481_2007_11_26_RE.pdf#page=145), y el [informe del CEA del 23, tabla 2, págs. 5 y 6, incluido en el anexo público](https://snifa.sma.gob.cl/General/Descargar/2071400009425) permiten cotejar los nombres y códigos. El [SEA confirma Paso Marchant superficial en la página 72](https://firma.sea.gob.cl/publicaciones/2025/04/04/1743777259_2164849045#page=72). Usamos códigos y nombres para vincular los documentos. Sus sistemas de coordenadas difieren.

Cada uno de los tres lugares tiene 15 muestras diferentes en los [anexos diarios](fuentes.md). Se comprobaron 315 resultados de siete parámetros en la hoja DatosMonitoreo. Catorce llevan «&lt;». Cada una de las tres mayores concentraciones de cobre total entre esas quince tomas se registró el 19 de diciembre. Los valores descendieron en las cuatro tomas siguientes en cada punto.

| Lugar y código | [19 dic, mg/L](https://snifa.sma.gob.cl/General/Descargar/2071200009398) | [23 dic, mg/L](https://snifa.sma.gob.cl/General/Descargar/2071400009425) | Baja | Celdas, 19 y 23 |
| --- | ---: | ---: | ---: | --- |
| Estero San Francisco en Paso Marchant, SF-PMS, 9-87 | 489 | 6,57 | 98,7 % | F194 y F180 |
| Estero San Francisco antes de Yerba Loca, SF-AYL, 9-22 | 408 | 5,59 | 98,6 % | F180 y F194 |
| Río Mapocho en Los Almendros, RM-LA, 9-28 | 180 | 3,18 | 98,2 % | F222 y F236 |

En cada punto calculamos la baja porcentual como `100 × (valor del 19 − valor del 23) / valor del 19` y redondeamos a un decimal. Las 45 tomas superaron la referencia de 0,20 mg/L para riego. Las horas de toma difieren y se muestran junto a cada valor.

Para dar contexto al descenso, comparamos las muestras del 23 con las del [18 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2071200009396), la fecha inmediatamente anterior al mayor valor. El 18 el CEA midió 4,40 mg/L en Paso Marchant (09:46, F138), 3,21 mg/L antes de Yerba Loca (11:52, F208) y 2,44 mg/L en Los Almendros (12:26, F236). Las horas corresponden a Chile continental y las celdas a DatosMonitoreo. En los tres puntos la toma del 23 fue mayor que la del 18.

Las tomas puntuales no determinan el máximo del día, la causa de una variación, la recuperación del cauce ni el cumplimiento íntegro del plan. La [medida 3 de diciembre, pág. 11](https://snifa.sma.gob.cl/General/Descargar/2070300009338#page=11) describe cinco puntos y tiene un alcance propio. La estación en línea de Paso Marchant se distingue de SF-PMS en la [aclaración de la SMA, pág. 121, nota 4](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=121).

La fila 962 del libro corresponde a otro programa. El [compromiso 9.25 de 2025, págs. 154 y 155](https://firma.sea.gob.cl/publicaciones/2025/04/04/1743777259_2164849045#page=154), considera monitoreo trimestral de SF-AYL e YL-ASF e informe anual. Sus parámetros y su frecuencia se mantienen separados. La resolución expresa la conductividad en µS/cm. La celda F962 transcribe pS/cm.

### Cuándo se menciona un control cada cuatro horas

El archivo 191092 es una copia del procedimiento de emergencia por derrames a cursos de agua superficiales y suelo en Los Bronces. La portada indica PNP.DLBSHPLA.1072, versión 3.1, inicio el 1 de octubre de 2024 y revisión el 1 de octubre de 2027. La copia está marcada como no controlada. Las fechas impresas no confirman qué versión se aplicó en diciembre de 2026.

- El plan de mitigación del anexo 1, página 25, considera una emergencia declarada. Además de la zona afectada y los puntos aguas arriba y abajo, nombra Paso Marchant, el estero San Francisco antes de Yerba Loca y el río Mapocho en Los Almendros. Menciona controles diarios durante la descarga y hasta comprobar una tendencia a la baja.
- El anexo 2, páginas 26 y 27, contempla esos tres lugares y menciona pH, conductividad eléctrica, sulfatos, hierro y cobre. Dice «Frecuencia diaria mínima de toma de muestra es de 4 horas». La persona a cargo de Medio Ambiente en la operación define las frecuencias posteriores y los puntos adicionales. El texto permite detener las mediciones dos días después de detectar la normalización de los parámetros.
- En la página 16, la mención de cuatro horas se refiere al agua del dren y a los datos de piezómetros. Es un control distinto.

Una baja de las concentraciones y una normalización de los parámetros son condiciones distintas. Falta confirmar si se declaró la emergencia, qué versión se aplicó y qué instrucciones de muestreo se dieron. No inferimos una cuota de seis tomas al día.

Para los tres puntos revisamos 630 filas en las 15 planillas diarias. Hay 45 identificadores distintos, uno por día y lugar. La columna de parámetro incluye pH, conductividad eléctrica, cobre y hierro. Los sulfatos aparecen en la complementaria del 17, con **12 resultados del 9 al 12**. Para esos resultados coinciden lugar, día y hora con las planillas diarias y cambia el identificador. En las 168 filas comparables coinciden valores y signos. El sulfato es un parámetro adicional. Los identificadores diferentes no permiten decidir si se trata de la misma muestra física ni contar otra visita.

## Quilapilún, 11 de marzo de 2019

La hoja 2019 de la planilla 46, fila 73 y celdas P75 a Q77, describe una filtración de agua de proceso y las acciones asociadas. La presentación 7137, láminas 5 y 13, permite identificar el incidente y cotejar los plazos. Los archivos no acreditan cuál de las fechas se aprobó ni cuándo se ejecutó el trabajo.

Para el plan de mantención, la presentación 7137 propone el 30 de abril y la planilla 46 indica el 13 de septiembre en Q75. Las fechas están separadas por 136 días corridos. Para el monitoreo remoto, las fechas son el 30 de junio y el 30 de septiembre (Q76, 92 días). Para la gestión del cambio figuran el 30 de marzo y el 30 de abril (Q77, 31 días). La cuadrilla de inspección coincide el 30 de abril (Q74). Se excluyó la primera pareja de fechas porque revisar el procedimiento e instruir a los operadores son acciones diferentes (P73 y Q73).

## Colina, 1 y 2 de enero de 2019

En `/aportes-ciudadanos/los-bronces/graficos?estudio=colina&segundo=1349` se consulta el primer segundo en que el acumulado supera la capacidad de la barrera. La fuente es el gráfico 1 de la presentación 50, lámina 10. Su eje contiene 2.701 marcas consecutivas entre las 23:30 y las 00:15. Se conservan las horas del archivo, que no informa zona horaria. Las [tres series derivadas](../src/explorer/data/colina-2019.json) usan enteros para la milésima de L/s y de m³.

En las 1.406 marcas de aumento del acumulado, índices 820 a 2.225 contando desde cero, la diferencia de caudales integrados fue de 1.137,744 menos 300,537 m³. A los 837,207 m³ se les descontó la capacidad del pretil, 428,7 m³. El exceso calculado de 408,507 m³ depende del intervalo de integración. La lámina informa 408 m³ y la planilla de incidentes 46, hoja 2019, celdas H8 y L8 a N8, consigna 260 m³ y afectación de suelo. Estos documentos no cuantifican el volumen que llegó al río.

En Colina se compararon las 14 medidas de las láminas 26 y 27 de la presentación 50 con P8 a Q21 de la hoja 2019. Once plazos coinciden. La presentación indica el 15 de marzo para comunicación y el 30 de junio para la contención de tuberías y la detección de fallas. Q18, Q19 y Q20 indican el 30 de septiembre en los tres casos. Las diferencias son 199, 92 y 92 días corridos. En los dos incidentes hay 12 plazos iguales, seis distintos y una acción sin equivalencia.

## Tres copias del registro de cierres

La planilla 46 y las planillas adjuntas a los archivos con códigos 2019 y 16112 tienen distintas huellas digitales. Coinciden sus descripciones de ambos incidentes y las 19 medidas con sus plazos en la hoja 2019. Las tres registran 260 m³ en M8. Se contaron las medidas con 100 % en S8 a S21 y S73 a S77 y se comprobó cada proporción contra T8 y T73.

| Archivo del ZIP | «Fecha Registro» de U2 | Última fecha de incidente en la hoja | Colina | Quilapilún |
| --- | --- | --- | --- | --- |
| Planilla 46 | 4 sep 2019 | 26 sep 2019 | 14 de 14 | 4 de 5 |
| Adjunto del archivo 2019 | 27 sep 2019 | 26 sep 2019 | 12 de 14 | 3 de 5 |
| Adjunto del archivo 16112 | 29 nov 2019 | 1 dic 2019 | 14 de 14 | 5 de 5 |

En Colina difieren S19 y S20. En Quilapilún cambian la instrucción de operadores (S73) y el monitoreo remoto (S76). Dos copias incluyen hechos posteriores a la fecha de U2. No se puede establecer el orden de las versiones ni inferir que se reabrió una medida. El estado anotado no acredita ejecución efectiva ni fecha real de cierre. Las copias de una planilla no son fuentes independientes.

La procedencia de los documentos internos no cuenta con certificación independiente. Alerta Sanitaria registra las cifras con el alcance indicado en cada original. No publica las copias internas ni los datos de trabajadores.

![Gráfico del volumen acumulado en Colina en el primer cruce de la capacidad](imagenes/colina-2019.png)

## Fichas de los archivos del ZIP

En la ruta `/aportes-ciudadanos/los-bronces` están las [tres fichas](../src/explorer/data/los-bronces.json). Alerta Sanitaria revisó cinco registros del paquete principal y dos planillas adjuntas el 25 y el 26 de diciembre de 2026. Los identificadores aparecen junto a las cifras, con el detalle de la hoja, celda, página o lámina en **Análisis y fuentes → Fuentes y método**. El enlace conserva la ficha y el apartado consultados. Las imágenes de manganeso y cobre identifican cada columna, la hora de cada toma y el origen público de las mediciones.

![Resumen del plan de monitoreo y acceso al análisis](imagenes/los-bronces.png)
