# Calidad del agua · Cotejo del tablero Minsal/DEIS del 29 de diciembre de 2026

El [tablero del Minsal](https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html) queda como [consulta histórica separada](https://alertasanitaria.cl/fuentes?seccion=consulta-historica-del-minsal-y-la-dga). La edición comparada de Alerta Sanitaria, `10ab016`, tiene 6.039 lecturas. El cotejo no agrega filas, mueve fechas ni corrige valores de laboratorio.

El [Minsal presentó el tablero el 29](https://www.minsal.cl/minsal-habilita-plataforma-de-datos-intersectoriales-estandarizados-con-la-calidad-del-agua-del-rio-mapocho/). Consulta del 29 a las 20:11 h de Chile. El tablero califica los datos como preliminares. Estandariza nombres y generaliza algunas ubicaciones. El identificador público de muestra se repite por parámetro y fracción. El [CSV de 18 columnas](https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html#descargas) no incluye hora de toma, laboratorio, método ni certificado.

## Qué cubre el corte

Hay 255.002 resultados en todo el histórico. Desde el corte inclusivo del 25 de noviembre hay 2.555. La primera toma de ese período es del 26. Contamos cada muestra y cada punto dentro de su institución. Los 81 pares institución y punto pueden incluir lugares físicos comunes.

| Origen | Fechas de toma de 2026 | Resultados | Muestras | Puntos | Cuantificados | Con «&lt;» |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| DGA | 26 nov a 22 dic | 1.614 | 46 | 29 | 1.222 | 392 |
| Seremis de Salud | 27 nov a 27 dic | 941 | 93 | 52 | 592 | 349 |
| Conjunto | 26 nov a 27 dic | 2.555 | 139 | 81 | 1.814 | 741 |

Las seremis registran 623 resultados en la Región Metropolitana y 318 en Valparaíso. De esos 941, el tablero clasifica 502 como agua superficial o de riego, 430 como potable y 9 como agua de mar. La DGA clasifica sus 1.614 resultados en el primer grupo. La etiqueta conjunta no autoriza a tratar un río y un canal como el mismo punto.

## Qué se pudo contrastar

Dos cotejos independientes revisaron las cifras y los signos. Los índices de `R` parten de cero y solo sirven para esta versión del HTML. Las horas y los números de muestra de la DGA proceden de los informes.

**Río Mapocho en Los Almendros, 17 de diciembre.** La turbiedad sigue en revisión. El [informe 423/26, p. 1](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20423-26.pdf#page=1) emitido el 22 y el [índice de laboratorio](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json) indican 8.646,0 NTU a las 11:05 h, muestra 1, BNA 05722002-3. El tablero indica 86,46 NTU para DGA-M14991, DGA-P082, `R[254397]`. La diferencia es de un factor de 100. Coinciden las otras diez cifras de esa fila, pero en los documentos consultados no hay una rectificación expresa ni un vínculo certificado entre ambas claves. La [ficha](https://alertasanitaria.cl/mediciones?estudio=laboratorio&punto=RM-LA&parametro=turb&fecha=2026-12-17&hora=11%3A05) conserva la cifra del informe con una advertencia. Se necesita la aclaración del laboratorio antes de modificarla.

**Río Maipo, 22 de diciembre.** El [preliminar 433/26, pp. 1 a 4](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20433-26.pdf#page=1), emitido el 28, ya está incluido en el [cotejo de las 18 muestras](cotejo-dga-2026-12-29.md). Los 62 resultados publicados coinciden numéricamente con el tablero. Hay 20 con «&lt;». La [tabla de manganeso, p. 3](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20433-26.pdf#page=3) distingue ambas fracciones.

| Punto y muestra según el PDF | Claves públicas del tablero | Filas de Mn disuelto y total | Disuelto (mg/L) | Total (mg/L) |
| --- | --- | --- | ---: | ---: |
| Cabimbao, 1, 10:55 h | DGA-M15007 y DGA-P184 | 254954 y 254955 | 0,454 | 0,864 |
| Puente Lo Gallardo, 2, 12:20 h | DGA-M15008 y DGA-P358 | 254986 y 254987 | 0,484 | 0,855 |

La coincidencia numérica no prueba identidad de muestra. El tablero omite la condición de 25 °C del pH y la conductividad, y rotula como totales cuatro iones mayores. Tampoco se transfiere una referencia entre fracciones. Las dos alcalinidades (124 y 117) siguen excluidas. El tablero indica mg/L de CaCO₃, pero el PDF deja vacía la unidad en la página 1.

**Santo Domingo, 24 de diciembre.** La SEREMI informa manganeso sin especificar la fracción en ambos casos. En agua de riego de un predio privado registra 0,66 mg/L sin referencia en el tablero (VAL-M020, VAL-P13, `R[882]`). A la salida de la planta de agua potable registra &lt;0,02 mg/L (VAL-M019, VAL-P14, `R[867]`). El límite analítico es 0,02 mg/L. El tablero indica por separado 0,1 mg/L como máximo del DS 735. No se sustituye la cota por un valor exacto ni se concluye sobre la red o la comuna.

Para vincular registros faltan el informe o anexo original y una correspondencia entre claves. Revisar institución, lugar, matriz, fecha y hora, laboratorio, muestra, parámetro, fracción, método, unidad, signo y límites de detección y cuantificación. Conservar las réplicas. Un registro sin correspondencia queda pendiente.

## Seguimiento en Linux

El [recolector del tablero](../worker/deis.py) reutiliza el turno de la SMA de las 03:17, 09:17, 15:17 y 21:17 h de Chile. Comprueba el corte, los campos, las claves de muestra, los signos y la coherencia de los recuentos. Conserva el HTML cuando cambia su huella. En Fuentes se muestra la última consulta válida, las cantidades y las fechas de toma por institución. El cotejo del 29 sigue disponible como antecedente.

Si DEIS no responde, cambia de formato o retroceden los recuentos totales o las fechas, se mantiene la última consulta válida. El registro del servicio distingue `deis_checked`, `deis_deferred` y `deis_review_required`. Los cambios de mediciones y las discrepancias siguen sujetos a cotejo independiente. El resumen no se agrega al CSV ni al catálogo.

Si la SMA no está disponible, el servicio registra `snifa_deferred`, revisa DEIS y aplaza la publicación. Se conserva la hora pública de la SMA. La próxima publicación válida usa el resumen disponible. Una entrega de código reutiliza los datos ya revisados y conserva sus horas.

## Otros originales y reproducción

La [nota de la DGA del 29](https://dga.mop.gob.cl/datos-publicos-de-monitoreos-de-calidad-de-aguas-de-la-dga-permiten-comparar-niveles-actuales-e-historicos-de-rio-mapocho/) enlaza el [visor histórico](https://snia.mop.gob.cl/calidad-de-las-aguas/). Los [informes de laboratorio](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/) permiten revisar la muestra original. La [resolución 2469, página 2, puntos 1 y 2](https://dga.mop.gob.cl/uploads/sites/13/2026/12/Copia-de-res-ex-2469.pdf#page=2) deja sin efecto la orden 2425 desde el 25 de diciembre. Su vigencia no determina la hora de apertura física de cada compuerta.

Conservar fuera del repositorio el HTML obtenido del tablero. El [verificador local](../scripts/cotejo_deis.py) lee el JSON embebido sin ejecutar JavaScript y contrasta las dos estaciones del 433/26 y la turbiedad del 423/26. La página puede cambiar en la misma dirección. Para repetir este corte, comprobar la huella SHA-256 `d1ecb704c08b1a6e413248b7ef03909a38e087c8ce457428e658744b0543f232`. Las huellas de los PDF están en los datos de [423/26](../src/explorer/data/laboratorio-mapocho-2026.json) y [433/26](../public/data/dga-2026-12-29.json).

```sh
python3 scripts/cotejo_deis.py /ruta/al/tablero.html
python3 -m unittest discover -s tests -p test_deis.py
```
