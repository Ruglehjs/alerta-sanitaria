# Mediciones de los ríos

El 25 de diciembre de 2026 se revisaron 3.024 resultados de nueve ríos en [muestras.json](../src/rios/muestras.json). El Mapocho conserva sus series en el explorador. La fecha de la última toma depende del punto y del estudio. Esta selección no acredita que el agua de un río sea segura para beber, bañarse o regar.

El [cotejo de la red potable y los canales](#red-potable-y-canales-del-mapocho) se conserva aparte de las mediciones en los ríos.

## Qué muestra cada ficha

La tabla identifica una lectura de la última toma encontrada en cada caso. Si una toma tiene varios análisis, todos conservan su propio resultado. El signo «<» indica un valor por debajo del umbral informado. Se desconoce la concentración exacta.

| Caso | Resultados | Última toma en esta revisión, hora de Chile | Lectura y procedencia |
| --- | ---: | --- | --- |
| Aconcagua | 364 | 26 nov 2025, 11:30 · Puente Colmo | Cobre total <0,007 mg/L · DGA, fila 1545083 |
| Blanco | 54 | 25 nov 2025, 11:19 · Localidad de Río Blanco | Cobre total 0,061 mg/L · DGA, fila 1544693 |
| Choapa | 206 | 6 nov 2025, 15:00 · Huentelauquén | Cobre total <0,007 mg/L · DGA, fila 1540642 |
| Cruces | 1.091 | 1 sep 2026, 15:00 · E3, entrada al humedal | pH 6,75 · EULA, planilla 1418729, fila 303 e informe 1418747, p. 213 |
| Damas | 109 | 11 nov 2025, 11:50 · Ruta 5 | Hierro total 0,283 mg/L · DGA, fila 1541100 |
| Estrecho | 5 | 23 jul 2026, 10:45 · NE-3 | pH 5,05 y conductividad 0,816 mS/cm · sensor de Barrick |
| La Ligua | 99 | 5 nov 2024, 11:31 · Quinquimo | Sulfato 438,7 mg/L · DGA, fila 1484868. En la misma toma, cobre total 0,011 mg/L, fila 1484873 |
| Loa | 454 | 20 nov 2025, 11:35 · salida del embalse Conchi | Arsénico total 0,186 mg/L · DGA, fila 1543690 |
| Maipo | 642 | 20 dic 2026, sin hora informada · M1, M3 y M4 | En M1, manganeso 0,509 mg/L en LSA-PUCV y 0,970 mg/L en CEAM-UPLA · resultados preliminares |

Los controles del Blanco y el Aconcagua preceden a los episodios de noviembre y diciembre de 2026. En el Maipo, la estación 05740010-2 registró 0,009 mg/L de cobre total después de la unión con el estero Cholqui el 22 de diciembre de 2025 a las 09:48, fila 1549517. La campaña universitaria de diciembre de 2026 corresponde a otros puntos.

## Cómo se conserva cada resultado

La revisión partió de `origin/main` y de la [edición pública](https://alertasanitaria.cl/series/edicion.json) del commit `71650804ce2d5a2ada3c5757e09260b79fe21450`. Las 42 filas previas coincidieron con los CSV del Choapa, Damas, Cruces y Loa y permanecen intactas. Se incorporaron 2.982 resultados a las fichas de ríos. Doce de ellos ya aparecían en el explorador general del Maipo. Al contar mediciones únicas entre vistas hay que descontar esa coincidencia.

- `fecha` y `hora` indican la toma o lectura del sensor. Una hora desconocida queda vacía. `consulta` indica la revisión y `publicacion` la fecha de difusión comprobada o de ingreso al registro público de la SMA. La fecha de emisión de un certificado figura aparte.
- En las filas nuevas, `original` conserva la parte numérica con sus decimales y `signo` el operador. La notación científica del informe de enero del Cruces se reproduce en `ubicacion`. `valor` permite ordenar y representar el dato. Un umbral se conserva sin sustituirlo por cero.
- `estudio` separa las campañas. `alcance` explica qué representan. El identificador incluye la fecha, hora, lugar, parámetro y muestra disponibles. Se comprueba su unicidad dentro de cada caso. Una corrección del valor conserva el enlace.
- `url`, `documento`, `ubicacion` y, cuando corresponde, `fila` permiten consultar el original. Se excluyen las coordenadas dudosas y se conservan los códigos de estación. Las fuentes con nombre de archivo fijo pueden cambiar. Las huellas al final identifican las copias revisadas.

## Archivo nacional de la DGA

El [visualizador de la DGA](https://dga.mop.gob.cl/visualizadores/) dirige al [portal del MOP](https://mapas2.mop.gob.cl/). En la descarga de reportes históricos se eligió «Todas las regiones» y [Calidad de Agua Histórico](https://mapas2.mop.gob.cl/calidad_agua_historico.zip). La copia nacional tiene unidades por fila. La [DGA recomienda pedir el informe original](https://dga.mop.gob.cl/estadisticas-estaciones-dga/) si se necesita acreditar el resultado.

1. El ZIP contiene `calidad_agua_historico.txt`, de 846.865.144 bytes, con 1.549.568 registros y 19 columnas. Se lee en UTF-8, separado por comas. La fila 1 es la cabecera y los datos empiezan en la 2. La fecha máxima del archivo es 22 de diciembre de 2025. El servidor marca el archivo como modificado el 22 de diciembre de 2026.
2. Se eligieron estaciones cuyo nombre identifica el cauce del caso y con al menos una medición desde 2023. Se revisaron hasta cuatro fechas distintas por estación. En algunas hay años entre campañas, especialmente en La Ligua y Quillagua. Se conservaron las distintas horas de un mismo día. La región histórica de la descarga puede diferir de la actual, en particular para el Cruces.
3. Se contrastaron el código, parámetro, fracción, unidad y signo antes de normalizar el nombre. Se conservaron los códigos 5140, 6000, 6020, 6100, 6240, 6341, 7020, 7040, 8041, 8103, 8145, 8152, 8203, 8281, 8303, 8320, 8383, 8460 y 8465. La descarga no detalla el método analítico.
4. Quedaron pendientes 30 filas de esos parámetros sin signo y dos lecturas que requieren consultar el informe. En el vado Santa Bárbara, la fila 1460292 registra 5362,0 mg/L de oxígeno disuelto el 28 de mayo de 2024. En Cahuincura, la fila 1546633 registra pH 16,9 el 2 de diciembre de 2025, igual a la temperatura. Se omitieron también códigos cuya escala o unidad necesita confirmación, entre ellos 6001 y 5020.
5. La selección reúne 1.765 resultados de 151 combinaciones de lugar, fecha y hora. En 691 el operador es «<». El respaldo nacional tiene un alcance mayor que esta selección.

| Río | Resultados DGA | Códigos de estación con dígito verificador |
| --- | ---: | --- |
| Loa | 447 | 02101002-2, 02104002-9, 02104005-3, 02104013-4, 02110001-3, 02110004-8, 02112001-4, 02112006-5, 02112007-3, 02120001-8 |
| Blanco | 54 | 05402001-5 |
| Aconcagua | 304 | 05410002-7, 05410005-1, 05423003-6, 05426003-2, 05428014-9, 05428015-7 |
| Choapa | 200 | 04703002-1, 04711001-7, 04716004-9, 04735001-8 |
| La Ligua | 99 | 05220002-4, 05221002-K |
| Cruces | 229 | 10130002-1, 10134001-5, 10134003-1, 10134004-K, 10135002-9 |
| Damas | 100 | 10362001-5, 10362002-3 |
| Maipo | 332 | 05701002-9, 05704008-4, 05704012-2, 05710009-5, 05710011-7, 05717005-0, 05740010-2, 05748001-7 |

## Inventario de estaciones de calidad del agua

El [informe nacional de la DGA del 25 de septiembre de 2026](https://dga.mop.gob.cl/uploads/sites/13/2026/09/Informe-Nacional-25.09.2026.xlsx) permite ubicar 40 estaciones de calidad del agua de los cauces revisados. El [inventario](../src/rios/estaciones.json) conserva las 29 estaciones del primer corte y añade 11 del Maipo. El hecho de que una estación figure como activa no indica cuándo se tomó su última muestra.

En la hoja «Nacional» se exigió que la columna C comenzara con «RIO MAIPO », que la H indicara «RIO MAIPO» y que la Q incluyera «CALIDAD DE AGUA». Las filas 1206, 1231, 1235, 1236, 1254, 1256, 1257, 1258, 1312, 1453 y 1520 cumplen esos criterios. Se descartaron pozos, afluentes y estaciones que solo miden otras variables. En Las Melosas la categoría aparece repetida y se cuenta la estación una sola vez.

La planilla identifica las estaciones por un código de ocho dígitos. Las coordenadas de las columnas N y O están en grados, minutos y segundos enteros. Se convirtieron a grados decimales sur y oeste y se cotejaron con las coordenadas UTM WGS84 de las columnas K a M. La diferencia en cada eje fue inferior a 16 metros.

El listado no identifica una estación del río Estrecho. Las estaciones del Huasco de las filas 505 y 517 corresponden a otro cauce. El sensor de Barrick en NE-3 conserva su identificación y procedencia en el estudio de la empresa.

## Otros controles del Mapocho en 2026

El Laboratorio Ambiental de la DGA informó una temperatura de 12,20 °C en Los Almendros el 17 de diciembre a las 11:05. La toma figura en la página 1 del [informe 423/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20423-26.pdf). A las 09:50 del mismo día, después de la unión con el estero Hualtatas, la muestra 16 del [informe 424/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20424-26.pdf#page=3) registró 0,875 mg/L de manganeso sin fracción indicada y 0,675 mg/L de manganeso disuelto. Con esos dos resultados no se puede evaluar el límite de riego para manganeso total. Ambos certificados se emitieron el 22 de diciembre.

El estudio «DGA · Otros controles del Mapocho» del explorador reúne 288 resultados adicionales de 39 parámetros, con 71 valores bajo el umbral indicado. Corresponden a 13 tomas del 28 de enero al 17 de diciembre en Los Almendros, El Monte y después de las uniones con los esteros Colina y Hualtatas y el Zanjón de la Aguada. La portada conserva la serie semanal de la SMA. Esta selección se consulta con `/mediciones?estudio=laboratorio` y queda fuera de las 3.024 filas de las otras fichas.

El [archivo del estudio](../src/explorer/data/laboratorio-mapocho-2026.json) guarda la URL y huella SHA-256 de cada uno de los doce certificados. En cada muestra, el primer elemento de `pages` corresponde a la página 1. El diccionario `parameters` vincula la clave de cada resultado con la columna, unidad, fracción, método y límite de detección disponibles. En 405/26 y 411-A/26 falta el código BNA. Se conservó el nombre impreso.

Dos lecturas independientes contrastaron los certificados con el [catálogo de la DGA](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json). Se excluyeron las columnas marcadas con asterisco y la alcalinidad sin unidad. También se cotejaron las 27 lecturas de Los Almendros de 405/26, 411-A/26 y 423/26 con la edición pública y los archivos previos. Permanecen en sus estudios de origen. Se dejó pendiente el hierro disuelto de la muestra 16 del 424/26. La página 3 informa 0,007 mg/L sin signo «<», por debajo del límite de detección indicado de 0,030 mg/L.

## Maipo en 2026

### Laboratorio Ambiental de la DGA

Se contrastó el [catálogo de la DGA](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json), generado el 23 de diciembre de 2026, con once informes. Se incorporaron 298 resultados de 18 muestras en siete estaciones del Maipo, desde el 28 de enero hasta el 20 de agosto. Son anteriores a los derrames de diciembre. La última toma corresponde a Cabimbao, a las 10:55 del 20 de agosto. El [informe 260/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20260-26.pdf) se emitió el 16 de septiembre.

Para cada resultado se cotejaron código BNA, día y hora en la primera página y número de muestra, columna, signo, precisión y unidad en la página correspondiente. En estos informes `fila` identifica el número de muestra. Dos lecturas independientes coincidieron en 286 valores con unidad en el catálogo y 12 con unidad en el encabezado del PDF.

- En 025/26 y 055/26, sulfato, nitrato como nitrógeno y fosfato como fósforo figuran sin unidad en el catálogo. La página 2 de cada certificado especifica mg/L en los límites de detección de esas columnas. La alcalinidad quedó fuera por carecer de unidad comprobable.
- En 179/26 las dos columnas de arsénico son métodos alternativos. Para la muestra 4 corresponde SM 3120B, para 10 y 11 corresponde LADGA-ITM-17. Se excluyeron los asteriscos. Para la muestra 12-SP de 219/26 se descartaron cloruro, sulfato, nitrato y fosfato según el propio informe. En 255/26 se omitió el encabezado de sodio sin resultados.
- El catálogo agrupa ciertos metales como totales. Si la columna del certificado solo indica el elemento, se conserva la fracción vacía y se registra la clasificación del catálogo en la ubicación. Las columnas explícitamente disueltas conservan esa fracción. La DGA distingue la medición de terreno del análisis en laboratorio.

### Campaña universitaria del 20 de diciembre

Se cotejaron la [ubicación de los puntos](https://pbs.twimg.com/media/HaWQ0YDWEAAeKr9.jpg?name=orig), la [figura 2, página 3](https://pbs.twimg.com/media/HaWQ1XTWMAEy6Ta.jpg?name=orig), la [conclusión preliminar](https://pbs.twimg.com/media/HaWQ2OeWgAAqZne.jpg?name=orig), la [fecha de muestreo](https://www.meganoticias.cl/nacional/539459-informe-pucv-agua-riego-rio-maipo-manganeso-cobre-aluminio-hierro-valparaiso-25-12-2026.html), el [registro existente](../src/explorer/data/maipo-2026-12-20.json) y los seis bloques públicos del estudio en el explorador. La difusión fue el 24 de diciembre.

Las mediciones de cobre y manganeso de M1, M3 y M4 permanecen separadas por laboratorio. M2 es el pozo de Cuncumén. Se conserva en captaciones. La figura usa 0,20 mg/L como referencia de riego de la NCh 1333 para ambos metales. En M3 los laboratorios informaron 0,764 y 0,098 mg/L de cobre. Se conserva la discrepancia. La revisión del 26 de diciembre incorporó el [informe preliminar de cinco páginas](https://www.biobiochile.cl/static/documentos/2026/12/rio-maipo.pdf). La página 1 identifica ambos metales como totales. Las páginas 2 y 3 describen los métodos. Siguen pendientes la hora y los certificados. El [registro del cotejo](fuentes.md#cuenca-baja-del-maipo--pucv-y-upla) distingue la campaña y los datos que faltan.

| Punto del río | Cobre total PUCV | Cobre total UPLA | Manganeso total PUCV | Manganeso total UPLA |
| --- | ---: | ---: | ---: | ---: |
| PO1/M1 | 0,205 | 0,541 | 0,509 | 0,970 |
| PO3/M3 | 0,764 | 0,098 | 0,741 | 1,080 |
| PO4/M4 | 0,378 | 0,282 | 0,662 | 0,628 |

Todos los valores están en mg/L. El [detalle de M3](https://alertasanitaria.cl/datos-importantes?hallazgo=cobre-maipo) compara los dos resultados de cobre. Los doce resultados del río corresponden a tres puntos, dos laboratorios y dos metales. Se mantienen las doce filas que ya existían. Los cuatro valores del pozo no entran en el recuento.

## Río Cruces

### Seguimiento de Planta Valdivia en 2026

El Centro EULA de la Universidad de Concepción, ETFA 021-03, tomó las muestras para el seguimiento de la planta de Celulosa Arauco y Constitución. El Laboratorio Biodiversa Concepción, ETFA 001-04, analizó los coliformes fecales entre enero y julio. EULA los analizó en agosto y septiembre. El registro ante la SMA identifica al titular y conserva los documentos del seguimiento.

Los enlaces del Sistema de Seguimiento Ambiental de la SMA abren una página que inicia la descarga. Para respaldar los anexos se consultaron los metadatos públicos por identificador y se verificó el contenido binario de cada PDF y planilla. La página HTML por sí sola no constituye una copia del documento.

| Ingreso al registro | Ficha y fuentes | Tomas de 2026 | Resultados |
| --- | --- | --- | ---: |
| 30 abr | [1092351](https://snifa.sma.gob.cl/SeguimientoAmbiental/Ficha/1092351) · [planilla](https://ssa.sma.gob.cl/Documento/Descargar/1368172) · [informe](https://ssa.sma.gob.cl/Documento/Descargar/1368181) | 6 ene, 3 feb, 3 mar | 261 |
| 31 jul | [1097966](https://snifa.sma.gob.cl/SeguimientoAmbiental/Ficha/1097966) · [planilla](https://ssa.sma.gob.cl/Documento/Descargar/1391400) · [informe](https://ssa.sma.gob.cl/Documento/Descargar/1391408) | 7 abr, 5 may, 2 jun | 271 |
| 30 oct | [1104028](https://snifa.sma.gob.cl/SeguimientoAmbiental/Ficha/1104028) · [planilla](https://ssa.sma.gob.cl/Documento/Descargar/1418729) · [informe](https://ssa.sma.gob.cl/Documento/Descargar/1418747) | 7 jul, 4 ago, 1 sep | 270 |

Se cotejaron 981 filas puntuales de la hoja `DatosMonitoreo` con los certificados del anexo 4 y con las actas de terreno. Dos extracciones independientes coincidieron en 802 valores de 48 parámetros y 27 tomas, con 301 umbrales «<». La hora proviene del acta de cada punto. Las actas corresponden a las páginas 165, 205 y 245 del primer informe, 167, 207 y 251 del segundo y 173, 193 y 213 del tercero. Las versiones de los informes 0340/2026 B y 0636/2026 A se conservan en la identificación.

E0 queda aguas arriba de la descarga industrial, E2 en la zona de mezcla y E3 a la entrada del humedal. Se excluyó el canal. La hoja de puntos indica huso 19, los informes usan 18S y hay diferencias entre coordenadas. Por ejemplo, en el tercer trimestre E2 tiene un este de 680369 en la planilla, 680389 en la página 2 y 680373 en las actas. Se utiliza la identificación por estación.

Se dejaron fuera 179 filas por los siguientes motivos.

- En 14 filas difieren el valor o el signo. Son las filas 178, 185 y 255 del primer trimestre, 169, 178, 196, 223 y 318 del segundo, y 6, 7, 61, 62, 116 y 117 del tercero. El 7 de julio, por ejemplo, la planilla consigna 88,5, 86,6 y 88,6 mg O₂/L para E0, E2 y E3. El acta de la página 173 registra esas cifras como porcentajes de saturación e informa 11,3, 11,3 y 11,2 mg/L de oxígeno disuelto. Los porcentajes de la planilla también difieren.
- Nueve resultados del primer trimestre tienen término de análisis anterior al inicio. Son el selenio de enero, páginas 131 y 133, y el pentaclorofenol y los AOX de marzo, páginas 211 y 212.
- En 81 filas la planilla agrupa compuestos que los certificados individualizan. En 27 hay dudas de identificación o acreditación de la productividad primaria y en 27 difiere la anotación del fondo para transparencia. Nueve corresponden a nitrógeno orgánico calculado, nueve a amonio con distinta base de expresión y tres a turbiedad que falta en el acta de terreno.

### Estudio del humedal de la Universidad Austral de Chile

Se conservaron 40 promedios de hierro y cobre disueltos en µg/L. Las campañas de abril y julio de 2024 y 2025 abarcan Ciruelos, Rucaco, Fuerte San Luis, Santa Clara y Punucapa. El [informe de agosto de 2026](https://monitoreocientificohumedales.cl/documentos/informes/Informe%20Programa%20de%20Monitoreo%20HRC%20a%C3%B1o%202025.pdf) corresponde al convenio de la UACh con Celulosa Arauco y Constitución. La página 208, tablas 11 y 12, indica las fechas por estación. En el anexo 2, la tabla 10 de la página 285 da el hierro y la tabla 12 de la página 291 da el cobre. El método de la página 109 incluye filtración a 0,45 µm y análisis por ICP-MS. Las series de 2015 se mantienen aparte.

## Los ríos Blanco y Aconcagua

El [Decreto 41, artículo 4](https://planesynormas.mma.gob.cl/archivos/2023/proyectos/DS_41_NSCA_rio_Aconcagua.pdf#page=5) identifica ambos cauces dentro de la misma cuenca. El Aconcagua comienza en la unión del Blanco y el Juncal. Se separaron las fichas según el río de cada estación. Los 418 resultados conservan sus identificadores de muestra. El [inventario de estaciones](../src/rios/estaciones.json) incluye dos del Blanco y siete del Aconcagua. Las fechas y criterios de selección de las mediciones permiten exhibir resultados de una y seis estaciones de la DGA, respectivamente.

### Puntos testigo del SAG en el Aconcagua

Se revisaron por separado 60 lecturas de arsénico y cobre en mg/L de diez campañas de 2011 a 2015. El [informe del SAG y LAB-Aguasin](https://planesynormas.mma.gob.cl/archivos/2016/proyectos/Informe_SAG_Monitoreo_Hidrico_Rio_Aconcagua.pdf) distingue en la página 8 el punto testigo del río, el efluente y el otro punto de control. Solo se tomó la columna del punto 1. En San Felipe corresponde a las tablas 41 y 45, páginas 68 y 75. En Quillota, a las tablas 77 y 81, páginas 122 y 129. En Concón, a las tablas 113 y 117, páginas 176 y 183.

El informe identifica a Hidrolab para 2011 a 2014 y a LAB-Aguasin para 2015. La tabla 2 cita la edición de 2012 de los métodos 3114 B y 3111 B. La referencia se atribuye al informe general. Falta confirmar la edición de cada campaña y la fracción del metal. Se cotejaron visualmente las seis tablas y las tres de resultados y fechas de la UACh, incluidos los cuatro umbrales del SAG.

## Río Estrecho

La [estación NE-3](https://www.sea.gob.cl/sites/default/files/migration_files/1_carta_pl_0147_del_02_de_agosto_del_2013.pdf#page=8) está en el Estrecho después de la unión con la quebrada Barriales. Barrick describe su sensor y su frecuencia de 15 minutos en un [comunicado](https://www.barrick.com/Spanish/noticias/news-details/2017/Con-comunidades-y-autoridades-Pascua-Lama-implementa-plataforma-de-informacin-en-lnea-sobre-monitoreo-de-calidad-de-agua/default.aspx) y en una [carta publicada por Radio Universidad de Chile](https://radio.uchile.cl/2017/02/15/aclaracion-de-barrick-chile/). El [gráfico de Barrick Chile](https://www.barrickchile.com/pascua-lama/monitoreo-de-agua/graficos-monitoreo-de-agua-online) y su [código de visualización](https://www.barrickchile.com/barrickchile/js-local/Monitoreos.class.js?v=1.2) permiten identificar las unidades. Son lecturas de la empresa. La autorización de una descarga o la seguridad para un uso específico requieren otras pruebas.

Los archivos de [pH](https://www.barrickchile.com/app_monitoreoaguas/assets/data/archivo_json_ph.json) y [conductividad](https://www.barrickchile.com/app_monitoreoaguas/assets/data/archivo_json_conductividad.json) repetían filas idénticas. Se agruparon por parámetro, milisegundos desde el origen Unix y valor. Cada posición empieza en 1. Al convertir a `America/Santiago`, los únicos instantes resultaron ser del 23 de julio de 2026. El pH aparece a las 10:30 y 10:45 en 610 filas. La conductividad aparece a las 10:15, 10:30 y 10:45 en 800 filas. Se conserva el primer índice de cada grupo. El caudal se dejó fuera de los indicadores de calidad. La [ficha 1098002 de SNIFA](https://snifa.sma.gob.cl/SeguimientoAmbiental/Ficha/1098002) requiere cotejo con los anexos antes de incorporar otros controles.

## Verificación y respaldo

Las copias de trabajo están fuera del repositorio. El índice local `.cache/mediciones-rios/indice.json` relaciona cada URL con su archivo. El verificador [check-river-sources.py](../scripts/check-river-sources.py) recorre la descarga nacional original, valida cada fila seleccionada y reconstruye las lecturas únicas de NE-3. Los informes de laboratorio se contrastaron por separado con sus tablas. Si cambia una huella hay que conservar la versión anterior y volver a comparar las filas por estación, fecha, hora, muestra, parámetro y fracción.

```sh
.venv/bin/python scripts/check-river-sources.py .cache/mediciones-rios
node --test tests/rios-data.test.mjs tests/estaciones-rios.test.mjs tests/laboratorio-mapocho.test.mjs
```

### Huellas SHA-256 del corte

| Archivo o documento | SHA-256 |
| --- | --- |
| Informe-Nacional-25.09.2026.xlsx | `3d781c8476c7042ebb8de2d3e2cc6816e03f1275265eecb72ca82008e5df36e7` |
| src/rios/estaciones.json | `7f79da639772994f0f9f1f1565900e55a6e27f86a54a239f3bc0cd7d50e70001` |
| calidad_agua_historico.zip | `00aec5760f871c0dbf9120cfe5e64d08a219bff4d39067f9b9640947cec3c5d8` |
| calidad_agua_historico.txt | `a58aa084e7ec369a4728bbff29c96ebd7cef929f364ecfcfb38bdd91cd55bea4` |
| informes.json | `951c13f25f64986ae33f296f0c03a5643bcc526616384b6d9b98e5b1c5a7d1c5` |
| dga-019-26.pdf | `7170d3eb5a0397ab3bba2adc97e6559a38ed7843e9931e26eee71d16005853dd` |
| dga-025-26.pdf | `6ddc4d92181542bb64748d049982041c395b20fbf2cb99fa8cd3cc8f4161d6e2` |
| dga-037-26.pdf | `ab5cbc257b260b3036f300d5f644200094065d322eca8bf04f1c969abba2e8c8` |
| dga-055-26.pdf | `e05cd25fbb3c157bc6fcb02397a3ce834f047b8f3dfc7a1fcc845a932b444bd2` |
| dga-179-26.pdf | `82c665f76a0d1c877e6fa2925499cec68f1857c8c6465f4bd7fb4cbc438988a8` |
| dga-196-26.pdf | `c646cccee63f4048b44befd5fbe7342dba6a58aa8a9294b5aa7fd379a18da9c5` |
| dga-219-26.pdf | `b59ed58697250f9835900d73bce22d19fac7bf91cb8f6f3b91ea47bf7c21b85b` |
| dga-222-26.pdf | `9b8e488b27bacf4ab45f9ff91c9ef8c96a81b05ad12f8f192fec7ebf8ea79b1b` |
| dga-255-26.pdf | `ca744db556ae6f0db1300046a94fa9de4623f470cf3e13992a48f73bdd5e8011` |
| dga-256-26.pdf | `c2e580475835523cee561cda29fbd32e6765777edf93a20e3e3347f7d10af493` |
| dga-260-26.pdf | `9206466ba5e1fd86723eff21820a4d54b8891ad0c4dc77f749ed50e61568ff8f` |
| ssa-1368172.xlsx | `df72d7d5fc1a7e56baac7de60c886ee42eb6736dbd982ad3bd3e98bb734401cc` |
| ssa-1368181.pdf | `5955ed2a31aa52766933d8247c8ec6f10188d6291ffed85489c5dd93f2866376` |
| ssa-1391400.xlsx | `77e10dde5f1743f03f8567384a11dcbd139fe151ba4380e6e063e7f9a4bbe747` |
| ssa-1391408.pdf | `d1c278d10d58aed2113f589628fc2b1fc14f7023abc655ed1424b53774c1bc39` |
| ssa-1418729.xlsx | `92e89ad854b5088042f78a8f22341df928f3c6e12291374681a83972b7bbd34f` |
| ssa-1418747.pdf | `4dc996edc088d00fbe7691ec3f02315edbe5cb9e7e39cfc9594871bf9a436866` |
| sag-aconcagua.pdf | `45ad67af3dbec51b51c8c16be965fc055768dc7865a502df7994c344221df364` |
| cruces2025.pdf | `8ce13c90e8f284d813c107ba2a007256d17d07f3da0867879494e6fa9fc9f5d7` |
| ph.json | `a2931535c1009a57138acb3b273734b24f3a1c9c818fb2ef3c60d904d5ed4e5f` |
| conductividad.json | `6dd61e0a1f76e13f9bbe23137df25a817e8a2cdf575fa235ea00e4f048de0c77` |
| aclaracion-radio-uchile.html | `eb6c15b351edaf2efd536245a87a6e9c7596b19380f9763a8292861e3205316d` |
| map.jpg | `b0e1e155ead71ac784a0be23e8b5e8f69e65385e9a3f727972b2111da224b56a` |
| figure.jpg | `41745dc2d0777fac02a67e2dfcae1ab7ab9d707229fea6cf886037ba5e5e10a6` |
| conclusion.jpg | `20019b971128cd45ba0fead23fad6572cb6af1f8ff65d28bef7054479020992f` |

## Red potable y canales del Mapocho

Se consultaron los originales entre el 25 y el 27 de diciembre de 2026. La hora de las tomas se interpreta en hora civil de Chile continental. Los documentos consignan fechas de publicación separadas de esas tomas. Ninguna de estas cifras cambia la fecha de Los Almendros.

### Aguas Cordillera

#### Edición del 27 de diciembre

La [SISS](https://www.siss.gob.cl/589/w3-article-24075.html) publicó el 27 los resultados preliminares de la red de Las Condes, Lo Barnechea y Vitacura. La [planilla de Aguas Cordillera](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798379858) se consultó el 27 a las 15:17, hora de Chile. En Lo Barnechea, la última toma de metales fue el 26 a las 09:48. La toma de las 11:06 solo registra cloro. La SISS informó que las plantas que tratan agua del Mapocho seguían cerradas.

La planilla contiene 2.821 resultados de 626 muestras. El sitio muestra 800 resultados de tres metales totales en 295 muestras. Se cotejaron por separado la hoja Hoja1, su XML y los [gráficos de la SISS](https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798379871). No se repite una combinación de muestra y metal. La planilla no identifica el método.

| Página y metal total | Resultados | Con «<» | Mayor valor cuantificado (mg/L) | Fila del máximo | Referencia potable (mg/L) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 · Manganeso | 295 | 293 | 0,078 | 2736 | 0,10 |
| 2 · Arsénico | 277 | 7 | 0,0083 | 97 | 0,01 |
| 3 · Cobre | 228 | 2 | 0,147 | 2749 | 2 |

**25 resultados adicionales de 11 muestras.** La tabla indica los números de fila de la edición del 27 en el orden Mn, As y Cu. Un guion indica que ese metal no forma parte de las altas de esa hora. El signo «<» se mantiene tal como aparece en el original.

| Diciembre | Hora de Chile | Comuna | Mn (mg/L) | As (mg/L) | Cu (mg/L) | Filas |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 26 | 09:48 | Lo Barnechea | <0,016 | 0,00028 | 0,0088 | 4, 7, 9 |
| 26 | 09:40 | Lo Barnechea | <0,016 | 0,0058 | 0,0252 | 13, 11, 14 |
| 26 | 09:28 | Las Condes | <0,016 | 0,00575 | 0,02305 | 22, 17, 21 |
| 26 | 09:20 | Las Condes | <0,016 | 0,00485 | 0,0091 | 27, 25, 29 |
| 26 | 08:34 | Las Condes | <0,016 | 0,00565 | 0,01035 | 32, 33, 35 |
| 26 | 07:51 | Las Condes | <0,016 | 0,00565 | 0,008 | 41, 40, 42 |
| 26 | 07:35 | Vitacura | <0,016 | 0,00565 | 0,00393 | 51, 53, 50 |
| 25 | 12:20 | Lo Barnechea | <0,016 | — | — | 58 |
| 25 | 08:20 | Vitacura | <0,016 | — | — | 126 |
| 24 | 13:19 | Las Condes | <0,016 | — | — | 136 |
| 24 | 06:53 | Las Condes | <0,016 | — | — | 205 |

El [mapa de filas](../src/explorer/data/red-filas-2026-12-26.json) conserva los 775 resultados de la versión anterior. Hay 771 correspondencias únicas por comuna, minuto, metal, operador y valor. En Las Condes, dos muestras del 27 de noviembre a las 12:20 y dos del 8 de diciembre a las 10:30 coinciden en esos campos. Todos esos resultados son de manganeso <0,016 mg/L. El 27 se usó el orden de fila para distinguir estas lecturas. El 28 se recuperó la copia del 26 y se verificaron los 775 identificadores de muestra y parámetro contra la planilla del 27. Se confirmó el par de noviembre y se corrigió el de diciembre. La fila 971 remite a la 1416 y la 1778 a la 1412. Quedan fuera de la web los identificadores y domicilios.

Huellas SHA-256 de la edición del 27

- Planilla · `236ea15456e88945108dceb220fb95e5ba32495166fa2012563ee414e8ac7ab7`
- Gráficos · `18aab749cbb1be1b815b40a26cb07a7367f45dc6d611f20774e39de10c772a82`
- [Detalle sin domicilios](../public/data/potable.json) reconstruido por dos vías · `31a46c3127c3f20688adb22efed87beb6b8a7590ea1a0fd413579f5a1e46e00c`

Para reproducir el cotejo, usar copias de los originales con las huellas indicadas en cada edición. Las tres variables de los libros anteriores solo se necesitan para comprobar identificadores entre ediciones consecutivas.

```sh
mkdir -p .cache/siss
git show 0c8b19f23dfa91b74d51f4fa61cff67555e22827:public/data/potable.json > .cache/siss/detalle-26.json
export SISS_XLSX="$PWD/.cache/siss/libro-27.xlsx"
export SISS_PREVIOUS_XLSX="$PWD/.cache/siss/libro-26.xlsx"
export SISS_25_XLSX="$PWD/.cache/siss/libro-25.xlsx"
export SISS_24_XLSX="$PWD/.cache/siss/libro-24.xlsx"
.venv/bin/python scripts/potable.py "$SISS_XLSX" .cache/siss/detalle-26.json
.venv/bin/python -m unittest discover -s tests -p test_potable_source.py -v
```

#### Edición del 26 de diciembre

La [SISS](https://www.siss.gob.cl/589/w3-article-24075.html) publicó el 26 de diciembre de 2026 una nueva [planilla](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798297465) para Las Condes, Lo Barnechea y Vitacura. La última toma de los tres metales fue en Lo Barnechea el 25 a las 11:17, hora de Chile continental. La hoja Hoja1 registra arsénico total en la fila 277, manganeso total en la 282 y cobre total en la 283. La planilla no indica el método. La SISS informó que las plantas que tratan agua del Mapocho seguían cerradas.

| Páginas de los [gráficos de la SISS](https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798298153) | Resultados | Con «<» | Máximo cuantificado (mg/L) | Referencia para agua potable (mg/L) |
| --- | ---: | ---: | ---: | ---: |
| 1 · Manganeso total | 284 | 282 | 0,078 | 0,10 |
| 2 · Arsénico total | 270 | 7 | 0,0083 | 0,01 |
| 3 · Cobre total | 221 | 2 | 0,147 | 2 |

La nueva planilla se consultó el 26 a las 12:24, hora de Chile. Contiene 2.743 resultados de 612 muestras. Los 2.638 resultados anteriores se conservan. De los 105 adicionales, 21 corresponden a los tres metales del día 25. Los siete resultados de manganeso se informaron como «<0,016 mg/L». El nuevo máximo de arsénico se registró en Las Condes el 25 a las 10:28 (fila 4). Los 611 resultados de cloro de la página 4 se cuentan por separado.

Se cotejó el detalle de la edición anterior en `main`, Cloudflare y Netlify. La lectura independiente del XML confirmó los 775 resultados anónimos y la [correspondencia de las 754 filas anteriores](../src/explorer/data/red-filas-2026-12-25.json) con los identificadores originales. Los enlaces de las ediciones del 22, 24 y 25 se traducen en orden. Los identificadores y domicilios quedan fuera del sitio.

Las direcciones de los adjuntos de la SISS pueden entregar archivos más recientes. Para repetir la comparación se necesitan los originales con estas huellas SHA-256 y las de la sección siguiente.

- Planilla del 26 · `f098209b3401f5b25c5e6dc0ece86024a39554304d6a267b16d512470235f183`
- Gráficos del 26 · `b86c33440e0386fd143c0314047b80f6bf621f50b72c6481b312cb6873ef9339`

#### Edición del 25 de diciembre

La [SISS](https://www.siss.gob.cl/589/w3-article-24075.html) informó el 25 que las plantas que tratan agua del Mapocho seguían cerradas. La [planilla de Aguas Cordillera](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798220376) registra controles de agua potable en Las Condes, Lo Barnechea y Vitacura del 1 de noviembre al 24 de diciembre. En Hoja1 se cuentan 2.638 resultados de 591 muestras. El último muestreo de los tres metales fue el 24 de diciembre a las 08:58 en Lo Barnechea. Las filas 234, 236 y 238 registran arsénico, cobre y manganeso totales. No se informa el método en la planilla.

| Páginas de los [gráficos de la SISS](https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798220400) | Resultados | Con «<» | Máximo cuantificado (mg/L) | Referencia para agua potable (mg/L) |
| --- | ---: | ---: | ---: | ---: |
| 1 · Manganeso total | 277 | 275 | 0,078 | 0,10 |
| 2 · Arsénico total | 263 | 7 | 0,00752 | 0,01 |
| 3 · Cobre total | 214 | 2 | 0,147 | 2 |

La consulta del 26 de diciembre confirmó las 2.563 filas de la edición anterior y 75 adicionales. De las 26 nuevas de estos tres metales, 21 son del 24 y cinco corresponden a manganeso de fechas anteriores. El 22 pasó de siete a nueve resultados y el 23 de siete a diez. Las siete tomas de manganeso del 24 se informaron como «<0,016 mg/L». Se conservan las cotas. La página 4 registra por separado 590 controles de cloro.

Se compararon el sitio y `main` antes de regenerar el [detalle anónimo](../public/data/potable.json) y su [resumen](../public/data/resumen-potable.json). La [lectura independiente del XML](../tests/test_potable_source.py) cotejó cada resultado y los identificadores privados de las 728 filas anteriores. La [correspondencia de filas](../src/explorer/data/red-filas-2026-12-24.json) usa solo números de fila. Las URL nuevas incluyen la fecha de la planilla. No se publican los libros locales, los domicilios ni los identificadores de muestra.

Huellas SHA-256 de los originales consultados el 26 de diciembre de 2026

- Planilla del 25 · `38cf5a8c5ba8edae0291ee201aee2cbe309f09131ae8ca89dd19f7e036aa780f`
- Gráficos del 25 · `8076ca6a952447eb4c75f2b9ded04c0caf1e828bc4f42bc700baa395047be6bd`
- Planilla del 24 · `46df8dd2a529c5c2c889c9e0dfee1a2bcef64da01be63159e36c8b9a8f628d73`

El generador de esta edición y los pasos para reproducirla se conservan en el commit `5860cde`. El cotejo vigente también comprueba el paso del 24 al 25 cuando se proporciona el libro del 24.

#### Edición del 24 de diciembre

El [comunicado de la SISS del 24](https://www.siss.gob.cl/589/w3-article-24075.html) actualizó el mismo enlace. La [planilla](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798129552) incluye 2.563 resultados de 584 muestras en Las Condes, Lo Barnechea y Vitacura. Los [gráficos de las páginas 1 a 3](https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798129397) respaldan la unidad, las referencias de agua potable y los recuentos de 265 resultados de manganeso, 256 de arsénico y 207 de cobre. Son fracciones totales. De esos 728 resultados, 272 llevan «<». La última toma de esos metales fue el 23 de diciembre a las 07:44 en Lo Barnechea. Los controles posteriores del libro son de cloro.

Dos extracciones independientes reprodujeron el detalle y el resumen del 24. Se conservaron los 669 resultados del 22 y se incorporaron 59, entre ellos 17 de fechas previas al 22. En la consulta del 25, las dos versiones del enlace de la SISS entregaban el libro del 24. El histórico se contrastó con los JSON del 22 archivados en el sitio y en la rama principal. No se recuperó la planilla original del 22.

El procedimiento de esa edición se conserva en el commit `0f85734` y en la [correspondencia de filas del 22 al 24](../src/explorer/data/red-filas-2026-12-22.json). Se cotejan comuna, minuto, metal, signo, valor y número de repeticiones. En dos pares de manganeso idénticos se conserva el orden relativo sin atribuir una dirección o identidad. La web omite domicilios e identificadores.

### Riego

El [cotejo del 28 de diciembre](cotejo-2026-12-28.md) completa la C39 sobre las mismas muestras y agrega C40 y C41. Las 167 lecturas de ANAM llegan al 26 por la tarde. La fuente de manganeso de C39 se conserva en `parameters[].source`. Las otras dos cifras de esa toma vienen de la revisión del 27.

El [cotejo del 27 de diciembre](cotejo-2026-12-27.md) incorpora tres resultados históricos de BC7 del 20 y cuatro de la bocatoma del 25. Son 159 lecturas de riego de ANAM, incluidas las 152 del corte anterior. En ese corte la última ronda era parcial. El registro distingue la fecha de cada toma de la fecha de la minuta.

#### Corte hasta la mañana del 23 de diciembre

La [minuta 13 de ACHIPIA](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B013_-seguimiento-del-riesgo-en-inocuidad-evento-Los-Bronces.pdf#page=9) contiene la mañana del 22 en las páginas 9 y 10. La [minuta 14](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B014_-seguimiento-de-los-riesgos-agronomicos-y-de-inocuidad-evento-Los-Bronces.pdf#page=8) incluye la tarde del 22 y la mañana del 23 en la página 8. Ambas minutas llevan fecha del 23. El [índice de ACHIPIA](https://www.achipia.gob.cl/evaluacion-de-riesgos-durante-la-crisis-de-los-bronces/) incluye además una minuta de comunicación que no aporta tomas nuevas.

Dos lecturas independientes cotejaron 73 celdas principales y 15 cifras del texto y la tabla de fracciones. Se incorporaron 68 de las primeras y 12 de las adicionales. Sumadas a las 72 de la minuta 12 son 152. La página de la toma figura en `samples[].page`. Cuando la concentración se informa en otra página, `parameters[].page` identifica la página de esa cifra. Se preservan el signo, los ceros decimales y las fracciones. La hora de los complementos proviene de la única toma coincidente por canal y ronda. La minuta 14, página 10, da además la secuencia horaria del cobre disuelto. Para la mañana del 22, la minuta 13, página 12, confirma las fracciones de cobre y manganeso. No se usan límites de metales totales para las fracciones disueltas.

| Ronda | Resultados incorporados | Lecturas en revisión o solo de contexto |
| --- | ---: | --- |
| [22 por la mañana](../public/data/riego-2026-12-22-c24.json) | 24 | Las cuatro conductividades observadas en la minuta 13 p. 13 y el hierro sin fracción explícita de Las Mercedes de la p. 10. |
| [22 por la tarde](../public/data/riego-2026-12-22-c25.json) | 29 | La conductividad de Mallarauco que la minuta 14 p. 9 excluye del cálculo. |
| [23 por la mañana](../public/data/riego-2026-12-23-c26.json) | 27 | ACHIPIA cuestiona la filtración del hierro y aluminio disueltos de Las Mercedes en la minuta 14 p. 10. Esperanza Bajo estaba seco a las 05:43. |

Una celda `null` no se grafica ni se agrega como cero. La página 19 de la minuta 14 rectifica dos puntos. El sulfato superó la referencia de riego el 22 por la mañana en Esperanza Bajo y Mallarauco. En la tarde del 21 los cuatro canales ya tenían aluminio y hierro bajo la referencia. Los cuatro preliminares de [Gob.cl](https://www.gob.cl/reportemapocho/) en Esperanza Bajo corresponden a la toma del 22 a las 17:40 que detalló ACHIPIA. Se mantienen en su publicación de origen, sin sumar otra toma. Las otras tres muestras preliminares son de la tarde del 23.
