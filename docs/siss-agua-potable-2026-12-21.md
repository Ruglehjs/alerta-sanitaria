# Agua potable: expediente SISS del 21 de diciembre de 2026

Fuente primaria: [comunicado SISS](https://www.siss.gob.cl/589/w3-article-24075.html), [XLSX directo](https://www.siss.gob.cl/589/articles-24075_Tabla.xlsx?ts=1797889586), [gráficos](https://www.siss.gob.cl/589/articles-24075_grafico.pdf?ts=1797889915). La descarga directa con curl devuelve un XLSX válido. SHA-256: 97308a359f036eef086a1035a6b99e62f9021cbf343225e249639af580713911. La SISS describe controles de la sanitaria ejecutados por laboratorios acreditados y revisados por la SISS; no denominar todos los muestreos como efectuados por la SISS ni como independientes de la empresa.

La pestaña Detalle contiene 2.063 resultados de parámetros asociados a 541 identificadores de muestra, del 1 de noviembre al 20 de diciembre de 2026, en Las Condes, Vitacura y Lo Barnechea. No son 2.063 muestras ni representan cada hogar de Santiago. Nota de corte del XLSX: para el 20 de diciembre solo contiene parámetros de terreno; los resultados de laboratorio de esa fecha estaban pendientes. No marcar las mediciones de metales como actualizadas al día 20 solo porque existen filas de otros parámetros.

| Metal (total) | Resultados | Máximo numérico reportado (mg/L) | Valor normado de referencia que muestra el XLSX (mg/L) |
|---|---:|---:|---:|
| Manganeso | 233 (232 con signo <) | 0,078 | 0,10 |
| Arsénico | 219 | 0,00752 | 0,01 |
| Cobre | 170 | 0,147 | 2 |

Máximos validados desde Detalle y columnas C/D del Resumen. No copiar G/H del Resumen para Mn: allí aparecen valores en orden incoherente y cero no sustituye un resultado censurado. Preservar signo <, valor y método si está disponible; nunca imputar cero, ni sumar o comparar con mg/L del río sin explicar matriz y norma. Tampoco interpretar la turbiedad de una sola muestra con el umbral de promedio mensual: no es el mismo indicador. Si se incorporan filas, omitir direcciones y mantener únicamente zona/comuna, fecha, parámetro, unidad, valor, calificador y procedencia. Mantener dataset separado de agua cruda. Si solo se incorpora el resumen, no ofrecerlo como nueva serie histórica ni como medición instantánea.

Riego/captación: [DGA, cierre de bocatomas del 19 de diciembre, Res. Ex. DGA RMS 2425](https://dga.mop.gob.cl/dga-ordena-el-cierre-de-bocatomas-del-rio-san-francisco-y-de-cauces-canales-o-sistemas-que-reciben-sus-aportes/). Contexto de captaciones en San Francisco y sistemas que reciben sus aportes, no resultado de alimentos, no alerta para toda la red de agua potable ni evidencia de qué hortalizas fueron regadas.
