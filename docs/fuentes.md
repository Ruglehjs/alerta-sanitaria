# Registro de fuentes y decisiones editoriales

Revisión de fuentes universitarias del 26 de diciembre de 2026, hora de Santiago. La serie diaria procede de los documentos públicos del titular. Las mediciones de la DGA, las universidades, el municipio y la red de agua potable se presentan por separado. La autoridad fiscalizadora aloja el expediente. El tablero es independiente.

## Ríos de Chile

El [registro de cotejo](rios.md) identifica fuentes, documentos, páginas, tablas y filas de los siete casos históricos. Incluye las estaciones de la DGA y la atribución del mapa regional de Natural Earth.

## Los Bronces · Archivos filtrados

El [cotejo de Los Bronces](los-bronces.md) identifica los cuatro archivos del ZIP usados en las tres fichas, el cruce de los puntos del plan con el histórico del CEA y el cálculo del rebalse en Colina.

En Los Almendros, el [anexo del 10 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2072100009375) y el [informe 411-A/26](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20411-A-26.pdf#page=3) documentan dos muestras de manganeso disuelto tomadas con 52 minutos de diferencia. El [anexo del 17 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2071200009393) registra dos horas para una misma muestra. El [informe 423/26 de la DGA](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20423-26.pdf#page=3) documenta una toma independiente. Al revisar los originales el 25 de diciembre se limitó la diferencia numérica al manganeso disuelto. Se corrigió la clasificación de seis columnas del informe 423/26 que se mostraban como totales sin que ese informe lo explicitara. Se conservaron todos los valores. El [detalle de la rectificación](los-bronces.md#los-almendros-10-y-17-de-diciembre-de-2026) identifica los informes, las páginas y las celdas.

## Cuenca baja del Maipo · PUCV y UPLA

El 24 de diciembre a las 22:28 de Chile, el [gobernador de Valparaíso](https://x.com/rmunda/status/2136272875367604578) difundió tres imágenes del informe preliminar del Centro de Acción Climática PUCV. La publicación figura el día 25 en UTC. La [cobertura de la toma](https://g5noticias.cl/2026/12/20/gobernador-mundaca-y-expertos-de-la-pucv-toman-muestras-del-rio-maipo-en-la-provincia-de-san-antonio/) y [Meganoticias, párrafo sobre la fecha de las muestras](https://www.meganoticias.cl/nacional/539459-informe-pucv-agua-riego-rio-maipo-manganeso-cobre-aluminio-hierro-valparaiso-25-12-2026.html) sitúan la campaña el 20 de diciembre. En la revisión del 25 solo estaban disponibles esas tres imágenes. Faltaban la hora, la fracción, los certificados de laboratorio y los métodos.

- La [figura 1](https://pbs.twimg.com/media/HaWQ0YDWEAAeKr9.jpg?name=orig) distingue M1, M3 y M4 en el cauce y M2 en un pozo. El texto del pie escribe «Concumén». Se usa Cuncumén según la conclusión técnica. La muestra del pozo corresponde a agua subterránea antes del tratamiento.
- La [figura 2, página 3](https://pbs.twimg.com/media/HaWQ1XTWMAEy6Ta.jpg?name=orig) identifica las parejas de puntos, los laboratorios y los 16 resultados de manganeso y cobre en mg/L. El [extracto de la campaña](../src/explorer/data/maipo-2026-12-20.json) conserva los rótulos con tres decimales y el signo de menor que. Para el cobre de M2, la PUCV informa menos de 0,050 mg/L. El extremo de la barra es la cota. En M3, la PUCV informa 0,764 mg/L y la UPLA, 0,098 mg/L. Se conservan ambos resultados sin promediarlos.
- La figura usa 0,20 mg/L para riego en ambos metales. Esta referencia no evalúa el agua que llega a los hogares. El dato de M2 tampoco usa el umbral de San Enrique. La [conclusión técnica, apartado 4](https://pbs.twimg.com/media/HaWQ2OeWgAAqZne.jpg?name=orig) pide confirmar los resultados. El 25 de diciembre se cotejó la transcripción manual con una segunda lectura óptica de la figura 2, obtenida por separado. Coincidieron los 16 rótulos por punto, metal y laboratorio con el registro y los CSV. La verificación abarca la transcripción. Los resultados siguen siendo preliminares.

El 26 se revisaron las cinco páginas del [informe preliminar del 24 de diciembre](https://www.biobiochile.cl/static/documentos/2026/12/rio-maipo.pdf) contra las tres imágenes, la versión de `main` y la [edición pública](https://alertasanitaria.cl/rios/maipo/mediciones) del commit `996260b`. Una segunda lectura independiente confirmó los 16 valores. Se completaron la fracción y los métodos sin cambiar las cifras, la fecha ni las direcciones de las muestras.

- La página 1 indica ocho muestras del 20 de diciembre, cobre y manganeso totales. Usa los códigos P1 a P4. Las páginas 2 y 3 usan PO1 a PO4 junto con M1 a M4. El registro sigue la figura 2. Faltan la hora y los certificados individuales.
- Las páginas 2 y 3 indican EPA 3015A/7000B para LSA-PUCV y EPA 3051a/200.7 con ICP-OES para CEAM-UPLA. El informe plantea diferencias de método o entre las muestras como posibles explicaciones de la discrepancia. La página 5 pide confirmar los resultados.
- La página 1 menciona otros seis metales. La página 2 enumera once en total y da cifras de aluminio y hierro de la UPLA para M3. Se dejan pendientes hasta obtener el anexo con las fracciones y el detalle por punto. No se infieren cifras de las menciones cualitativas.
- Según la [aclaración de la PUCV del 25, párrafos 1 a 3](https://www.infogate.cl/assets/img/2026/12/ucv-1798228661102-20261225-195738-051895.jpg), hubo dos jornadas de muestreo de agua y sedimentos. Este informe corresponde al agua del día 20. La [DGA, página 1, viñetas 1, 2 y 5 a 9](https://www.biobiochile.cl/static/documentos/2026/12/comunicado-dga-informes-upla-pucv-25-de-diciembre-de-2026.pdf) reconoce valores sobre la referencia de riego. Una jornada no demuestra su origen, su persistencia ni daños en los cultivos.

La [edición del carrusel del 26 de diciembre](../assets/instagram/maipo-upla-pucv-26-dic/vista-previa.png) tiene siete láminas. La [portada](../assets/instagram/maipo-upla-pucv-26-dic/01-portada.png) usa una [foto de referencia de Llolleo de 2019](https://commons.wikimedia.org/wiki/File:Llolleo_Desembocadura_R%C3%ADo_Maipo.jpg) de WeHaKa (CC BY-SA 4.0). Los cinco hallazgos conservan ambos laboratorios por punto. El [cierre](../assets/instagram/maipo-upla-pucv-26-dic/07-fuentes-y-ia.png) identifica las fuentes y explica el uso de IA. La [descripción](../assets/instagram/maipo-upla-pucv-26-dic/descripcion.txt) y los [créditos](../assets/instagram/maipo-upla-pucv-26-dic/fuentes-y-creditos.txt) distinguen la fecha de muestreo y la de difusión. Para regenerar las láminas y el ZIP desde la raíz, ejecuta `node assets/instagram/maipo-upla-pucv-26-dic/exportar.mjs`. El [exportador](../assets/instagram/maipo-upla-pucv-26-dic/exportar.mjs) compara los rótulos y la altura de cada barra con una lectura independiente de la figura 2.

La revisión de Linux sigue las publicaciones del [Centro de Acción Climática PUCV](https://accionclimaticapucv.com/noticias/), [UPLA](https://upla.cl/noticias/), [Derecho y Gestión de Aguas UC](https://derechoygestionaguas.uc.cl/) y [Ciencias Biológicas UC](https://biologia.uc.cl/). Registra cambios en las tres imágenes y en las notas de seguimiento para revisión privada. La [nota sobre El Monte](https://www.tvn.cl/programas/buenos-dias-a-todos/actualidad/mapocho-supera-16-veces-el-limite-de-manganeso-para-riego-los-resultados) y los [múltiplos comunicados en Peñaflor](https://www.t13.cl/noticia/nacional/los-metales-encontraron-medicion-agua-del-rio-mapocho-23-12-2026) siguen pendientes de anexo. [ECIM UC](https://biologia.uc.cl/monitoreo-en-la-costa-de-la-provincia-de-san-antonio-desde-ecim-aun-no-hay-senales-de-contaminacion-en-el-estuario-del-rio-maipo/) informó el 24 que aún faltaban los análisis de metales en el estuario.

## Agua superficial

[Ficha SMA MP-016-2026](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536). Cada ZIP contiene el anexo 2 de calidad de agua superficial SF. Se usa el XLSX 3.3 correspondiente al día, hoja DatosMonitoreo, y la primera página del certificado de análisis EFTA de cada muestra. Los códigos y coordenadas se contrastan con PuntosMonitoreo y con el [informe de fiscalización](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=104). La [carta del día 20](https://snifa.sma.gob.cl/General/Descargar/2071300009399) no es la fuente numérica.

| Muestreo, diciembre 2026 | Publicación en ficha | Anexo oficial |
| --- | --- | --- |
| 9 | 9 dic | [2072100009374](https://snifa.sma.gob.cl/General/Descargar/2072100009374) |
| 10 | 10 dic | [2072100009375](https://snifa.sma.gob.cl/General/Descargar/2072100009375) |
| 11 | 11 dic | [2072100009384](https://snifa.sma.gob.cl/General/Descargar/2072100009384) |
| 12 | 12 dic | [2072100009379](https://snifa.sma.gob.cl/General/Descargar/2072100009379) |
| 13 | 14 dic | [2072100009386](https://snifa.sma.gob.cl/General/Descargar/2072100009386) |
| 14 | 14 dic | [2072100009387](https://snifa.sma.gob.cl/General/Descargar/2072100009387) |
| 15 | 15 dic | [2072100009389](https://snifa.sma.gob.cl/General/Descargar/2072100009389) |
| 16 | 17 dic | [2071200009391](https://snifa.sma.gob.cl/General/Descargar/2071200009391) |
| 17 | 17 dic | [2071200009393](https://snifa.sma.gob.cl/General/Descargar/2071200009393) |
| 18 | 18 dic | [2071200009396](https://snifa.sma.gob.cl/General/Descargar/2071200009396) |
| 19 | 19 dic | [2071200009398](https://snifa.sma.gob.cl/General/Descargar/2071200009398) |
| 20 | 21 dic | [2071200009400](https://snifa.sma.gob.cl/General/Descargar/2071200009400) |
| 21 | 21 dic | [2071200009411](https://snifa.sma.gob.cl/General/Descargar/2071200009411) |
| 22 | 22 dic | [2071200009413](https://snifa.sma.gob.cl/General/Descargar/2071200009413) |
| 23 | 23 dic | [2071400009425](https://snifa.sma.gob.cl/General/Descargar/2071400009425) |

La [instantánea](../public/data/snapshot.json) contiene los hashes de los anexos, el número de muestra, la fila de planilla y los límites analíticos en mg/L. El [CSV](../public/data/mediciones.csv) desagrega cada resultado. Se seleccionaron RM-LA, SF-AYL, SF-PMS, SF-VTO e YL-ASF. Son cinco estaciones de la cuenca y no se afirma que equivalgan a los cinco controles del San Francisco ordenados por la SMA. El punto del día 17 usa la planilla diaria, sin mezclar la planilla complementaria histórica del mismo paquete.

| Evento revisado | Planilla | Certificado y acta de terreno |
| --- | --- | --- |
| 17 dic, RM-LA, 71674-1/2026.0 | 10:26 | 10:48, Informe_E-IAT1580_2026.pdf |
| 19 dic, SF-VTO, 72365-1/2026.0 | 08:25 | 08:08, Informe_E-IAT1711_2026_72365-1_2026.0.pdf |

Se usa la hora coincidente del acta y certificado. Se conserva la original en sheetAt. Ninguna de las dos excepciones afecta las muestras RM-LA del 19 y 20. Los análisis pertenecen al laboratorio ETFA 017-01, método DI-212 versión 2 ICP-MS. Para «menor a» se conservan el valor de corte, LD y LQ. Las curvas no unen observaciones a través de días vacíos ni resultados censurados.

La [tabla 3 reproducida en un informe público alojado por la SMA, página PDF 17](https://snifa.sma.gob.cl/General/Descargar/2061200054201#page=17) transcribe las referencias NCh 1333 de riego. El [informe de fiscalización de Los Bronces, páginas PDF 105 y 106](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=105) explica su uso. Se comparan solo las fracciones totales. Los múltiplos se calculan con valores sin redondear antes de presentarlos. El porcentaje de cambio compara muestras contiguas cuantificadas, sin atribuir causalidad.

| Parámetro total | Referencia para riego en mg/L |
| --- | ---: |
| Manganeso | 0,20 |
| Cobre | 0,20 |
| Cadmio | 0,010 |
| Arsénico | 0,10 |
| Hierro | 5 |
| Molibdeno | 0,010 |

El [informe regional publicado el 15 de diciembre](https://www.gobiernosantiago.cl/2026/12/15/informe-del-gobierno-de-santiago-revela-que-el-manganeso-en-el-rio-mapocho-alcanzo-casi-94-veces-el-limite-para-riego/) aporta las dos lecturas del 4 de diciembre. Se preservan en [un conjunto independiente](../public/data/gore.json), con hora y fracción desconocidas.

### Revisión del 24 de diciembre de 2026

En la ficha 536, el [anexo del 23](https://snifa.sma.gob.cl/General/Descargar/2071400009425) figura como «Presentación-Otros». El recolector lo vincula por título y fecha a una única [carta diaria](https://snifa.sma.gob.cl/General/Descargar/2071300009424) de clase «Presentación-Reporte Titular». Verifica que la carta dentro del ZIP sea idéntica al PDF de la ficha y que el reporte diario de la Resolución 3291 corresponda al día de muestreo. La propiedad `letter` del JSON conserva el identificador de esa carta.

La segunda lectura de DatosMonitoreo y de los cinco certificados confirmó los 35 resultados del 23, todos con operador de igualdad. El 26 de diciembre de 2026 se cotejaron las filas 55 y 56 del expediente. La [carta complementaria del 24](https://snifa.sma.gob.cl/General/Descargar/2071300009426) y la [entrada rotulada como carta del 24](https://snifa.sma.gob.cl/General/Descargar/2071300009427) entregaban el mismo PDF de ocho páginas, con huella SHA-256 `d1ad7c828cca42be75c4a8f46a6aa1615e7bd85de75caa019c74943d2a22b453`. La primera página explica que complementa la presentación del 21 sobre instalaciones y flujos internos. Ninguna de las dos entradas aporta una toma nueva. A esa consulta el último anexo diario era el del 23.

El mismo 26 se comparó el [índice de laboratorio de la DGA](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json) con los 29 PDF disponibles y la revisión anterior. La fecha de emisión más reciente fue el 22 y la toma más reciente, el 17. No se encontró una medición del 24 en ese índice. La consulta incluye otras cuencas. Solo se incorporan resultados que se puedan atribuir a una muestra y estación verificadas.

La ficha 536 incluye dos ZIP del 21 de diciembre con la clase «Presentación-Anexos». El [informe diario](https://snifa.sma.gob.cl/General/Descargar/2071200009411) contiene las mediciones. El [otro ZIP](https://snifa.sma.gob.cl/General/Descargar/2071200009415) acompaña la [respuesta al requerimiento de información de la SMA](https://snifa.sma.gob.cl/General/Descargar/2071100009409). El recolector separa estos adjuntos cuando el título completo después de «Anexos» y la fecha de presentación coinciden con los de una respuesta identificada en la ficha. Si dos informes diarios compiten por la misma fecha, detiene la actualización y conserva la serie anterior.

### Revisión del 23 de diciembre de 2026

Las filas 45 y 48 de la ficha 536 ya contienen los anexos del 21 y 22. Las cartas del [21](https://snifa.sma.gob.cl/General/Descargar/2071300009408) y del [22](https://snifa.sma.gob.cl/General/Descargar/2071300009412) figuran por separado. La numeración de las filas puede cambiar. El recolector identifica los ZIP por clase documental y fecha de muestreo y comprueba su contenido antes de publicar. Los siete anexos del 9 al 15 figuran como «Otros-Otros» y se reconocen por sus identificadores revisados.

Se contrastaron las dos planillas con diez certificados mediante una segunda lectura independiente. Coincidieron los 70 resultados, incluidos cuatro bajo el límite de cuantificación. Se conservaron los 420 anteriores. La serie de estos cinco puntos se mantiene separada de la captación San Enrique, el agua potable y el agua de riego.

### Revisión del 22 de diciembre de 2026

La [carta de Anglo American del 21 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2071300009408#page=2) menciona los anexos del reporte diario. En la ficha MP-016-2026, la fila 44 contenía esa carta. La [fila 45](https://snifa.sma.gob.cl/General/Descargar/2071100009409) trataba de almacenamiento y conducción. No localizamos la planilla del 21 ni sus certificados en los 45 documentos de la ficha. Los ZIP del 19 y 20 se descargaron de nuevo y coincidieron con los hashes y resultados del tablero. En la [segunda medida](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538), la [fiscalización](https://snifa.sma.gob.cl/Fiscalizacion/Ficha/1079244) y el [sancionatorio](https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797) tampoco encontramos análisis posteriores al 20 para estas estaciones.

La [DGA informó de 13 campañas](https://dga.mop.gob.cl/direccion-general-de-aguas-del-mop-ha-estado-desplegada-en-terreno-por-contingencia-de-los-bronces/). Su [Laboratorio Ambiental](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/) ofrecía once informes. Siete identifican el derrame en la procedencia y cuatro corresponden a controles previos. El número de campañas y el de informes no son equivalentes. El [extracto DGA](../public/data/dga.json) reúne 25 muestras del 26 de noviembre al 10 de diciembre y enlaza cada PDF completo. Conservamos los decimales originales, los límites con «<» y los datos sin cifra como `null`. Para el arsénico, 397/26 usa asteriscos en dos casillas y 407/26 indica análisis en curso en cinco. No se infieren valores de esas marcas.

- En cada PDF se cotejaron punto, hora, fecha y pH en la p. 1, cadmio en la p. 2 y los demás metales seleccionados en la p. 3, salvo el molibdeno del 391/26 en la p. 4. Los códigos Mn-d y Cu-d designan fracciones disueltas. Los demás metales del extracto son totales. [Ejemplo de Los Almendros, informe 411-A/26, p. 3](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20411-A-26.pdf#page=3).
- Para repetir el cotejo, guardar el [índice de la DGA](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json) como `lab.json` y los siete informes como `391-26.pdf`, `397-26.pdf`, `405-26.pdf`, `407-26.pdf`, `408-26.pdf`, `411-A-26.pdf` y `412-A-26.pdf` en una carpeta local. Ejecutar `python scripts/dga.py RUTA_DE_LA_CARPETA` con las dependencias del worker. El índice revisado se generó el 18 de diciembre. Revisar el listado y las fechas de toma en cada consulta, aunque la dirección del portal siga igual.
- En el [anexo técnico municipal del 16 de diciembre](https://lobarnechea.cl/Noticias/estudio-encargado-por-la-municipalidad-detecta-siete-metales-por-sobre-los-limites-para-aguas-de-riego-en-la-cuenca-del-rio-mapocho/) se usaron las tablas de concentraciones y de identificación de puntos. Las [tres muestras de AirTestLab](../public/data/lo-barnechea.json) son del 26 de noviembre. El orden de las columnas es P1, P2 y P3, con los informes 15539, 15547 y 15537 de 2026. La nota no precisa el método. Se conservan separadas de la DGA aunque coincida alguna hora.

El [Gobierno de Santiago](https://www.gobiernosantiago.cl/2026/12/22/crisis-del-mapocho-gobierno-de-santiago-y-expertos-piden-auditoria-a-los-bronces-y-muestreos-diarios-de-aguas-suelos-y-cultivos/) cita 14 mg/L de cobre disuelto sin identificar fecha de muestreo ni estación. No se incorporó como lectura del día 22. [24 Horas](https://www.24horas.cl/actualidad/nacional/mapocho-maipo-agua-acidez-los-bronces) informó de un pH de 4,9 en el Mapocho sin precisar cuándo se tomó la muestra. [TVN](https://www.tvn.cl/programas/buenos-dias-a-todos/actualidad/yo-no-me-atrevo-a-meter-mi-mano-los-alarmantes-resultados) situó el pH en 5 o menos. Las dos notas difieren sobre el Maipo, por lo que omitimos la comparación. La [declaración de la SMA recogida por La Tercera](https://www.latercera.com/nacional/noticia/sma-realiza-tercera-denuncia-contra-anglo-american-por-presunta-informacion-falsa-derrame-del-sabado-continuo-hasta-el-lunes/) se refiere al caudal del 21 y difiere de la [versión de la empresa](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-22). Ambas noticias llevan fecha de publicación y quedan fuera de la curva de metales.

En el [segundo informe de Lo Barnechea, publicado el 17 de diciembre](https://lobarnechea.cl/Noticias/nuevo-informe-municipal-revela-que-concentracion-de-manganeso-en-la-cuenca-del-rio-mapocho-aumento-hasta-un-434-cinco-dias-despues-de-la-emergencia-ambiental/), AirTestLab tomó muestras el 1 de diciembre. El texto indica 55,5 mg/L de cobre y 45,05 mg/L de manganeso en Camino La Disputada y 8,233 mg/L de manganeso en Camino El Bajo. El municipio cita los informes 15735, 15740 y 15730 de 2026 en conjunto. En `followUp` se conservan como lista, sin asignarlos por orden. El método y la fracción quedan sin especificar. Las concentraciones que solo se describen mediante porcentajes o múltiplos de la referencia de riego quedan como `null`. El estudio no acredita la equivalencia con RM-LA.

## Autoridades y cobertura periodística

- [Minsal, 19 dic](https://www.minsal.cl/comunicado-de-prensa-como-ministerio-de-salud-hemos-decidido-decretar-alerta-sanitaria-en-la-region-metropolitana/). La alerta se muestra como anuncio fechado. Revisar el sitio de Salud antes de cualquier lanzamiento y retirar o reemplazar el recuadro si existe un nuevo acto.
- [SISS, 26 nov](https://www.siss.gob.cl/589/w3-article-24047.html) y [SISS, 14 dic](https://www.siss.gob.cl/589/w3-article-24071.html). Las fuentes alternativas descritas corresponden a la información de esa fecha. No se extrapolan al domicilio consultado.
- [SAG](https://www.sag.gob.cl/). Portal para consulta. No se atribuyen al SAG resultados de alimentos que no se hayan localizado y contrastado.
- [Fiscalización](https://snifa.sma.gob.cl/Fiscalizacion/Ficha/1079244), [cargos](https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797), [MP-018-2026](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538) y [condiciones de la RCA](https://snifa.sma.gob.cl/General/Descargar/2070300009338#page=6). Los cargos no son una resolución definitiva.
- El [registro editorial](../src/reports.ts) asocia a cada noticia una fecha de publicación, categoría, emisor, enlace y resumen. Incluye DGA, SMA, GORE, Sernageomin, SISS, Minsal y Lo Barnechea. La declaración de Anglo American recogida por Reuters y la cobertura de Emol se distinguen de los comunicados. No hay ingestión automática de noticias.

### Edición de Noticias del 22 de diciembre de 2026

La búsqueda asistida por IA localizó publicaciones del período. Se contrastaron la fecha, el lugar y el alcance de los hechos con los originales y se cotejaron con la edición anterior para evitar duplicados.

- En su [segundo comunicado del 22 de diciembre](https://www.cde.cl/ofensiva-judicial-del-cde-contra-anglo-american/), publicado a las 09:10 de Santiago, el CDE sitúa la presentación de la querella el lunes 21. En el apartado ambiental informa de una demanda de reparación ante el Segundo Tribunal Ambiental. La [solicitud de medidas cautelares](https://www.cde.cl/cde-solicita-medidas-cautelares-urgentes-contra-anglo-american-para-frenar-nuevas-descargas-en-los-bronces/) se había comunicado el día 21. Estos anuncios acreditan lo solicitado por el CDE. Una eventual resolución judicial requiere su propia fuente.
- El [Consejo de Defensa del Estado](https://www.cde.cl/cde-presenta-querella-criminal-contra-gerentes-de-anglo-american-sur-por-el-delito-de-afectacion-grave-del-medio-ambiente/) publicó su comunicado el 22 de diciembre a las 08:58, hora de Santiago, según los metadatos de la página. Informó que presentó una querella ante el Cuarto Juzgado de Garantía de Santiago. La fecha del hito corresponde al anuncio del CDE. El comunicado describe los delitos que se alegan y la investigación a cargo del Ministerio Público.
- La [presentación de un interesado en D-310-2026](https://snifa.sma.gob.cl/General/Descargar/2061200101820) se publicó en SNIFA el 21 de diciembre. La carta de remisión (p. 1) reúne los escritos del 19 y 20. La petición sobre caudal y volumen consta en la p. 2 y la de sedimentos y publicidad, en las pp. 3 y 4. Son peticiones del interesado. La ficha del expediente acredita su publicación.
- El [Ministerio de Minería](https://www.minmineria.gob.cl/?noticia=ministro-daniel-mas-encabezo-comite-de-expertos-para-evaluar-y-levantar-medidas-urgentes-frente-a-emergencia-de-los-bronces) publicó el 21 de diciembre que ese día sesionó en Santiago el comité técnico para Los Bronces. La nota informa el inicio de su trabajo y reitera el calendario de medidas correctivas.
- La [Delegación Presidencial RM](https://dprmetropolitana.dpr.gob.cl/2026/12/21/delegacion-presidencial-rm-gestiona-emergencia-agricola-regional-por-restriccion-de-riego-en-el-rio-san-francisco/) publicó el 21 de diciembre la solicitud de emergencia agrícola por oficio N.º 2214. El comunicado cita antecedentes del día 19. La solicitud abarca toda la región y busca apoyo para productores afectados por la restricción de riego. El acto de declaración de Agricultura queda pendiente de cotejo.
- [Diario Financiero](https://www.df.cl/empresas/medio-ambiente/sma-escala-investigacion-y-cita-a-declarar-por-primera-vez-a-la-ceo-de) informó el 21 de diciembre la citación de cuatro ejecutivos a la SMA para el día 22. Queda pendiente verificar el resultado de la diligencia en el expediente.
- El [oficio N.º 129/12/2026 de la Cámara](https://www.camara.cl/verDoc.aspx?prmID=288818&prmTipo=DOCUMENTOOFICIOCOMISION#page=1), fechado el 21 de diciembre en Valparaíso, comunica a la SISS el acuerdo del 16 de diciembre de pedir antecedentes sobre agua captada para potabilización y continuidad del suministro.
- El [escrito de la Municipalidad de María Pinto](https://snifa.sma.gob.cl/General/Descargar/2061200101778), incorporado el 21 de diciembre en el expediente D-310-2026, solicita ser reconocida como interesada y pide monitoreo en el tramo bajo del Mapocho y sus bocatomas de riego. La solicitud de monitoreo figura en el segundo otrosí.
- El hito del 19 de diciembre incorpora la autorización judicial de la paralización temporal por diez días corridos, acreditada en el [certificado del Segundo Tribunal Ambiental, rol S-87-2026](https://snifa.sma.gob.cl/General/Descargar/2072600009404) y en el [comunicado del Tribunal](https://tribunalambiental.cl/por-10-dias-corridos-tribunal-autorizo-paralizacion-de-faenas-de-los-bronces/). El Tribunal excluyó de la paralización las labores de respuesta a la contingencia, seguimiento ambiental y seguridad minera. [Sernageomin informó la autorización ese día](https://www.sernageomin.cl/con-equipos-permanentes-en-los-bronces-ministerio-de-mineria-y-sernageomin-dan-plazo-hasta-el-22-de-diciembre-para-cumplir-medidas/). [Anglo American informó el 21](https://www.angloamerican.com/media/press-releases/2026/21-12-2026) que suspendió las operaciones el día 19 por diez días. Sernageomin también distinguió las exigencias con plazo el 22 de diciembre y la entrega del proyecto de reubicación de una piscina para el 18 de enero de 2027.

## Fotografías

Las imágenes son de contexto. No se infiere calidad del agua por su aspecto. Las fotografías se adaptan de tamaño y el encuadre se realiza en el navegador. No se publican expedientes ni certificados completos.

| Curso o valle | Documento de procedencia |
| --- | --- |
| Mapocho | [Gran Torre Santiago, Deensel, 1 ene 2018](https://commons.wikimedia.org/wiki/File:Gran_Torre_Santiago_(39693576311).jpg). [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), tamaño y encuadre adaptados. |
| San Francisco | [Río San Francisco, Elmergruñon, 3 feb 2013](https://commons.wikimedia.org/wiki/File:Rio_San_Francisco.jpg). [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). El encuadre y las composiciones para compartir que usan esta fotografía se distribuyen bajo la misma licencia. |
| Valle y estero Yerba Loca | [Consejo de Monumentos Nacionales, vista aérea del Santuario, página 6](https://www.monumentos.gob.cl/sites/default/files/2024-12/Apuntes%20%20para%20el%20Aula%20Yerba%20Loca%202022.pdf#page=6). |

En «¿Qué quieres consultar?» las ilustraciones de Mediciones y Aportes ciudadanos son originales de Alerta Sanitaria. La lupa y la curva son símbolos sin datos. La ilustración de Cronología usa los mismos [retratos presidenciales](../src/portraits.tsx) que el recorrido histórico.

La fotografía del campamento en la sección Cronología es de [ErwinWoenckhaus](https://commons.wikimedia.org/wiki/File:Campamento_minero.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

En Alimentos, [el cultivo de lechugas con riego por surcos en Yuma, Estados Unidos](https://commons.wikimedia.org/wiki/File:NRCSAZ02046_-_Arizona_%28375%29%28NRCS_Photo_Gallery%29.tif) es una foto de referencia de Jeff Vanuga, USDA Natural Resources Conservation Service. Dominio público. Se adaptaron el formato y el tamaño para la web.

## Mi zona

| Capa | Fuente y alcance |
| --- | --- |
| Comunas | [División político-administrativa del MINVU, capa 5](https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/DPA/MapServer/5). Se usan las 52 comunas de la RM con límites simplificados. |
| Agua potable | [Territorios operacionales SISS 2026, capa 3 del MINVU](https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/SISS/MapServer/3) y [consulta SISS](https://sit.siss.gob.cl). Se consultaron 69 geometrías. |
| Tranques | [Catastro Sernageomin](https://www.sernageomin.cl/catastro-relaves.html) y [capa CD_R2026](https://services1.arcgis.com/OyjvVdFTl5hfSdX3/arcgis/rest/services/Catastro_Relaves_Dashboard/FeatureServer/31). Solo instalaciones clasificadas como TRANQUE DE RELAVE, incluidos inactivos y abandonados. |
| Calles | [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), extracto [BBBike Santiago](https://download.bbbike.org/osm/bbbike/Santiago/) del 19 dic 2026. Los índices derivados en public/geo/streets se ofrecen bajo la misma licencia. |
| Estaciones | [Anexo 2 del 20 dic](https://snifa.sma.gob.cl/General/Descargar/2071200009400), PuntosMonitoreo. Conversión de UTM 19 sur a coordenadas geográficas, con WGS84 como referencia para la visualización. |

La vista de agua potable recorta los territorios operacionales al límite de la comuna seleccionada. Al marcar un punto, se muestran solo las empresas que lo cubren. Para las comunas incluidas en la planilla SISS se reúnen los resultados de manganeso total del último día con datos en esa comuna. Se respeta el signo «menor que». La ausencia de una comuna en la planilla no indica si su agua cumple la norma.

En «Río y relaves» se muestran la referencia consultada, el tranque más cercano y las cinco estaciones. Los puntos a menos de 48 píxeles de otro marcador se agrupan para evitar superposiciones. El número corresponde a la cantidad de puntos, sin indicar concentración ni riesgo. Al elegir uno se acerca el mapa a sus coordenadas.

Se compara la distancia geodésica aproximada en línea recta entre un punto y la coordenada de cada tranque en el entorno ampliado de la RM. El mapa usa proyección local equirrectangular. El resultado no mide la distancia hasta el muro ni representa una conexión hidráulica. Si solo se elige una comuna se toma un punto interior de la mayor área con servicio de la comuna. La lista comunal omite intersecciones inferiores a unas cuatro hectáreas por la imprecisión de los límites. Con punto concreto se consulta la geometría del territorio operacional. Una vivienda puede tener una fuente cambiante. Confirmar el prestador con la boleta o la SISS.

La búsqueda descarga el índice de la comuna y busca la calle y el número en el dispositivo. Se ignoran acentos y prefijos habituales. No se interpolan direcciones ausentes. Coincidencias separadas por 80 metros o más se tratan como ambiguas. Hay 245.653 entradas con cobertura parcial en 43 comunas. Las otras admiten la referencia comunal y el GPS opcional. La dirección y el GPS no se guardan ni se incluyen en la URL. El servidor de archivos puede conocer el código de comuna solicitado. No hay analítica ni teselas de terceros.

## Reproducción de la cartografía

La cartografía se prepara aparte del worker. Para regenerarla en un entorno Python aislado se necesitan osmium 4.4.0 y Shapely 2.2.0. El conjunto de entrada cambia cuando se actualizan las fuentes. Repetir las descargas en otra fecha exige registrar el nuevo corte, revisar las diferencias en la distribución y probar de nuevo las direcciones antes de desplegar.

```sh
mkdir -p .cache
base=https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA
curl -fsSLG "$base/DPA/MapServer/5/query" --data-urlencode "where=CUT_REG='13'" -d 'outFields=COMUNA,CUT_COM,CUT_REG&f=geojson&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.00005' -o .cache/dpa.json
curl -fsSLG "$base/SISS/MapServer/3/query" --data-urlencode 'where=REGION=13' -d 'outFields=EMPRESA,LOCALIDAD,REGION,CODIGO_SIS&f=geojson&outSR=4326&geometryPrecision=5' -o .cache/territorios.json
curl -fsSLG 'https://services1.arcgis.com/OyjvVdFTl5hfSdX3/arcgis/rest/services/Catastro_Relaves_Dashboard/FeatureServer/31/query' -d 'where=1%3D1&outFields=ID,NOMBRE_INSTALACION,TIPO_DEPOSITO,COMUNA,LATITUD,LONGITUD,ESTADO_INSTALACION_2026&returnGeometry=false&f=json' -o .cache/relaves.json
curl -fsSL 'https://download.bbbike.org/osm/bbbike/Santiago/Santiago.osm.pbf' -o .cache/stgo.pbf
python3 scripts/geo.py
npm test
```

El productor solo utiliza coordenadas y atributos necesarios para el mapa. El extracto completo y los archivos de trabajo se excluyen del repositorio y del sitio público. Consultar la fecha del extracto de BBBike al regenerar. Los nombres de fuentes y los enlaces quedan junto al mapa en la sección desplegable.

## Archivo y red domiciliaria

[Planilla de contexto](https://snifa.sma.gob.cl/General/Descargar/2071200009393) del 17 dic, anexo 2, FormatoSMA_Agua superficial2026_complementaria.xlsx. El importador `python -m worker.history` comprueba el hash del archivo revisado y conserva 2.899 resultados anteriores al 9 de diciembre. La columna E contiene una búsqueda de códigos. Solo se compara el valor guardado con el código conocido, sin evaluar fórmulas. Separamos cada laboratorio y no trazamos una tendencia sin método. Los días posteriores usan los anexos diarios contrastados.

### Agua potable · 27 de diciembre

La [SISS](https://www.siss.gob.cl/589/w3-article-24075.html) publicó una [planilla](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798379858) y [gráficos](https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798379871) con resultados preliminares hasta el 26. La última toma de metales de la red fue en Lo Barnechea a las 09:48. El [cotejo por fila](mediciones-rios.md#edición-del-27-de-diciembre) documenta 25 resultados adicionales y la correspondencia de los 775 anteriores. La medición de la captación San Enrique del 27 se presenta por separado.

### Agua potable · 26 de diciembre

La [SISS](https://www.siss.gob.cl/589/w3-article-24075.html) reemplazó los adjuntos durante la consulta del 26. La [planilla](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798297465) conserva los 2.638 resultados anteriores y agrega 105. Siete muestras del 25 aportan 21 resultados de manganeso, arsénico y cobre totales. El [cotejo por fila](mediciones-rios.md#aguas-cordillera) reproduce los 775 resultados de esos tres metales y conserva los enlaces antiguos. Esta actualización de la red de Las Condes, Lo Barnechea y Vitacura mantiene las fechas propias del río y de la captación.

### Agua potable · 25 de diciembre

La [planilla de la SISS](https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798220376) consultada el 26 agrega 75 resultados. La serie de tres metales de Aguas Cordillera incorpora 21 resultados del 24 y cinco de manganeso del 22 y 23. El [cotejo por fila](mediciones-rios.md#aguas-cordillera) identifica los dos libros y los gráficos, conserva el historial y reproduce los 754 resultados publicados. Este cambio corresponde a la red potable.

### Agua potable · 24 de diciembre

La edición del 24 amplía el detalle anterior. El [cotejo de Aguas Cordillera](mediciones-rios.md#aguas-cordillera) documenta los 728 resultados de metales, las filas anteriores y cómo reproducir la lectura. Los archivos del 22 indicados a continuación son antecedentes históricos. La SISS actualizó los adjuntos en el mismo sitio.

### Agua potable · 22 de diciembre

La SISS actualizó el [comunicado](https://www.siss.gob.cl/589/w3-article-24075.html) y los archivos en la misma página que la [edición anterior](siss-agua-potable-2026-12-21.md). Hay que revisar el contenido de los adjuntos incluso cuando no aparece una noticia nueva. El [XLSX revisado](https://www.siss.gob.cl/589/articles-24075_Tabla.xlsx?ts=1797945296) tiene SHA-256 `b7d437eef4691e6f616c66fa99842c337a047691c8005d0e28edc17ef0d7f7e3`. En Hoja1 se contaron 2.402 resultados de 556 identificadores distintos del 1 de noviembre al 21 de diciembre. Las filas citadas corresponden a esa versión del archivo. Los [gráficos oficiales](https://www.siss.gob.cl/589/articles-24075_grafico.pdf?ts=1797946030) confirman las referencias y los recuentos de manganeso (248), arsénico (235) y cobre (186) en sus páginas 1 a 3.

El [detalle](../public/data/potable.json) conserva los 622 resultados anteriores y agrega 42 de los días 20 y 21 y cinco de días previos. El [resumen](../public/data/resumen-potable.json) excluye los valores con «<» al calcular los máximos. Para regenerar ambos, ejecutar `python scripts/potable.py RUTA_AL_XLSX` con openpyxl. No se publican domicilios ni identificadores. Estas tres comunas corresponden a agua de la red. La revisión automática de SNIFA solo actualiza la serie diaria del río.

## Riego y captaciones

### Riego y agua cruda · 27 de diciembre de 2026

El [cotejo del 27](cotejo-2026-12-27.md) identifica siete resultados de ANAM, la lectura de San Enrique del 27 a las 07:00 y el alcance del índice de la DGA. Detalla las páginas, las fechas de consulta, la corrección del modelo de Mallarauco y los anexos pendientes. La tarde del 25 sigue sin hora exacta.

### Alcance del muestreo de hortalizas del Mapocho

El 26 de diciembre de 2026, entre las 18:42 y las 18:45 de Chile, se contrastaron los documentos con [Alimentos](https://alertasanitaria.cl/alimentos) y con `main`. Ambos mostraban la edición `996260b`. Se mantiene el recuento original. Se aclara qué representa cada cifra.

- El [Minsal, 24 de diciembre, «Consumo de hortalizas»](https://www.minsal.cl/minsal-prohibe-venta-de-lechugas-regadas-con-agua-del-rio-mapocho-como-medida-preventiva-y-autoriza-la-apertura-de-la-bocatoma-mallarauco/) informó de 12 muestras en el estudio de suelo y hortalizas del 11. Una de lechuga tenía más cobre de lo esperado. El [balance del Gobierno del 24](https://www.gob.cl/noticias/los-bronces-gobierno-presenta-querella-contra-anglo-american-y-o/), en «Medidas preventivas para la comercialización de lechugas», sitúa las otras 11 dentro de rango. Los comunicados no detallan el número de lechugas analizadas, los kilos, el método de selección ni los códigos de cada muestra.
- La [minuta 13 de ACHIPIA del 23, páginas 18 a 21](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B013_-seguimiento-del-riesgo-en-inocuidad-evento-Los-Bronces.pdf#page=18), describe 12 muestras vegetales de ocho predios y seis especies tomadas el 10 y 11. Las tablas de cadmio y cobre identifican las mismas tres muestras de lechuga en las filas MAG-033, MAG-010 y MAG-061. La [minuta 14, páginas 4 y 18](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B014_-seguimiento-de-los-riesgos-agronomicos-y-de-inocuidad-evento-Los-Bronces.pdf#page=4), distingue los doce certificados de tejido vegetal de los nueve de suelo. Sin identificadores comunes, queda pendiente vincular estas muestras con las del Minsal. No se suman los recuentos ni se atribuye al predio de María Pinto un código o una concentración.
- La [presentación de Agricultura al Congreso, lámina 2, antecedentes al 22 de diciembre](https://www.camara.cl/verDoc.aspx?prmID=38112&prmTipo=DOCUMENTO_COMISIONDOCUMENTO#page=2), identifica 5.063 hectáreas de hortalizas en las 30.659 vinculadas a 19 bocatomas. Cruza las áreas de riego de la CNR de 2026 con el uso de suelo de CIREN de 2022. La cartografía no confirma riego efectivo ni daño. En la página 9 de la minuta 13, ACHIPIA advierte que no cuantifica la superficie expuesta.
- En «Fiscalización y apoyo a los agricultores», el balance del 24 registra 142 hectáreas de hortalizas de las 410 del seguimiento a la pequeña agricultura. El [balance del 25, apartado sobre la medida preventiva](https://www.gob.cl/noticias/actualizacion-los-bronces-avanzan-las-medidas-de-seguridad-en-la/), identifica a 36 productores de lechugas con 18 hectáreas. El [Minsal, 26 de diciembre, primeros dos párrafos](https://www.minsal.cl/ministerio-de-salud-restringe-venta-de-lechugas-solo-del-predio-donde-se-detecto-muestra-contaminada/), acotó la restricción a un predio y dejó pendiente la contramuestra. Ninguno de esos registros permite estimar qué fracción de la cosecha se analizó o resultó afectada.

### Riego, lechugas y San Enrique · 26 de diciembre de 2026

Se revisaron las publicaciones del 26 a las 12:37 y 12:38, hora de Chile. Se compararon con la edición pública y con `main` en el commit `597f5a8`. El segundo cotejo volvió a descargar los tres originales y contrastó por separado las fechas, el lugar, las cifras y el alcance de las medidas.

- **Bocatomas.** El [balance del Gobierno](https://www.gob.cl/noticias/actualizacion-los-bronces-reabren-las-19-bocatomas-de-riego-y-le/), en el apartado de reapertura, indica que la aplicación de la medida comenzó el 25 a las 21:50. Según el balance, la DGA confirmó su ejecución la mañana del 26. El [Minsal](https://www.minsal.cl/ministerio-de-salud-restringe-venta-de-lechugas-solo-del-predio-donde-se-detecto-muestra-contaminada/) también informa la decisión de abrir todas las bocatomas para riego. Las 19 incluyen Mallarauco, que había reabierto el 24. Se conserva el balance anterior de 18 cerradas el 24 al mediodía. La información disponible no precisa la hora de apertura de cada toma ni la hora en que cada predio comenzó a regar.
- **Alcance.** En el [Reporte Mapocho](https://www.gob.cl/reportemapocho/), el apartado 4 del estado del día confirma la apertura de todas las bocatomas y mantiene el recuento de 14 campañas. El recuadro para agricultores conserva una indicación de evitar el riego con agua de los canales afectados. Se deja explícita la discrepancia. El balance describe una decisión operativa y no aporta nuevos informes de laboratorio.
- **Lechugas.** En los primeros párrafos de su comunicado del 26, el Minsal acotó la restricción de venta al predio donde se detectó la muestra. El Gobierno lo ubica en María Pinto. Son fechas distintas la toma del 11, el anuncio preventivo del 24 y la actualización del 26. No se infiere el origen del cobre ni se da por terminada la alerta sanitaria.
- **Captación.** El apartado 3 del reporte atribuye a la SISS la medición de manganeso en agua cruda. El balance del Gobierno precisa las 07:00. El [gráfico de Aguas Andinas](https://d3902enfq7h2m2.cloudfront.net/public_files/Campa%C3%B1as/Contingencia-Mapocho/e5.png) también muestra 0,601 mg/L el 26 y 0,693 mg/L el 25. Los 0,601 mg/L están sobre los 0,6 mg/L de referencia para esa captación. El pie del gráfico aclara que los puntos desde el 23 son lecturas puntuales. El texto alternativo de la imagen aún alude a máximos hasta el 24. El rótulo de 1,6 mg/L del 22 queda fuera de la serie de máximos hasta confirmar su naturaleza.

La [ficha de la lectura](../src/explorer/data/gob-2026-12-26.json) conserva la hora local, la ubicación documental y la huella SHA-256 de la figura. El [informe histórico del 23](../public/data/reporte-mapocho.json) y el [gráfico de máximos del 24](../src/explorer/data/gob-2026-12-24.json) se conservan. La lectura de San Enrique no cambia la serie diaria de Los Almendros ni los resultados de agua potable.

**San Enrique, tarde del 25.** El [Reporte Mapocho](https://www.gob.cl/reportemapocho/) reemplaza su contenido. En la [edición del 25](../src/explorer/data/gob-2026-12-25.json), apartado 3, la SISS informó 0,601 mg/L de manganeso en agua cruda a las 19:00. Esa es la hora del dato. Falta la hora de toma. La copia se guardó el 26 a las 00:38 de Chile. La ficha conserva la huella SHA-256 del HTML y las líneas del original. Dos revisiones del apartado confirmaron el lugar, la cifra, la unidad y la hora. Faltan fracción, método e identificador.

La serie conserva los 0,693 mg/L del 25 a las 07:00 y los 0,601 mg/L del 26 a las 07:00. Las dos menciones de 0,601 mg/L tienen horas distintas. Se desconoce si corresponden a muestras independientes. Para las 17:00 y 18:00 del 25 el portal solo señaló valores bajo 0,6 mg/L. Se dejan como contexto, sin asignarles cifras ni inferir una reapertura de la captación.

La [Resolución exenta DGA RMS N.º 2425](https://dga.mop.gob.cl/uploads/sites/13/2026/12/Res-ex-2425-1.pdf) es del 19 de diciembre de 2026. La DGA [publicó el comunicado el 20 de diciembre](https://dga.mop.gob.cl/dga-ordena-el-cierre-de-bocatomas-del-rio-san-francisco-y-de-cauces-canales-o-sistemas-que-reciben-sus-aportes/). La orden de cierre rige desde la notificación y abarca las bocatomas del San Francisco y los sistemas conectados que reciben sus aportes. Esa medida no identifica cultivos regados ni acredita resultados de alimentos o de la red potable.

### Agua de riego del 22 y 23 de diciembre de 2026

El [cotejo de las minutas 13 y 14](mediciones-rios.md#riego) documenta los resultados por turno, las páginas de las tablas y las correcciones de ACHIPIA. El campo `additional` del primer archivo de riego enumera las campañas adicionales.

### Agua de riego del 21 de diciembre de 2026

La [minuta 12 de ACHIPIA del 22 de diciembre](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-de-Evaluacion-de-Riesgo-N%C2%B012-1.pdf#page=9) identifica a ANAM y a la Seremi de Agricultura RM en las páginas 2, 5 y 8. Las tablas de las páginas 9 y 10 reúnen dos tomas por canal en Las Mercedes, Esperanza Bajo, Lo Aguirre y Mallarauco, en hora de Santiago. El [índice de ACHIPIA](https://www.achipia.gob.cl/evaluacion-de-riesgos-durante-la-crisis-de-los-bronces/) enlaza la minuta más reciente y puede cambiar.

En [riego.json](../public/data/riego.json), cada lista de valores sigue el orden de los parámetros. Se conservan como texto la precisión, la coma decimal, el punto de miles y el signo «<» para el cadmio en Mallarauco a las 05:20. La técnica instrumental no figura en las tablas. Los seis metales son totales. El sulfato también se informa en mg/L, la conductividad en µS/cm y el pH sin unidad. Se excluyen los múltiplos de referencia y las simulaciones. Estas tomas no prueban reapertura de bocatomas, cese de descargas ni concentraciones en vegetales.

Para reproducir el cotejo, descarga el PDF y ejecuta `.venv/bin/python scripts/verify_irrigation.py ruta/al/documento.pdf`. El verificador comprueba la huella SHA-256 y compara las 72 lecturas, las horas y los puntos con ambas tablas.

El [anuncio del Ministerio del Medio Ambiente del 22 de diciembre](https://mma.gob.cl/comienzan-monitoreos-intensivos-en-la-cuenca-del-rio-mapocho-tras-las-descargas-de-los-bronces-de-anglo-american/) describe el inicio del seguimiento de ecosistemas acuáticos, incluidas las comunidades biológicas del agua y los sedimentos. Se registra en Noticias, sin asignarle resultados.

## Cronología

[Cada hito y sus referencias](../src/events.ts) distinguen la RCA 3159/2007 del proyecto integrado de 2019, el rechazo de 2022 y la decisión de 2023. La actualización del DS 90 retirada de tramitación en marzo de 2026 no derogó la autorización vigente. El vínculo causal con el derrame no está acreditado. La crítica sobre la demora está atribuida a Claudio Orrego. El mapa contextualiza las decisiones sin atribuir una ubicación física a la norma ni describir el transporte de contaminantes.

[Retratos, autores y archivos originales](../src/portraits.tsx). Fotografías oficiales de Ricardo Lagos (Julio Donoso), Michelle Bachelet (Gobierno de Chile), Sebastián Piñera (Marcelo Segura Millar) y Gabriel Boric (Gobierno de Chile) vía Wikimedia Commons, con [CC BY 3.0 Chile](https://creativecommons.org/licenses/by/3.0/cl/). José Antonio Kast proviene de la [ficha de Presidencia](https://www.gob.cl/instituciones/presidencia/). El montaje aplica una silueta y escala de grises a cada fotografía.

Los trazados en `public/geo/rios.json` provienen de [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL 1.0. El Mapocho usa el extracto de BBBike. Para San Francisco y Yerba Loca se consultó Overpass el 21 de diciembre. Guardar la respuesta en `.cache/waterway.json` y ejecutar `python scripts/rivers.py` con las dependencias del mapa.

```text
[out:json][timeout:20];way["waterway"~"river|stream"]["name"~"San Francisco|Yerba Loca|Mapocho"](-33.4,-70.405,-33.1,-70.2);out geom;
```

### Fiscalización durante el gobierno de Gabriel Boric

- **20 dic 2024.** En el [expediente D-305-2024](https://snifa.sma.gob.cl/Sancionatorio/Ficha/3981), la SMA formuló cuatro cargos por los drenajes y la restitución de aguas de Donoso, el control de infiltraciones de Las Tórtolas y la entrega de datos de monitoreo. La [Resolución Exenta N.º 1, pp. 45 y 46](https://snifa.sma.gob.cl/General/Descargar/2060100078469#page=45) indica la gravedad de cada cargo. El procedimiento figuraba en curso el 22 de diciembre de 2026. Es distinto del expediente D-310-2026.
- **2 jun 2025.** El [Informe Técnico de Fiscalización N.º 61 de la DGA Metropolitana, pp. 1 y 2](https://interferencia.cl/sites/default/files/if_61.pdf#page=2) distingue la denuncia del 20 de mayo de la inspección del 2 de junio. El acta 6855/2025 y la tabla 1 identifican los cuatro puntos de muestreo del expediente FD-1306-178.
- **26 sep 2025.** La [DGA, pp. 13 y 17 a 18](https://interferencia.cl/sites/default/files/if_61.pdf#page=17), consideró una posible influencia minera, recomendó derivar los antecedentes a la SMA y propuso cerrar su procedimiento por falta de identificación de un infractor. El informe permite fechar la recomendación. No acredita la fecha de una eventual derivación efectiva.

Interferencia aloja la copia del informe de la DGA. Se verificaron las dos firmas digitales sobre sus respectivas versiones del PDF con las cadenas del Ministerio de Obras Públicas G2 y G1 publicadas por [FirmaGob](https://firma.gob.cl/biblioteca/certificados/), a la fecha de firma indicada. La segunda abarca el archivo completo. SHA-256 de la copia consultada el 22 de diciembre de 2026 `32c5ceb6ee7f28b674390ab01fa40c3ad4eb014946cbbe88d6e2002e6465ffc4`.

### Representación de Anglo American en el expediente

Revisión editorial del 22 de diciembre de 2026 en Santiago. Cada ficha atribuye la función que acredita su documento. La representación ante el SEA, la firma de un reporte y la vocería pública tienen alcances distintos. El período presidencial ubica un hecho en el tiempo, sin atribuir al mandatario los actos de un organismo.

| Fecha | Persona y alcance | Evidencia |
| --- | --- | --- |
| 2000 y 2002 | El DS 90 precede a la compra de Disputada de Las Condes, propietaria de Los Bronces. Tony Trahar habló por el grupo sobre la adquisición. | Anglo American, [anuncio del 2 de mayo de 2002, declaración del presidente ejecutivo](https://www.angloamerican.com/media/press-releases/archive/2002/2002-05-02a) y [cierre del 13 de noviembre, primeros dos párrafos](https://www.angloamerican.com/media/press-releases/archive/2002/2002-11-13). |
| 26 nov 2007 | Lorenzo Menéndez Pagliotti e Ignacio Quiñones Sotomayor representaron a Anglo American Sur S.A. en la presentación del estudio Desarrollo Los Bronces. | Conama, [RCA 3159/2007, p. 1, vistos, n.º 2, copia en CIPER](https://www.ciperchile.cl/wp-content/uploads/6481_2007_11_26_RE.pdf#page=1). |
| 26 jul 2019 | El aviso radial de Los Bronces Integrado identifica a Juan Carlos Román Yáñez como representante legal. | SEA, [carta 190826, primera frase del aviso](https://infofirma.sea.gob.cl/DocumentosSEA/MostrarDocumento?docId=6c%2F3a%2Fcce63059afb139ec8f7dab6657460c2caa19). El aviso se refiere a la admisión del día 26. El ingreso del 19 figura en el acuerdo del Comité, punto 2.1. |
| 2 may 2022 | Rodrigo Benjamín Subiabre Valdés figuraba como representante legal en la resolución de rechazo. | SEA, [RCA 20229900122, identificación del titular, p. 1](https://firma.sea.gob.cl/publicaciones/a2/56/2155784408#page=1). |
| Abr 2023 y mar 2026 | Patricio Hidalgo fue presidente ejecutivo en Chile. La empresa anunció el relevo por Tzveta Tchordbadjieva como interina en 2026. | Anglo American, [declaración del 18 de abril de 2023, segundo párrafo](https://chile.angloamerican.com/es-es/medios/noticias/pr-2023/2023-04-18) y [cambio de dirección del 3 de junio de 2026](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-06-03). |
| 20 dic 2024 | La SMA dispuso notificar a Rodrigo Subiabre Valdés como representante legal de la empresa. | SMA, [Resolución 1 del expediente D-305-2024, resuelvo XIII, p. 48](https://snifa.sma.gob.cl/General/Descargar/2060100078469#page=48). |
| Nov y dic 2026 | Arman Singh Barha fue identificado como representante legal en la fiscalización de Los Bronces. | SMA, [informe DFZ-2026-3207-XIII-RCA, sección 2.1, página PDF 5](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=5), en la [ficha de fiscalización](https://snifa.sma.gob.cl/Fiscalizacion/Ficha/1079244). |
| 6 y 20 dic 2026 | Carla Carreño Ramos remitió los reportes en representación del titular. | [Carta del día 6](https://snifa.sma.gob.cl/General/Descargar/2072200009372) y [carta del día 20](https://snifa.sma.gob.cl/General/Descargar/2071300009399). Identificación y firma, pp. 1 y 2. |
| 12 y 14 dic 2026 | Benjamín Martinich coordinó la respuesta por encargo de la empresa. Felipe Rau intervino como gerente general de la mina. | Anglo American, [plan del día 12, punto 1](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-12), [nombramiento de Rau](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-06-19) y [exposición del día 14](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-14). Senado, [asistentes a la sesión del 14 de diciembre](https://www.senado.cl/actividad-legislativa/comisiones/193/23279). |

La SMA registró tres cargos contra la sociedad en el [expediente D-310-2026](https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797), en curso al cierre de esta revisión. La [respuesta de la compañía del 17 de diciembre](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-17) discrepa sobre la oportunidad y completitud del reporte. El [anuncio de cese del 21](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-21) es una declaración de la empresa. La calidad posterior del agua requiere muestras posteriores al cese.

### Imágenes de la cronología

- [Campamento minero en Los Bronces](https://commons.wikimedia.org/wiki/File:Campamento_minero.JPG), ErwinWoenckhaus, 12 de abril de 2014, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La versión WebP se redimensionó y el encuadre se adapta en pantalla. La adaptación conserva la licencia. La fotografía es anterior a la emergencia.
- Los [créditos y enlaces de los retratos de referencia](../src/company.ts) remiten a Enel Chile, TIMining, Minería y Futuro, Consejo Minero y Anglo American. No se identificó una licencia abierta para redistribuir esas fotos. Se muestran desde sus respectivos sitios al seleccionar un hito, sin enviar la URL de la página como referente. Si el servidor de origen deja de servir la imagen se mantienen las iniciales y el enlace a la ficha. Los cargos se verificaron en los documentos fechados de la tabla.
- Los retratos de [Tony Trahar, memoria de 2001, página PDF 6](https://www.sharedata.co.za/Data/000238/pdfs/ANGLO_areview_01.pdf#page=6) y [Lorenzo Menéndez, reporte de 2007, página PDF 68, primero de izquierda a derecha en la foto indicada](https://chile.angloamerican.com/~/media/Files/A/Anglo-American-Group-v9/Chile/medios/reportes/chile-sd-report-2007-sp.pdf#page=68) se consultan en sus publicaciones originales. Para Carla Carreño se conserva únicamente la referencia documental.

## Aportes ciudadanos

El 22 de diciembre se revisó el [artículo de Javier Zúñiga Tapia](https://revistas.academia.cl/index.php/esp/article/view/1116/1234) sobre el conflicto entre Anglo American y Codelco de 2011 y 2012. El número 16 de la Revista de Geografía Espacios corresponde a 2018. La [ficha bibliográfica](https://revistas.academia.cl/index.php/esp/article/view/1116) registra la publicación en línea del 8 de febrero de 2019, volumen 8, páginas 179–211, DOI 10.25074/07197209.16.1116.

La nota resume el mensaje del autor al compartir su investigación. La interpretación histórica se atribuye a Zúñiga. Los porcentajes corresponden al reparto de Anglo American Sur anunciado en el [comunicado conjunto del 23 de agosto de 2012, página 1](https://www.codelco.com/prontus_codelco/site/docs/20111110/20111110104055/01comunicado_aac_230812.pdf). El 29,5 % corresponde a la sociedad conjunta de Codelco y Mitsui. Este material se publica como antecedente histórico y queda fuera de las series de calidad del agua.

## Reporte Mapocho · 23 de diciembre de 2026

El [estado del día de Gob.cl](https://www.gob.cl/reportemapocho/) cambia en la misma dirección. El [registro del corte](../public/data/reporte-mapocho.json) conserva las horas de los datos y de las consultas por separado, en hora de Santiago. La huella SHA-256 se calcula sobre el texto visible de la sección `estado` en UTF-8, uniendo los fragmentos de texto con espacios y normalizando los espacios en blanco. La primera consulta fue a las 16:12:04. Las horas que indica el portal no necesariamente corresponden a la toma de una muestra.

- **San Enrique.** Gob.cl atribuye a la SISS 0,90 mg/L de manganeso en agua cruda del río a las 09:00. El [comunicado del Gobierno](https://www.gob.cl/noticias/actualizacion-los-bronces-autoridades-impulsan-acciones-legales/), consultado a las 16:12:13, respalda por separado los 0,95 mg/L de las 07:00. El portal cita 0,6 mg/L para esta captación. No se aplica a riego ni a la red de agua potable. Quedan sin informar fracción, método e identificador. Las lecturas no se asignan a Los Almendros ni a las series certificadas de la SMA o la DGA.
- **Estero San Francisco.** A las 06:00 la empresa informó que no veía descarga. La verificación de la SMA estaba pendiente. Se conserva la discrepancia del 21 de diciembre sobre la continuidad de la descarga.
- **Riego.** El balance de la DGA a las 10:00 registra 19 de 19 bocatomas cerradas y 14 campañas. El recuento no equivale al número de informes con datos de laboratorio incorporados al tablero.
- **Red de agua potable.** Gob.cl atribuye a la SISS un total de 2.402 análisis sin incumplimientos. No informa una hora en ese apartado. Se publica como balance agregado, sin crear filas en la serie de agua potable.
