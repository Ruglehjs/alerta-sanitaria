# Base privada de Alerta Sanitaria

PostgreSQL prepara cada edición del sitio principal en Linux. Cloudflare entrega el HTML y los bloques de datos ya calculados. Las visitas no abren conexiones a la base. Si la base se detiene, las publicaciones nuevas quedan bloqueadas antes de la subida y el sitio conserva la última edición disponible. Netlify mantiene una ruta de respaldo independiente con el mismo formato de datos de la SMA.

## Cómo se publica

1. El recolector conserva el JSON, su CSV y la hora efectiva de la revisión. Una publicación de código con `--existing` conserva esa hora. Los estudios, hitos y documentos se revisan en Git antes de publicarlos.
2. El publicador solicita `prepare` por el socket local `/run/alerta-sanitaria-query.sock`. El servicio solo admite identificadores de commit, corte y edición. Ejecuta la lectura del proyecto con el usuario del sitio en un entorno aislado. El código SQL y los programas de administración pertenecen a root en `/opt/alerta-sanitaria-db`.
3. Una transacción importa la edición candidata y consulta el catálogo, las fuentes y las vistas. `current_series_pages` ordena cada serie y asigna bloques de hasta 25 resultados. Las vistas `current_rivers`, `current_river_samples` y `current_river_events` mantienen los casos históricos separados. Se revierte la transacción al finalizar la lectura. La edición activa sigue intacta.
4. El generador coteja los datos y el orden con los originales revisados. Escribe bloques e índices con la huella SHA-256 en el nombre. Elimina la respuesta privada antes de subir la carpeta pública. Publica un [comprobante de edición](https://alertasanitaria.cl/series/edicion.json). Las pruebas comprueban el inventario completo de páginas, sus huellas, el tamaño y la secuencia de las filas.
5. Después de verificar el despliegue en Pages se instala la copia local verificada. La operación `confirm` vuelve a comprobar el corte y el comprobante antes de activar la edición en PostgreSQL. Si la confirmación se interrumpe después de la subida, queda registrado `database_confirmation_pending`. El servicio de conciliación vuelve a verificar y activar la edición servida. Se puede iniciar a mano una vez terminado el despliegue.

Para volver atrás, revertir el cambio de aplicación con una nueva revisión en `main` y publicar el corte vigente con el flujo habitual. Las vistas son aditivas y la versión previa de la aplicación puede operar con ellas instaladas. Si falla la verificación remota tras subir, comparar primero `/despliegue.json`, `/series/edicion.json`, el enlace `releases/current` y el registro del publicador. Repetir el despliegue validado antes de reconciliar la base. Conservar el volumen y los respaldos.

## Qué se conserva

- Cada edición identifica el commit activo, la versión del archivo diario, el catálogo completo y los archivos de origen. Cada consulta de la SMA conserva su hora. Consultar lo mismo otra vez no duplica los resultados.
- `current_readings` reúne las lecturas del explorador. Distingue río, captación, riego y red. Incluye los estudios del Maipo y del pozo de Cuncumén. La fracción va en el parámetro. Una hora desconocida queda vacía. Un «<» conserva el texto de origen, el valor medido nulo y el umbral en `threshold`.
- `current_events` y `current_reports` conservan los hitos y las noticias con su orden. `documents` enlaza los archivos de una edición con sus contenidos en `objects`. Alimentos se guarda como antecedente editorial, sin convertir recuentos de cultivos en concentraciones.
- `snapshots` guarda las versiones diarias y sus CSV. La carga inicial conserva también los pares anteriores de Linux en `historical_cuts`, sin atribuirles un commit desconocido. El archivo privado conserva además los originales que los recolectores han podido descargar y verificar. La copia no contiene credenciales de publicación, aportes privados ni visitas.

## Fichas de ríos y archivo privado

Una consulta de `current_river_samples`, `current_river_events` o `current_river_news` devuelve solo el contenido de los archivos regionales de la edición aprobada. `published_news_by_river` reúne además las noticias del monitor con su identificador de río. Las filas históricas de seis campos corresponden al Mapocho. Las regionales conservan también la fecha de consulta y el localizador del documento. La publicación contrasta las dos colecciones por separado para evitar sumar dos veces una noticia.

El [monitor editorial](../editorial/README.md) guarda los archivos en su cola privada. El [recolector de la SMA](../../worker/pages.py) incorpora la misma cola al instalar la web actualizada. Los dos productores escriben de forma atómica. Los originales se identifican por huella SHA-256 y se almacenan una vez en `source_files` y `source_chunks`. `source_captures` registra la URL, el río, la procedencia, el tipo y la hora de cada captura. `last_source_copy` devuelve la última versión recuperada. Un fallo de red o un contenido incompleto conserva la versión anterior. Los controles que no cambiaron aparecen en el acta de revisión.

En cada turno del servicio de base de datos, [archive.py](archive.py) procesa las colas sin red. Si falla una importación, la entrega sigue pendiente. `private_reviews` conserva la revisión completa. `latest_private_reviews` permite consultar el último registro de cada origen.

| Origen | Contenido |
| --- | --- |
| `monitor` | Estado por dirección, fallos, cambios detectados y fecha de éxito |
| `cotejo` | Mediciones, propuestas de hitos y noticias, copias por verificar y evidencia editorial |
| `edicion-local` | Datos de la web en revisión, catálogo, documentos de cotejo, fotografías y huellas |

`private_river_records` permite consultar por río la última edición local. El acceso a esta vista, a los originales y a las revisiones se reserva a administración. La edición pública solo cambia al confirmar un despliegue autorizado.

Consultas de control desde una sesión administrativa de PostgreSQL

```sql
SELECT river, kind, count(*), max(day)
FROM private_river_records GROUP BY river, kind ORDER BY river, kind;

SELECT r.kind, count(*) AS registros, count(s.url) AS con_copia
FROM private_river_records r LEFT JOIN last_source_copy s
  ON s.url=split_part(r.source_url,'#',1)
GROUP BY r.kind;

SELECT observed_at, sha256, size_bytes, url
FROM last_source_copy WHERE 'loa'=ANY(rivers) ORDER BY observed_at DESC;

SELECT origin, observed_at, sha256 FROM latest_private_reviews;
```

Para identificar los enlaces pendientes de la última revisión, ejecutar [coverage.sql](coverage.sql) con el lector administrativo. La consulta es de solo lectura y no descarga nada.

```sh
docker exec -i --user postgres alerta-sanitaria-db psql -X -v ON_ERROR_STOP=1 -d alerta < coverage.sql
```

La columna `completas` cuenta las fichas con copia de todas sus referencias HTTPS. `parciales` indica que se guardó al menos una. `pendientes` indica que falta cada enlace citado. Los enlaces internos se excluyen y las páginas de un mismo PDF comparten una descarga. `faltantes` enumera las URL por revisar. El catálogo general y las fichas regionales se informan por separado porque hay tomas del Maipo presentes en ambos. Contar una copia de la ficha de un expediente no garantiza la recuperación de sus anexos.

Para recuperar un archivo o una revisión, usar una ruta privada nueva y la huella devuelta por la consulta correspondiente. La herramienta verifica todas las huellas antes de extraer una edición. Nunca ejecutar ni publicar directamente lo que se recuperó.

```sh
cd /opt/alerta-sanitaria-db
python3 -I -B archive.py --export HUELLA_DEL_DOCUMENTO --output /ruta/privada/original.pdf
python3 -I -B recover_review.py HUELLA_DE_EDICION_LOCAL /ruta/privada/edicion-recuperada
```

Para preparar una edición local desde el repositorio, crear un directorio privado fuera de los archivos públicos. El catálogo conserva también el orden y los decimales de las series generales.

```sh
umask 077
trabajo=$(mktemp -d)
node scripts/export-database.mjs --editorial public/data/snapshot.json > "$trabajo/catalog.json"
python3 deploy/database/review.py "$trabajo/catalog.json" "$(git rev-parse HEAD)" "$trabajo/cola"
```

Transferir solo la cola al servidor por el canal privado habitual. En Linux, `flock -w 480 /opt/alerta-sanitaria-db python3 -I -B /opt/alerta-sanitaria-db/archive.py --consume /ruta/privada/cola` comprueba el contenido y lo ingresa sin activar la edición. Comparar las huellas y los recuentos. Completar con la prueba de restauración del respaldo.

## Operación en Linux

La instancia usa PostgreSQL 18 en Docker, volumen externo `alerta-sanitaria-pg18`, un procesador lógico como máximo y 512 MiB de RAM para el contenedor. Funciona sin red, con autenticación local por identidad del sistema. El usuario de la aplicación no necesita permisos de Docker.

El temporizador de conciliación se ejecuta cada seis horas a los 49 minutos UTC. El recolector original se ejecuta a los 17 minutos. La conciliación abre los bloqueos de publicación en modo compartido. Si están ocupados, falla el intento y systemd reintenta a los siete minutos, hasta tres intentos en 45 minutos. Las publicaciones se confirman en el mismo despliegue. Esta tarea también recupera confirmaciones interrumpidas. Se puede iniciar también a mano.

La captura comprueba el commit activo, el último corte verificado por el publicador, el CSV y los datos de la edición estática. Ejecuta el código del sitio sin red ni privilegios mediante bubblewrap. PostgreSQL inserta cada edición en una transacción. Si una fuente no coincide o la hora de revisión retrocede, se conserva la edición anterior. Se puede reactivar un commit previo con la misma hora. Si cambia el CSV sin cambiar el JSON de la SMA, se requiere revisar el formato antes de aceptarlo.

Comandos de consulta desde una sesión de administración en Linux

```sh
systemctl list-timers 'alerta-sanitaria*'
systemctl is-active alerta-sanitaria-query.socket
journalctl -u 'alerta-sanitaria-query@*.service' -u alerta-sanitaria-db.service -u alerta-sanitaria-db-backup.service -n 30
cd /opt/alerta-sanitaria-db
flock -w 90 /opt/alerta-sanitaria-db python3 -I -B mirror.py --check
docker exec --user postgres alerta-sanitaria-db psql -X -d alerta -c \
  'SELECT study, area, count(*), max(local_day) FROM current_readings GROUP BY study, area ORDER BY study'
```

El comando `--check` compara la base con la edición verificada en Linux. Para comprobar la actualidad, contrastar también `checked_at` de `current_edition` con la [revisión pública](https://alertasanitaria.cl/data/revision.json). Una edición íntegra puede reflejar una fuente atrasada. Revisar por separado el servicio original si se atrasa.

Para sincronizar o respaldar a mano, usar `systemctl start alerta-sanitaria-db.service` o `systemctl start alerta-sanitaria-db-backup.service`. Ambos comparten un bloqueo independiente del sitio. Para pausar solo estas dos tareas, usar `systemctl disable --now alerta-sanitaria-db.timer alerta-sanitaria-db-backup.timer`. No retirar el volumen.

## Respaldo y recuperación

Cada día a las 07:35 UTC se genera una copia en formato personalizado con `pg_dump`. Antes de conservarla, el servicio la restaura en una base temporal y compara conteos y huellas de cada tabla y de todas las vistas públicas del esquema, incluidos los bloques de mediciones y los casos nacionales. Los manifiestos anteriores conservan su comprobación original de tablas y lecturas. La rotación de 14 días se ejecuta solo tras una prueba correcta. El directorio `/var/backups/alerta-sanitaria-db` es privado de root. Mantener juntos el archivo `.dump` y su manifiesto `.dump.json`. La rotación local no protege de la pérdida del disco. La copia externa inicial es manual.

Para repetir la prueba con un respaldo anterior, usar su nombre de archivo

```sh
cd /opt/alerta-sanitaria-db
flock -w 120 /opt/alerta-sanitaria-db python3 -I -B backup.py --verify NOMBRE.dump
```

Para recuperar en un servidor nuevo, preparar una instancia vacía como se indica abajo. Instalar primero los permisos. Antes de restaurar, comprobar la huella del archivo contra el manifiesto confiable. El respaldo incluye el esquema, por lo que en esta ruta se omite la instalación de `schema.sql`.

```sh
docker exec -i --user postgres alerta-sanitaria-db pg_restore --exit-on-error --single-transaction -d alerta < NOMBRE.dump
flock -w 120 /opt/alerta-sanitaria-db python3 -I -B backup.py --verify NOMBRE.dump
```

Comprobar el corte restaurado antes de reactivar las tareas. Si Linux ya tiene una edición posterior, ejecutar el servicio de sincronización y luego `mirror.py --check`.

## Instalación reproducible

Requiere el servidor de publicación de este proyecto con una edición activa, Python 3.12 o posterior, Docker Compose, systemd, el runtime de Node y bubblewrap del publicador. Instalar solo desde una revisión de confianza y fuera de la carpeta de publicación. El autodespliegue de la web no actualiza estos archivos privilegiados.

Desde la raíz del proyecto, en el host de destino con permisos de administración

```sh
dest=/opt/alerta-sanitaria-db
install -d -m 0755 "$dest"
install -d -m 0700 /var/backups/alerta-sanitaria-db
install -m 0644 scripts/export-database.mjs deploy/database/*.py deploy/database/*.sql deploy/database/compose.yaml deploy/database/*.service deploy/database/*.timer deploy/database/*.socket "$dest/"
install -m 0755 deploy/database/bootstrap.sh "$dest/"
cd "$dest"
```

Solo en una instancia vacía, también si luego se va a restaurar una copia

```sh
./bootstrap.sh
docker exec -i --user postgres alerta-sanitaria-db psql -X -v ON_ERROR_STOP=1 -d alerta < permissions.sql
```

Solo para una instalación nueva sin respaldo previo

```sh
docker exec -i --user postgres alerta-sanitaria-db psql -X -v ON_ERROR_STOP=1 -d alerta < schema.sql
docker exec -i --user postgres alerta-sanitaria-db psql -X -v ON_ERROR_STOP=1 -d alerta < 002_publication.sql
for paso in 003_evidence.sql 004_review.sql 005_rivers.sql; do
  docker exec -i --user postgres alerta-sanitaria-db psql -X -v ON_ERROR_STOP=1 -d alerta < "$paso" || exit 1
done
flock -w 90 /opt/alerta-sanitaria-db python3 -I -B mirror.py --history
```

Para actualizar una instalación de la primera fase o un respaldo antiguo ya restaurado, omitir `bootstrap.sh`, `permissions.sql` y `schema.sql`. Luego comprobar primero el respaldo con restauración. Verificar si `SELECT to_regclass('public.current_series_pages')` devuelve nulo y en ese caso aplicar solo `002_publication.sql` con el comando anterior. Para las fases siguientes, comprobar en orden `to_regclass('public.source_captures')`, `to_regclass('public.private_reviews')` y `to_regclass('public.private_river_records')`. Aplicar únicamente la migración ausente de cada fase. Las migraciones 003, 004 y 005 son transaccionales. Los respaldos posteriores ya contienen esas vistas.

La opción `--history` relee las versiones antiguas completas y requiere que sean compatibles con el validador actual. Se usa en la carga inicial. Los turnos posteriores recogen el corte verificado y conservan las versiones ya importadas.

Una vez cargados los datos o restaurado el respaldo

```sh
install -m 0644 alerta-sanitaria-*.service alerta-sanitaria-*.timer alerta-sanitaria-query.socket /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now alerta-sanitaria-query.socket
systemctl start alerta-sanitaria-db.service
systemctl start alerta-sanitaria-db-backup.service
systemctl enable --now alerta-sanitaria-db.timer alerta-sanitaria-db-backup.timer
```

## Pruebas locales

Las pruebas de captura, verificación y respaldo se ejecutan con el conjunto de Python. El exportador queda cubierto por `npm test`. Para probar también las transacciones con una base efímera, ejecutar como usuario normal, con las dependencias de Node instaladas y los binarios de PostgreSQL en el PATH.

```sh
ALERTA_POSTGRES_TEST=1 .venv/bin/python -m unittest discover -s tests -p 'test_database*.py' -v
```
