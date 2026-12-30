# Revisión de fuentes por río

El servicio editorial instalado en Linux conserva el turno de seis horas y el segundo cotejo de las noticias. La revisión de fuentes y sus originales se guarda aunque el repositorio o el modelo fallen después. Una publicación sigue el recorrido de revisión y pruebas de la web.

## Qué revisa

- **Inicio**. En cada turno el monitor lee la noticia del caso, la última medición y las fechas de las cinco estaciones del recorrido desde la portada pública. Si falta la página registra el cotejo pendiente. Una toma de captación no cambia la fecha del río. Los enlaces de Inicio no sirven de evidencia para aprobar una nota.
- **Recorrido**. El apartado `journey` de [sources.json](sources.json) relaciona los documentos originales con las doce paradas. El índice los incorpora a la revisión rotativa. Un cambio en una ubicación o en una obra queda pendiente de cotejo con la página o el plano. Las noticias aprobadas y las muestras verificadas actualizan el sitio mediante sus circuitos habituales.
- [sources.json](sources.json) mantiene los nombres de cada río, 19 canales RSS y doce listados de autoridades, universidades, regantes y otras organizaciones. La DGA ofrece tanto la descarga histórica como el catálogo del Laboratorio Ambiental. El sensor NE-3 del Estrecho pertenece a la empresa.
- [river_watch.py](river_watch.py) conserva las fechas de éxito separadas de los intentos fallidos. Si un documento cambia, guarda su nueva versión. Los anexos bajo seguimiento de la SMA se identifican como tales. Cada turno revisa un par de anexos de Seguimiento Ambiental, cuatro descargas pendientes de SNIFA y hasta doce referencias históricas en rotación. Dos direcciones del Damas apuntan a la misma resolución en el índice de búsqueda. Hay que cotejar los archivos al recuperarlos y mantener una sola entrada para cada muestra.
- El modelo recibe los cambios, los fallos y dos ríos por turno para búsquedas adicionales. Un documento nuevo o una variación de huella requiere cotejo. No se interpreta como una medición nueva. Una muestra de río, un pozo y una descarga industrial mantienen sus propias fichas.
- El monitor conserva las descargas aplazadas y los intentos fallidos en `backlog`. Intenta hasta 44 enlaces de los listados por turno. Si un enlace deja de aparecer en la portada o en el RSS, sigue pendiente mientras se mantenga el origen aprobado. Una copia recuperada posteriormente conserva la fecha real de consulta. Las direcciones de este registro proceden de las fuentes revisadas, nunca de sugerencias del modelo.
- Las noticias aprobadas del Mapocho mantienen sus seis campos. Para otro río se agregan el identificador, la fecha de consulta y la ubicación de la evidencia. Solo se puede proponer ese formato si la versión de `main` ya separa las noticias por río. Las propuestas anteriores quedan en `privateNews`. Las mediciones y los hitos se conservan para revisión independiente. El gobierno de un período no implica intervención personal del presidente.
- `newsForReview` conserva las candidatas enviadas a la segunda revisión. `copies` relaciona las fuentes con una descarga conocida del monitor. `copiesToCheck` señala las direcciones cuya copia aún se debe confirmar contra `last_source_copy`, incluidas las vistas solo en una búsqueda. Ninguna URL sugerida por el modelo se descarga automáticamente.

El CR2 y el Departamento de Ingeniería Informática de la USACH publican canales RSS activos. Para el Observatorio de Salud UDP se lee la portada. Su canal genérico solo mostraba una entrada de prueba. Las simulaciones y los análisis quedan en el material de contexto. La fecha de una noticia es la de su difusión.

El control de ACHIPIA consulta [la primera campaña](../../public/data/riego.json) y las campañas de `additional`. El catálogo con una sola campaña sigue siendo válido. Las posteriores se leen del mismo sitio y se comparan con los PDF del índice de la agencia. Se comprueba cada huella, aunque dos rondas compartan la misma minuta. Un adjunto distinto, una versión corregida o un turno ausente generan una alerta de revisión. El control de SISS mantiene las redes separadas.

## Actualizar el índice

