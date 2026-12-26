# Alerta Sanitaria

## Regla de producto para todo el sitio

Diseña primero para una persona sin formación técnica que consulta desde su teléfono. El análisis de datos es una segunda capa opcional. Aplica esta regla también en escritorio y a cada sección, fuente o estudio que se incorpore.

- Explica en una frase qué se está viendo. Presenta la conclusión, el lugar y la fecha antes de la explicación técnica. Para una medición muestra su valor y unidad, si está sobre o bajo el límite y para qué uso sirve esa referencia. Si la evidencia no permite concluirlo, dilo.
- Permite avanzar y retroceder entre mediciones y cambiar de lugar, categoría o estudio sin abrir un panel. Ofrece el selector de estudio solo si hay más de uno. Mantén accesible la acción de compartir y conserva la selección en la URL y en la imagen.
- Deja cerrados por defecto los filtros de período, las comparaciones, las tablas, las descargas, los métodos, los certificados y los antecedentes largos. Un enlace explícito a una vista avanzada debe abrir esa vista.

## Criterios editoriales

- Escribe en español de Chile, con frases cortas. Atribuye las afirmaciones. Separa un anuncio, su vigencia, una declaración de la empresa y una verificación de la autoridad. Una muestra aislada no acredita la seguridad sanitaria de un lugar.
- Contrasta el original con lo ya registrado en la última versión de `main` y con la edición pública. Para evitar duplicados revisa el hecho, la fecha y el documento. Conserva el historial y explica las rectificaciones. Ordena la cronología del hito más reciente al más antiguo.
- Distingue río, captación antes del tratamiento, canales de riego, red potable y alimentos. Separa mediciones puntuales, máximos diarios, cifras preliminares, modelos y recuentos. Cada serie conserva su fecha. Un dato nuevo de San Enrique no actualiza la serie del río en Los Almendros.
- Guarda fuente, documento y página o fila. Distingue la hora de muestreo en Chile, la fecha de publicación y la de consulta. Respeta el lugar, la fracción, el signo «<», las unidades, el método y el identificador disponibles. Deja explícitos los vacíos y las discrepancias.
- Somete las mediciones y los cambios sanitarios a cotejo independiente con el original antes de publicarlos. Si falta el anexo o hay ambigüedad, déjalos pendientes. Los aportes ciudadanos llevan autor y fuente y se distinguen de los datos oficiales. Evita publicar datos personales innecesarios.

## Navegación y presentación

- Mantén Inicio, Mediciones, Cronología, Noticias y Más. En Más van Mi comuna, Fuentes, Aportes ciudadanos y Contacto. Reúne las cinco categorías en Mediciones y conserva las direcciones anteriores de agua potable y alimentos.
- La portada conserva su gráfico semanal y la opción de compartir. Sus tres accesos son Mediciones, Cronología y Aportes ciudadanos. Usa ilustraciones propias que respondan al tema y separa los dibujos simbólicos de las series reales. Para mostrar lugares o cultivos usa fotografías reales de referencia. Centraliza los créditos en Más → Fuentes y consérvalos en imágenes compartibles que incluyan fotos.
- Usa el ancho común de `.wrap` y los colores de `src/themes.css`. Respeta el rojo en claro y el amarillo en oscuro mediante `--highlight`, también en gráficos, botones e imágenes de Compartir. Distingue el límite con una línea discontinua. Acompaña el color con texto. Evita flechas diagonales en enlaces externos.
- Anima la entrada de las secciones y los cambios de vista, serie y muestra. En los gráficos, los puntos suben desde el eje X junto al trazado. Muestra solo las cifras finales. Respeta la preferencia de movimiento reducido y conserva el desplazamiento y el foco al alternar Gráfico, Comparar y Tabla.

## Posts y láminas para compartir

- Antes de generar un carrusel o cambiar un PNG de Compartir, consulta la [guía de publicaciones](assets/instagram/README.md). Para Instagram usa la [plantilla común](assets/instagram/plantilla/marco.mjs) y sus [estilos](assets/instagram/plantilla/marco.css).
- En cada lámina coloca el logo y `alertasanitaria.cl` juntos arriba a la izquierda. El dominio aparece una sola vez. Deja la etiqueta a la derecha y la fuente al pie. Prueba la lectura a 360 × 450 px antes de entregar el PNG de 1080 × 1350 px.
- Destaca el hallazgo con un gráfico o recurso visual que lo explique. Usa barras sin cruces ni vistos. Conserva valor, unidad, límite y uso cuando correspondan. Las imágenes sueltas deben entenderse por sí solas.
- Para el carrusel usa portada con foto real y cierre con fuentes y método. Guarda la atribución fotográfica en la descripción, la ficha de fuentes y los metadatos del PNG. Describe el uso efectivo de IA en minería de datos y cruce de informes. No le atribuyas la elaboración de los gráficos.

## Antes de entregar

- Comprueba la última versión remota y conserva el trabajo simultáneo. Limita los cambios al proyecto y al encargo. No subas credenciales, archivos de producción ni borradores ajenos.
- Añade una regresión que cubra el cambio. Para la interfaz ejecuta `npm run lint`, `npm run build:pages` y después `npm run qa:local`. Prueba el teclado, ambos temas, móvil y escritorio. Verifica también la descarga, el enlace compartido y la vuelta con Atrás. Si cambia el diseño, actualiza las capturas con `npm run docs:images`.
- Para cambios de datos comprueba el histórico y las pruebas del recolector. Conserva el flujo existente de revisión y los temporizadores de seis horas. Cuando se autorice publicar, verifica que el commit servido en `/despliegue.json` coincida con el aprobado y comprueba las rutas modificadas.
- Si cambia el formato de los anexos SMA, prueba también el esquema del respaldo en Netlify. El sitio principal se publica desde Linux en Cloudflare y la tarea de GitHub envía los datos a Netlify. Si cambia el esquema, actualiza el validador del respaldo antes del envío y comprueba que ambos sitios devuelvan el mismo histórico y CSV para el mismo corte. Cada revisión conserva su propia hora.

Consulta las [convenciones](.ai-style-rules.md), la [guía de interfaz](docs/interfaz.md) y la [guía de contribución](CONTRIBUTING.md).
