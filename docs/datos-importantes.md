# Datos importantes

Revisión editorial del 26 de diciembre de 2026, hora de Chile continental.

La sección reúne 20 hallazgos de diez ríos. Se puede entrar desde **Más → Datos importantes**, avanzar con las flechas o saltar por titular. El selector de río abre el primer hallazgo de esa cuenca. **Cómo lo verificamos y fuentes** muestra el cálculo, la página de cada documento y, cuando corresponde, las filas descargables.

## Compartir un hallazgo

**Compartir** prepara una lámina de 1080 × 1350 píxeles en el tema elegido. **Guardar imagen** descarga el mismo PNG de la vista previa. **Compartir en otra app** envía la imagen cuando el dispositivo lo permite. En los demás casos se puede enviar el texto breve y el enlace. **Copiar enlace** conserva el hallazgo y, si estaban abiertos, sus documentos o su tabla.

<img src="imagenes/datos-importantes-aviso-los-bronces.png" width="300" alt="Los Bronces. La SMA cuestionó un atraso de 20 h 46 min. La empresa sostiene que cumplió el plazo." /> <img src="imagenes/datos-importantes-cobre-maipo.png" width="300" alt="Cobre total en M3 del Maipo. La PUCV midió 0,764 mg/L y la UPLA 0,098 mg/L. La referencia de riego es 0,20 mg/L. Son datos preliminares." />

Cada [lámina](../src/datos/lamina.ts) muestra una comparación, un recuento o una secuencia de hechos. Las barras parten de cero y la línea discontinua señala el límite. Las flechas indican si la cifra subió o bajó. Cada gota representa una toma. El río dibujado en la comparación del Maipo identifica el punto común de los dos laboratorios y es simbólico.

La imagen lleva **alertasanitaria.cl** una sola vez, junto al logo. Al pie se indica la fuente y, si corresponde, la vista elegida. El enlace conserva la dirección completa. La miniatura horizontal identifica la sección completa. Para renovarla, ejecuta `npm run cards -- datos-importantes`.

## Qué se revisó

La base de esta revisión es la edición pública de `main` en `0f8573464dd19f4530b3421297c98a976e400e16`. La consulta a la SMA registrada por esa edición fue el 25 de diciembre a las 15:18:37. Esa hora es distinta de las horas de toma y de la fecha de esta revisión.

Se reconstruyó la edición en una base PostgreSQL temporal a partir del catálogo de ese commit, el histórico, el CSV y el comprobante de publicación. La lectura de vuelta coincidió con la edición `20bcc4ae300573f4eaef72baf72cb7bf222bcb0305ae29cac0d57f61c5a81c22`. El análisis cubre el material público y los originales que se pudieron cotejar. No se consultó el índice privado del servidor durante esta revisión.

| Conjunto revisado | Cobertura del corte |
| --- | --- |
| Resultados del explorador | 4.980 resultados en 17 estudios. En 909 se informó una cota y 50 no tenían hora. |
| Registros regionales | 3.024 filas de nueve ríos además del Mapocho. Las doce mediciones del Maipo de la PUCV aparecen también en el explorador. |
| Hitos | 43 del caso Mapocho y 145 de las demás cuencas. |
| Noticias | 49 registros nacionales del catálogo principal y 69 referencias regionales. Una noticia puede referirse a más de un río. |

