# Seguimiento del derrame por la DGA · 29 de diciembre de 2026

En [Los Almendros](https://alertasanitaria.cl/mediciones?estudio=dga&punto=RM-LA&parametro=mn&fecha=2026-12-22&hora=14%3A28), la DGA informó **1,370 mg/L de manganeso total** en agua del río Mapocho el 22 de diciembre a las 14:28 h. Supera la referencia general de 0,20 mg/L para riego. La misma muestra dio **1,350 mg/L de manganeso disuelto**. Son fracciones distintas. Esta toma no determina la calidad del agua potable ni el estado actual del punto.

El [índice del Laboratorio Ambiental](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/datos/informes.json) generado el 29 a las 18:32:20 h de Chile contiene 41 informes. En el [corte anterior](cotejo-2026-12-28.md) había 35. Se consultó el índice a las 19:14 h y los PDF entre las 19:14 y las 19:15 h. La DGA emitió el 428/26 el 24 de diciembre y los otros cinco el 28. La fecha de primera publicación de cada archivo queda pendiente.

## Las 18 muestras

Los seis informes son preliminares y corresponden al seguimiento del derrame. Cada enlace abre la tabla de manganeso de la página 3. La página 1 identifica punto y hora local. El método es SM 3120 B y el límite de detección es 0,007 mg/L. La [descarga con las 718 celdas](../public/data/dga-2026-12-29.json) conserva las dos fracciones, el valor original y las exclusiones por informe y muestra.

| Informe y muestra | Toma en diciembre | Punto | Mn total (mg/L) | Mn disuelto (mg/L) |
| --- | --- | --- | ---: | ---: |
| [428/26][428] M1 | 18 · 10:56 | Después del estero Colina | 0,478 | 0,283 |
| [428/26][428] M2 | 18 · 11:55 | Después del Zanjón de la Aguada | 0,436 | 0,196 |
| [428/26][428] M3 | 18 · 12:33 | El Monte | 0,427 | 0,194 |
| [432/26][432] M1 | 21 · 10:09 | MA-06, sin cauce indicado | 1,340 | 0,835 |
| [431/26][431] M1 | 21 · 12:36 | Después del estero Colina | 3,790 | 3,590 |
| [431/26][431] M2 | 21 · 14:19 | Después del Zanjón de la Aguada | 1,980 | 1,770 |
| [431/26][431] M3 | 21 · 15:10 | El Monte | 3,840 | 3,510 |
| [433/26][433] M1 | 22 · 10:55 | Maipo en Cabimbao | 0,864 | 0,454 |
| [440/26][440] M1 | 22 · 11:35 | Después del estero Colina | 0,649 | 0,495 |
| [439/26][439] M1 | 22 · 12:14 | Estero Plomito | 0,149 | 0,144 |
| [433/26][433] M2 | 22 · 12:20 | Puente Lo Gallardo | 0,855 | 0,484 |
| [439/26][439] M2 | 22 · 12:49 | Confluencia / La Disputada | 4,150 | 4,150 |
| [440/26][440] M2 | 22 · 13:17 | Después del Zanjón de la Aguada | 0,614 | 0,408 |
| [439/26][439] M3 | 22 · 13:52 | FRA NSCA OBS | 6,610 | 6,400 |
| [440/26][440] M3 | 22 · 14:23 | El Monte | 0,746 | 0,542 |
| [439/26][439] M4 | 22 · 14:28 | Mapocho en Los Almendros | 1,370 | 1,350 |
| [439/26][439] M5 | 22 · 15:09 | Mapocho en Las Hualtatas | 1,010 | 0,978 |
| [440/26][440] M4 | 22 · 15:47 | Maipo en Naltahua | 0,339 | 0,047 |

## Cómo se cotejaron

Dos revisores independientes de la integración compararon por separado los cuatro primeros informes y los dos últimos con el catálogo. Para cada PDF se verificaron todas las celdas por número de muestra, columna, signo y valor. Las [pruebas del lector](../tests/test_dga_28.py) conservan las huellas de ambos cotejos. La página 5 de cada PDF identifica el estado preliminar, la referencia y el significado de sus asteriscos. El control #20261313 se repite en cuatro PDF. La clave de cada toma incluye el número de informe y el número de muestra.

| Informe | Cuantificados | Con «&lt;» | Pendientes o suspendidos | Sin unidad |
| --- | ---: | ---: | ---: | ---: |
| 428/26 | 69 | 39 | 6 | 3 |
| 431/26 | 70 | 26 | 18 | 3 |
| 432/26 | 22 | 10 | 6 | 1 |
| 433/26 | 42 | 20 | 12 | 2 |
| 439/26 | 115 | 45 | 40 | 5 |
| 440/26 | 84 | 44 | 32 | 4 |
| **Total** | **402** | **184** | **114** | **18** |

Se incorporan 586 resultados. El signo «&lt;» se mantiene como cota con concentración exacta desconocida. Los asteriscos y las alcalinidades sin unidad quedan fuera de la serie. No se asignaron ceros a celdas pendientes.

- En el [428/26, p. 2](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20428-26.pdf#page=2), el cobre aparece al final de la tabla. En los otros cinco PDF está en la página 3. El asterisco simple del 428 significa análisis suspendido. En los otros informes señala análisis pendientes o en proceso.
- El [432/26, p. 1](https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20432-26.pdf#page=1) registra una toma del 21 que ingresó el 22. La página 5 indica muestreo externo. Falta una identificación oficial del cauce de MA-06. Se conserva el código del informe.
- En los PDF 432, 433 y 440 falta la identificación en la cabecera de la página 3. Se cotejaron el archivo completo, la foliación, las otras cuatro cabeceras y cada fila con el índice. En el 433 no hay columna de turbiedad.
- El punto FRA NSCA OBS del 439/26 pertenece a esta campaña del derrame. El estudio de la norma secundaria conserva sus propios resultados. La toma de la DGA del 22 en Los Almendros y [la toma de la empresa del 28](cotejo-2026-12-29.md) siguen en series separadas.

El [lector sin conexión](../scripts/dga_28.py) valida la huella SHA-256 del índice y la de cada documento. Para reproducir el cotejo con los originales de esta edición, se entrega primero el índice del 29 y luego los PDF en orden 428, 431, 432, 433, 439 y 440. La descarga conserva la fecha y la huella de cada consulta.

[428]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20428-26.pdf#page=3
[431]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20431-26.pdf#page=3
[432]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20432-26.pdf#page=3
[433]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20433-26.pdf#page=3
[439]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20439-26.pdf#page=3
[440]: https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20440-26.pdf#page=3
