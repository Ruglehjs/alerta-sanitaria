# Bibliografía ciudadana del Mapocho y el Maipo

El [aporte original](https://drive.google.com/file/d/1tscd-vfIpuCBSw4kQHxpJp216G_JJ5wS/view) reúne 35 referencias. Sirve para encontrar estudios, guías y antecedentes sobre las dos cuencas. También incluye ejemplos de otros países. La bibliografía por sí sola no permite determinar si hoy el agua o los alimentos son seguros.

El PDF lleva fecha **23 de diciembre de 2026**. No identifica a quien hizo la recopilación. Alerta Sanitaria consultó los enlaces el **26 de diciembre de 2026**, hora de Chile, y preparó las síntesis. La fecha de la recopilación, la fecha de cada obra y el período que estudia pueden ser distintos.

## Cómo leer el aporte

En **Más → Aportes ciudadanos → Ver bibliografía** puedes elegir un tema o ir directo a una lectura. La primera vista muestra el lugar, la fecha, qué se estudió y hasta dónde llega la evidencia. Usa los botones para pasar de una lectura a otra. Desde el Maipo se abre primero una referencia de esa cuenca.

- **Fuente y autoría** identifica el documento, sus autores, el lugar de la cita y la página del aporte. Incluye el enlace recibido y las alternativas que se pudieron verificar.
- **Buscar en las 35 referencias** permite buscar por tema, autor, lugar, título o identificador. Se puede buscar con o sin tildes.
- **Revisión y descarga (CSV)** explica la revisión y permite descargar el catálogo. El CSV incluye 35 filas de datos. La ficha y el PDF de la referencia 32 se conservan en dos columnas de la misma fila.
- **Compartir** conserva la referencia y la vista elegida en el enlace. La imagen indica la lectura, el material consultado, su alcance y la atribución.

[Vista en teléfono](imagenes/bibliografia-movil.png) · [Vista en escritorio](imagenes/bibliografia.png)

## Qué se pudo consultar

Dos lectores de PDF coincidieron en los 36 destinos de las tres páginas. La posición de cada enlace se cotejó con el número impreso. Las páginas 1, 2 y 3 tienen 11, 11 y 13 referencias, respectivamente. Los 36 enlaces provienen de 22 dominios. La referencia 32 apunta tanto a la ficha de una universidad como a una versión en PDF con el mismo título y los mismos cuatro autores.

| Material disponible | Referencias | Criterio de lectura |
| --- | ---: | --- |
| Textos de artículos, informes y otros documentos | 15 | Se señala el apartado o la página que se consultó. |
| Notas universitarias | 2 | Las declaraciones y anuncios se atribuyen a la universidad. |
| Página institucional | 1 | Se distingue la información de la institución de la fecha de un estudio. |
| Guía de riego | 1 | Se conserva el uso para el que se elaboró la guía. |
| Resúmenes | 14 | La síntesis se ciñe al resumen disponible. |
| Fichas bibliográficas | 2 | En las lecturas 7 y 13 solo se identifica el tema. Queda pendiente revisar los textos. |

Se contrastaron el título, la autoría, la fecha y los identificadores disponibles en editoriales, repositorios institucionales y catálogos bibliográficos. Cuando el enlace original no entregó el texto, se dejó constancia del material alternativo. Esta revisión sigue la selección enviada por la comunidad. No pretende cubrir toda la literatura científica.

## Material complementario

Tres fichas tienen un anexo adicional en **Fuente y autoría**. Sus enlaces también están en el CSV. Cada anexo pertenece a la obra citada.

- **9.** El ZIP del Ministerio del Medio Ambiente incluye dos archivos KMZ. Los dos lectores de la cartografía coincidieron en las 30 estaciones y los 40 tramos. Es un recuento de elementos del mapa. Estos archivos no permiten confirmar fechas de muestreo ni la vigencia de una estación.
- **16.** El anexo en Word contiene dos tablas y tres figuras.
- **25.** El material suplementario en PDF tiene 12 páginas.

Los dos últimos anexos se recuperaron del archivo abierto de PubMed Central. Se cotejaron el DOI del artículo, la versión del registro, el nombre de cada suplemento en el XML y el tamaño del archivo en el inventario del repositorio.

## Dudas y discrepancias que se conservaron

- **1.** El impreso incluye cuatro firmas y la ficha del repositorio registra tres. La lectura indica esa diferencia.
- **3 y 6.** La tesis y el artículo describen sedimentos del Mapocho en 2001 y 2002. Podrían compartir muestras. El recuento de referencias no indica cuántas campañas independientes hubo.
- **9 y 10.** Se encontraron antecedentes ya registrados en Fuentes y en Riego y alimentos. Las fichas enlazan a esas secciones y conservan su historial.
- **10 y 11.** Las notas de la Universidad de Chile se publicaron el 22 de diciembre de 2026. Esa fecha no acredita una toma de muestra ni una verificación de la autoridad.
- **18.** Se conservan los dos años que figuran en los registros, 2011 y 2012.
- **24.** El año del incidente estudiado, 2014, no se usó como fecha de publicación. La portada consultada carece de fecha.
- **26.** Se identificó el DOI del encabezado del artículo y se descartó un identificador de su bibliografía.
- **35.** La publicación imprime dos DOI. Los registros coinciden en título y páginas y presentan una diferencia de autoría. Se conserva una sola referencia con ambos identificadores.

El catálogo distingue río, sedimentos, agua de riego, suelos, alimentos y agua de consumo. Tampoco extrapola resultados de otros países a las cuencas chilenas. Las transcripciones automáticas y las posibles cifras permanecen pendientes de cotejo con la fuente. Ninguna pasó a las series de mediciones, la cronología o las alertas.

## Mantenimiento

El [catálogo editorial](../src/aportes/lecturas.json) conserva la numeración del aporte. El [lector](../src/aportes/referencias.ts) resuelve el río, la lectura, el índice, el enlace compartido y el CSV. La ruta base es `/aportes-ciudadanos?aporte=bibliografia`. Se puede añadir `&rio=maipo`, `&referencia=32` y una de las vistas `&vista=fuentes`, `&vista=indice` o `&vista=metodo`.

Antes de cambiar una ficha, revisa el original, la versión vigente de `main` y la edición pública. Documenta diferencias y conserva los enlaces históricos. Las copias de trabajo, los textos extraídos y el registro de consultas se mantienen fuera del repositorio, en el servidor Linux.

Las [pruebas del catálogo](../tests/bibliografia.test.mjs) cubren la numeración, el acceso a las fuentes, las rutas y el CSV. Las [pruebas de navegación](../tests/bibliografia-browser.mjs) comprueban la selección, el teclado, los temas, la vuelta con Atrás y las descargas. Para generar las capturas se usa `npm run docs:images` sobre la compilación local.