El [cotejo de la SISS](mediciones-rios.md#aguas-cordillera) agregó 26 resultados de la red de agua potable en la edición del 25 y otros 21 en la del 26. La [lectura del 26 en San Enrique](fuentes.md#riego-y-captaciones) corresponde a agua cruda y se registra por separado. Se conserva aquí el recuento de la edición usada en el análisis.

Los totales de filas no equivalen a muestras únicas. Se buscaron diferencias en ubicación, fecha, unidad, fracción, signo, duración y recuento. Para elegir los casos se dio prioridad a documentos que permiten seguir el hecho desde la primera versión hasta la aclaración o decisión posterior. El orden de las fichas es editorial y no indica qué río es más peligroso.

La [ficha del cobre en M3](https://alertasanitaria.cl/datos-importantes?hallazgo=cobre-maipo) incorpora el [informe preliminar de la PUCV](https://www.biobiochile.cl/static/documentos/2026/12/rio-maipo.pdf) cotejado el 26. La [tabla descargable](https://alertasanitaria.cl/datos-importantes?hallazgo=cobre-maipo&vista=tabla) reúne seis filas con dos resultados por fila. Las [doce mediciones del río](mediciones-rios.md#campaña-universitaria-del-20-de-diciembre) conservan su fecha y laboratorio. Se excluyen los datos del pozo.

## Cómo interpretar los antecedentes

- **Fallo judicial.** En el Cruces, la [Corte Suprema, considerando 33](https://3ta.cl/wp-content/uploads/2022/12/R-64-2018-Sentencia-casacion-C.Suprema.pdf#page=48) confirmó el ocultamiento de un derrame. En otra causa, el [Tercer Tribunal Ambiental, considerandos 105–106](https://3ta.cl/wp-content/uploads/2024/07/D_41_2018_sentencia.pdf#page=84) rechazó la demanda porque no se acreditó que la descarga causara la muerte de peces. La ficha mantiene ambos resultados juntos.
- **Cargo en trámite.** Para Los Bronces se comparó el [reporte N.º 1105842, página 21](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=21) con el [plazo que aplicó la SMA, páginas 42–43](https://snifa.sma.gob.cl/General/Descargar/2060100101657#page=42) y la [respuesta de Anglo American del 17 de diciembre](https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-17). La autoridad distingue dos incidentes. La empresa sostuvo que complementó la información de la emergencia inicial. El atraso de 20 horas y 46 minutos se calculó respecto del plazo que aplicó la SMA al segundo incidente.
- **Rectificación y diferencia de cálculo.** En las [minutas de ACHIPIA](https://www.achipia.gob.cl/evaluacion-de-riesgos-durante-la-crisis-de-los-bronces/) se revisaron las campañas por hora de toma. La [minuta 14, página 19](https://www.achipia.gob.cl/wp-content/uploads/2026/12/Minuta-Tecnica-N%C2%B014_-seguimiento-de-los-riesgos-agronomicos-y-de-inocuidad-evento-Los-Bronces.pdf#page=19) rectificó el recuento de canales por sulfato. Los intervalos del cobre disuelto y los máximos de cadmio son cálculos propios sobre las tablas de las minutas 12, 13 y 14. La discrepancia no demuestra una intención de engañar.
- **Límites de uso.** La [tabla 1 de la NCh 1333](https://radiojgm.uchile.cl/wp-content/uploads/2021/12/NCh1333-1978_Mod-1987.pdf#page=8) da las referencias generales de riego. Los resultados del río, de una descarga industrial, de un canal, de la captación y de la red potable se evalúan por separado. Se conservan el signo «<» y las diferencias entre la hora de la planilla y la del acta. Véanse los [criterios de riego](referencias-riego.md) y las [notas sobre las fuentes](fuentes.md).

## Repetir el cotejo

El [catálogo de hallazgos](../src/datos/hallazgos.ts) se prepara al generar la página. Los cruces usan ventanas fijas. Un anexo nuevo no desplaza las fechas del cálculo. Si faltan las dos jornadas o los resultados necesarios para un cruce, la página conserva los demás casos. Las fichas documentales tienen una fecha explícita de revisión. Ante una rectificación hay que conservar la referencia anterior y explicar el cambio.

El [cotejo de molibdeno](../src/datos/molibdeno.json) conserva solo las doce estaciones adicionales de las tablas 7 a 9 de los reportes del [20](https://snifa.sma.gob.cl/General/Descargar/2071200009400) y [21 de diciembre](https://snifa.sma.gob.cl/General/Descargar/2071200009411). La tabla 6 se toma del histórico de cinco puntos. Los doce puntos extra se usan en esta comparación y no se añaden a la serie del recolector. El laboratorio identificó dos servicios distintos. Los valores de un día se emparejaron con el otro por punto y se revisaron los identificadores de las muestras, sus coordenadas y los certificados. Una cota inferior a un valor cuantificado permite establecer el sentido del cambio, pero no su porcentaje exacto.

Con los anexos originales en el directorio indicado por `SNIFA_ARCHIVES`, se puede repetir la verificación sin modificar el histórico.

```sh
node --test tests/datos-importantes.test.mjs tests/laminas.test.mjs
SNIFA_INTEGRATION=1 .venv/bin/python -m unittest tests.test_datos_importantes tests.test_worker.Official
```

Para revisar el Loa, el [verificador de fuentes regionales](../scripts/check-river-sources.py) contrasta las filas con el archivo nacional de la DGA. El filtro de esta ficha es el año de muestreo 2025, río Loa, código 8041, arsénico total en mg/L. El [registro de mediciones regionales](mediciones-rios.md) detalla el tratamiento de filas discrepantes del Cruces.
