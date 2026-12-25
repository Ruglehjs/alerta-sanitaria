# Alerta Sanitaria · Ríos de Chile

**¿Qué se midió, dónde y cuándo?** Alerta Sanitaria reúne mediciones de agua, estudios de alimentos y documentos del caso Los Bronces. Es un proyecto ciudadano independiente que sigue la cuenca del Mapocho y reúne antecedentes de otros ríos de Chile.

[**Abrir el sitio**](https://alertasanitaria.cl/) · [Ríos de Chile](https://alertasanitaria.cl/rios) · [Mediciones](https://alertasanitaria.cl/mediciones) · [Cronología](https://alertasanitaria.cl/cronologia) · [Noticias](https://alertasanitaria.cl/noticias) · [Aportes ciudadanos](https://alertasanitaria.cl/aportes-ciudadanos)

[![Portada en modo oscuro con la última muestra del río Mapocho en Los Almendros y el gráfico de siete días](docs/imagenes/mapocho.png)](https://alertasanitaria.cl/)

En la portada puedes cambiar el punto de muestreo y el parámetro. **Compartir** genera una imagen y un enlace a la selección. Las capturas del 25 de diciembre usan el último corte incluido en el repositorio. El sitio muestra la fecha de cada muestra y la hora de la última revisión.

[![Accesos ilustrados a Mediciones, Cronología y Aportes ciudadanos](docs/imagenes/accesos.png)](https://alertasanitaria.cl/)

## Cómo leer las mediciones

Una concentración puede tener significados distintos según dónde se tomó la muestra y para qué se usa el agua. Empieza por elegir la categoría que te interesa.

| Categoría | Qué puedes consultar |
| --- | --- |
| [Ríos](https://alertasanitaria.cl/mediciones) | Muestras de ríos y esteros antes de cualquier tratamiento, por estación y fecha. |
| [Captación](https://alertasanitaria.cl/mediciones?estudio=peak) | Agua cruda en San Enrique. El selector permite alternar entre máximos diarios y [lecturas puntuales](https://alertasanitaria.cl/mediciones?estudio=siss). |
| [Riego](https://alertasanitaria.cl/mediciones?estudio=anam) | Mediciones de agua en canales, con el lugar y la hora de cada toma. |
| [Agua potable](https://alertasanitaria.cl/mediciones?estudio=red) | Controles de la red de distribución por comuna, muestra y parámetro. |
| [Alimentos](https://alertasanitaria.cl/mediciones?estudio=alimentos) | Cultivos analizados, alcance de las medidas y documentos originales. |

[![Mediciones en modo claro con el selector de estudio, el resultado y la referencia de riego](docs/imagenes/mediciones.png)](https://alertasanitaria.cl/mediciones)

Usa las flechas junto a la fecha para recorrer las muestras. **Estudio** cambia la fuente cuando hay más de una disponible. En **Opciones avanzadas** puedes elegir fechas, comparar series compatibles, consultar la tabla y descargar los datos. Un espacio en la línea indica que faltan observaciones comparables. El signo `<` conserva el límite informado y el valor exacto sigue siendo desconocido.

## Explorar otros ríos

En [Ríos de Chile](https://alertasanitaria.cl/rios) puedes filtrar por región y cambiar de río. Las fichas reúnen fechas, mediciones históricas y documentos. Cuando falta un resultado verificado se indica qué antecedente queda pendiente. Consulta el [registro de cotejo](docs/rios.md).

[![Mapa y directorio de ríos por región](docs/imagenes/rios.png)](https://alertasanitaria.cl/rios)

## Reconstruir el caso

La [cronología](https://alertasanitaria.cl/cronologia) comienza por el hito más reciente. Elige un gobierno para consultar los antecedentes de ese período o abre un hito para leer sus documentos y ubicarlo en la cuenca.

[![Cronología de Los Bronces con el selector de gobiernos](docs/imagenes/cronologia.png)](https://alertasanitaria.cl/cronologia)

<details>
<summary>Consultar estaciones y prestadores de agua en Mi comuna</summary>

En [Mi comuna](https://alertasanitaria.cl/zona) puedes localizar puntos de muestreo y prestadores de agua. La distancia a una estación por sí sola no determina el origen del agua de una vivienda.

[![Mapa de estaciones de monitoreo de la cuenca del Mapocho](docs/imagenes/estaciones.png)](https://alertasanitaria.cl/zona)

</details>

## Comprobar una cifra

En el [CSV del repositorio](public/data/mediciones.csv), busca la muestra `72604-1/2026.0` de Los Almendros (`RM-LA`). El registro de manganeso total del 20 de diciembre de 2026 apunta a la fila 211 de la hoja `DatosMonitoreo`. Puedes cotejarlo con el anexo 2 del [expediente MP-016-2026 de la SMA](https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536).

El recolector de Linux revisa el expediente cada seis horas. La revisión editorial sigue otras fuentes por separado. Una publicación nueva puede corresponder a una muestra anterior. Cada estudio conserva sus propias fechas.

| Recurso | Contenido |
| --- | --- |
| [CSV publicado](https://alertasanitaria.cl/data/mediciones.csv) | Serie del cauce con estación, muestra, parámetro, unidad y enlace al anexo. |
| [JSON](https://alertasanitaria.cl/data/snapshot.json) · [Esquema](public/data/schema.json) · [Revisión](https://alertasanitaria.cl/data/revision.json) | Datos agrupados y versión de la consulta para reproducir un análisis. |
| [Catálogo de estudios](src/explorer/catalog.ts) · [Fuentes y métodos](docs/fuentes.md) | Cómo se incorporan y distinguen las series de distintas instituciones. |

El sitio principal se prepara en Linux con [PostgreSQL](deploy/database/README.md). El servidor calcula las páginas de la tabla antes de publicar. Cloudflare entrega el bloque solicitado. La descarga conserva el período completo. El [comprobante de publicación](https://alertasanitaria.cl/series/edicion.json) identifica la versión del sitio y el corte de datos.

## Participar

Puedes [compartir una fuente o avisar de un error](https://alertasanitaria.cl/contacto). Incluye el enlace, la fecha y la página o fila del documento. Evita enviar domicilios, información médica u otros datos privados.

Para trabajar en el sitio, consulta la [guía de contribución](CONTRIBUTING.md), los [criterios de edición](AGENTS.md) y la [guía de interfaz](docs/interfaz.md). Con Node.js 22.19 o posterior de la serie 22 puedes iniciar una copia local con los datos incluidos.

```sh
npm ci
npm run dev
```

El código propio se distribuye bajo la [licencia MIT](LICENSE). Las fotografías, mapas, documentos y datos de terceros conservan sus condiciones de uso. Consulta las [atribuciones](docs/fuentes.md).
