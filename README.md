# Alerta Sanitaria · Río Mapocho

**Investigación ciudadana independiente sobre la cuenca del Mapocho, en Santiago de Chile.** Reunimos las mediciones del río y los documentos del caso Los Bronces para que cualquier persona pueda seguir los cambios en el agua, reconstruir qué ocurrió y comprobar las fuentes.

[**Explorar el tablero**](https://alertasanitaria.cl/) · [**Ver la cronología**](https://alertasanitaria.cl/cronologia) · [Descargar CSV](https://alertasanitaria.cl/data/mediciones.csv) · [Compartir una fuente](https://alertasanitaria.cl/contacto)

[![Portada del tablero ciudadano con una fotografía del río Mapocho en Santiago](docs/imagenes/mapocho.png)](https://alertasanitaria.cl/)

*Las capturas corresponden al 21 y 22 de diciembre de 2026, hora de Santiago. El [sitio](https://alertasanitaria.cl/) indica cuándo se consultó el expediente por última vez.*

## Cronología de Los Bronces y el Mapocho

La [cronología interactiva](https://alertasanitaria.cl/cronologia) reúne **19 hitos entre 2000 y 2026**. La lista comienza con el más reciente. El recorrido por gobierno incluye los cargos de la SMA de 2024, la fiscalización de la DGA de 2025 y las medidas de 2026. Selecciona una fecha para leer qué se documentó, qué queda por aclarar y consultar el documento original.

[![Hitos del caso del más reciente al más antiguo y mapa de la cuenca alta. El hito del 25 de noviembre de 2026 está asociado a Pérez Caldera 2.](docs/imagenes/cronologia.png)](https://alertasanitaria.cl/cronologia)

El mapa ubica lugares mencionados en los documentos. Las líneas representan los cauces sin simular el recorrido de una descarga. En [Noticias](https://alertasanitaria.cl/noticias) puedes filtrar por comunicados oficiales, prensa y declaraciones de la empresa.

## Qué se midió en el río

En [Mediciones](https://alertasanitaria.cl/mediciones) puedes comparar **cinco estaciones** del Mapocho, el San Francisco y el estero Yerba Loca. La serie incluye manganeso total y disuelto, cobre, cadmio, arsénico, hierro y molibdeno. Selecciona una fecha y un parámetro para ver su evolución. En la vista de tabla puedes abrir la ficha de cada muestra con la hora, el método, la fila de la planilla y el certificado correspondiente.

[![Serie de manganeso total en Los Almendros del 14 al 20 de diciembre de 2026 y resultados de los siete parámetros de la última muestra de ese período.](docs/imagenes/mediciones.png)](https://alertasanitaria.cl/mediciones)

**Cómo comprobar una cifra.** En el [CSV de esta edición](public/data/mediciones.csv), busca la muestra `72604-1/2026.0` de Los Almendros (`RM-LA`). El registro de manganeso total del 20 de diciembre apunta a la fila 211 de la hoja `DatosMonitoreo`. Puedes contrastarlo con el anexo 2 del [expediente MP-016-2026 de la SMA](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536).

- La fecha de muestreo indica cuándo se tomó el agua. La fecha de publicación indica cuándo apareció el informe en el expediente.
- El signo `<` indica un resultado inferior al límite de cuantificación. Conservamos ese límite y dejamos los datos ausentes sin rellenar.
- La referencia de riego se usa para comparar determinados parámetros de agua superficial. **Una muestra del río no determina si el agua de una vivienda es potable o si un alimento es seguro.**

## El río y tu comuna

En [Mi zona](https://alertasanitaria.cl/zona) puedes ubicar estaciones y consultar qué empresas sanitarias operan en tu comuna. La cercanía a una estación o a un tranque no demuestra una conexión con la red de agua potable.

[![Mapa de estaciones en la cuenca y distancias desde un punto de referencia de la comuna de Santiago.](docs/imagenes/estaciones.png)](https://alertasanitaria.cl/zona)

Los [controles de agua potable](https://alertasanitaria.cl/potable) y los antecedentes sobre [riego y alimentos](https://alertasanitaria.cl/alimentos) se presentan por separado, con sus propias fuentes y fechas.

## Datos para investigar

Anglo American entregó los informes de la serie diaria a la Superintendencia del Medio Ambiente (SMA), que publicó el expediente. El equipo contrasta las planillas con los certificados de laboratorio y documenta las discrepancias en el [registro de fuentes](docs/fuentes.md).

| Recurso | Qué contiene |
| --- | --- |
| [Serie publicada en CSV](https://alertasanitaria.cl/data/mediciones.csv) | Una fila por parámetro, estación y muestra, con unidades, límites y enlace al anexo. |
| [Mediciones en JSON](https://alertasanitaria.cl/data/snapshot.json) · [Esquema](public/data/schema.json) | Resultados agrupados por fecha y estación para reproducir análisis. |
| [Laboratorio Ambiental de la DGA](https://alertasanitaria.cl/mediciones#dga) · [JSON](https://alertasanitaria.cl/data/dga.json) | 25 muestras de ríos, esteros y canales con enlace al informe correspondiente. |
| [Lo Barnechea](https://alertasanitaria.cl/mediciones#lo-barnechea) · [JSON](https://alertasanitaria.cl/data/lo-barnechea.json) | Ocho metales y pH del 26 de noviembre y tres concentraciones de manganeso y cobre del 1 de diciembre. |
| [Revisión de la serie](https://alertasanitaria.cl/data/revision.json) | Fecha de consulta y versión para identificar la descarga utilizada. |
| [Agua potable](docs/fuentes.md#agua-potable--22-de-diciembre) | Cobertura, fechas y límites de los controles revisados por la SISS en tres comunas. |
| [Agua de riego](https://alertasanitaria.cl/alimentos) · [JSON](https://alertasanitaria.cl/data/riego.json) | Dos tomas en cada uno de cuatro canales del Mapocho el 21 de diciembre. [Método y fuentes](docs/fuentes.md#agua-de-riego-del-21-de-diciembre-de-2026). |

## Cómo aportar

En [Aportes ciudadanos](https://alertasanitaria.cl/aportes-ciudadanos) reunimos lecturas compartidas por la comunidad. El historiador Javier Zúñiga Tapia aporta su estudio sobre el conflicto de 2011 y 2012 entre Codelco y Anglo American por la propiedad de Anglo American Sur.

Si encontraste un error o un documento nuevo, [envíanos la fuente](https://alertasanitaria.cl/contacto). Indica quién la publicó, la fecha y la página o fila donde aparece el dato. Evita compartir domicilios, datos médicos o información privada.

También puedes [proponer una corrección o mejora en GitHub](CONTRIBUTING.md). Son bienvenidos los aportes de periodismo, análisis de datos, cartografía, accesibilidad y programación.

Para ajustar la paleta de la interfaz, consulta [cómo cambiar los colores](docs/interfaz.md#cambiar-los-colores).

## Licencia y créditos

El código propio se distribuye bajo la [licencia MIT](LICENSE). Los datos, documentos, fotografías y mapas de terceros conservan sus condiciones de uso. Consulta las [fuentes y atribuciones](docs/fuentes.md).

[Fotografía del Mapocho](https://commons.wikimedia.org/wiki/File:Gran_Torre_Santiago_(39693576311).jpg) de Deensel, con encuadre adaptado ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)). Cartografía y trazados de [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), MINVU y otras fuentes indicadas en el mapa.