El índice se genera en el proyecto y se revisa antes de instalarlo. Las referencias a una página del mismo PDF comparten archivo. La ficha pública mantiene el número de página. Cada toma se identifica por su estudio y punto.

```sh
umask 077
trabajo=$(mktemp -d)
node scripts/export-database.mjs --editorial public/data/snapshot.json > "$trabajo/catalog.json"
python3 deploy/editorial/registry.py "$trabajo/catalog.json" > "$trabajo/references.json"
python3 -m unittest tests.test_river_watch tests.test_originals
```

Revisar las altas y las bajas de dominios, cauces y documentos. La primera instalación usa [monitor.patch](monitor.patch) sobre los seis módulos y las pruebas del servicio editorial. Antes de aplicarlo, guardar una copia de las versiones instaladas y comprobar `patch --dry-run -p1` en una carpeta de ensayo. Dejar juntos `river_watch.py`, `sources.json`, el índice revisado con el nombre `references.json` y [originals.py](../../worker/originals.py). Ejecutar `python3 -I -B test_monitor.py` en el ensayo sin permisos de publicación. Instalar los archivos verificados de forma atómica. Los cambios de la web en Git no actualizan el servicio editorial ni las migraciones de PostgreSQL.

## Operación

Comprobar el temporizador y los últimos resultados sin iniciar el circuito de publicación.

```sh
systemctl list-timers alerta-sanitaria-editorial.timer alerta-sanitaria-db.timer
journalctl -u alerta-sanitaria-editorial.service -n 8 --no-pager
```

En el directorio privado del servicio, `fuentes-rios.json` registra las consultas y `revision-rios.json` conserva el cotejo. La cola `originales` se incorpora al [archivo de PostgreSQL](../database/README.md) en el turno de la base. Si falla una fuente, revisar su última copia, la fecha del documento y cualquier diferencia de edición. Solo una descarga íntegra sustituye a otra como último original disponible.

## Pruebas de la interfaz

La [selección de pruebas](../../scripts/qa-scope.mjs) mantiene el recorrido completo en la solicitud y en el desarrollo local. Al integrar en `main`, se abrevia el recorrido del navegador si GitHub confirma que la solicitud aprobó el mismo árbol de archivos. Si la API no responde o devuelve un error HTTP, se coteja la referencia pública de la solicitud por Git. Este respaldo exige un único commit sobre la misma base y un árbol idéntico al integrado. Comprueba los archivos y no certifica el resultado de la ejecución previa. Si la API indica una prueba fallida o pendiente, falta una coincidencia o el cambio llegó directamente a `main`, se ejecuta el recorrido completo. Se mantiene la validación obligatoria de GitHub antes de publicar.

En el turno editorial de Linux se aplica el [recorrido breve](../../tests/quick-browser.mjs) únicamente si el servicio de pruebas tiene preparado un cambio exclusivo de `src/reports.ts`. Cubre paginación de noticias, Atrás, Mediciones y Fuentes en móvil y escritorio. La revisión editorial, el análisis estático, la compilación, las pruebas de datos y la comprobación de lo publicado se mantienen.

## Tiempo de entrega de noticias aprobadas

El 27 de diciembre de 2026 a las 13:26 de Chile, systemd interrumpió la entrega tras dos minutos. El dictamen y las pruebas habían terminado bien. La descarga de un repositorio nuevo puede superar ese tiempo. El registro de esa ejecución no identifica el comando interrumpido.

La [ampliación del plazo](alerta-sanitaria-entrega.service.d/30-tiempo-descarga.conf) concede ocho minutos en total al servicio de entrega. Se instala con el mismo nombre en `/etc/systemd/system/alerta-sanitaria-entrega.service.d/`. Tras `systemctl daemon-reload`, se comprueba con `systemctl show alerta-sanitaria-entrega.service -p TimeoutStartUSec`. Para volver al plazo de la unidad se retira solo ese archivo y se vuelve a cargar la configuración.

Antes de un reintento, cotejar la rama remota, el árbol aprobado, la noticia y el despliegue. Si ya se recuperó la noticia en una entrega revisada, dejar correr el siguiente turno normal. Un cambio del plazo no inicia otro envío.
