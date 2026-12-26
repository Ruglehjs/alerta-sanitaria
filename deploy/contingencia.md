# Publicar desde el Mac cuando Linux está fuera de servicio

Linux sigue a cargo de Cloudflare Pages y de la revisión cada seis horas. GitHub mantiene la revisión independiente del respaldo en Netlify. El Mac funciona a pedido. Cerrar la sesión de trabajo basta para dejar de usarlo. Ninguno de estos comandos instala tareas programadas ni activa el bot editorial.

## Preparar el equipo una vez

Usa Git, Node.js 22.19 o posterior de la serie 22, Chrome, Python 3.12 o superior y PostgreSQL con `initdb`, `pg_ctl` y `psql` de la misma versión en el PATH. Se probó con PostgreSQL 14. Ejecuta como usuario normal desde la raíz. La base temporal usa un socket privado y se elimina al terminar.

```sh
npm ci --ignore-scripts --no-audit --no-fund
python3 -m venv .venv
.venv/bin/python -m pip install -r worker/requirements.txt
npm exec --yes --package=wrangler@4.176.2 -- wrangler login --use-keyring --scopes account:read user:read pages:write
npm exec --offline --yes --package=wrangler@4.176.2 -- wrangler pages project list
```

La autorización de Cloudflare se guarda en el llavero del equipo. Verifica el proyecto `alerta-sanitaria` y el dominio `alertasanitaria.cl`. Si se vacía la caché de npm, vuelve a ejecutar el comando de listado sin `--offline`. No guardes credenciales dentro del proyecto.

## Revisar

```sh
git fetch origin main
git status --short --branch
npm run contingencia:revisar
```

El informe privado queda en `.cache/contingencia/informe.json`. La consulta comprueba el histórico y el CSV vigentes, aplica el recolector de la SMA sobre una copia y distingue las cartas de los anexos de mediciones. Para acotar la búsqueda, usa `npm run contingencia:revisar -- --solo-sma-dga`.

- En la DGA se comparan las fichas del índice completo y las huellas de hasta los 50 PDF de emisión más reciente. Un informe sin huella en el catálogo de la web puede ser antiguo. La primera consulta establece una base local. Revisa también los ausentes y los cambios en la fecha o el documento.
- La consulta completa incluye los adjuntos de Aguas Cordillera de la SISS, ACHIPIA y un turno del monitor regional. Los fallos y las descargas en espera quedan identificados. La consulta local no reproduce el archivo privado ni la revisión editorial del servidor.
- Coteja por separado cada cambio con la fuente original, la edición pública y la última versión de `main`. Conserva la página o fila y las fechas de toma, publicación y consulta. Las fuentes pendientes no se publican. Para la red de agua potable sigue el [cotejo de la SISS](../docs/mediciones-rios.md#aguas-cordillera).

El informe, los originales y los sitios preparados quedan bajo `.cache/contingencia/`. No subas esa carpeta, los libros sin anonimizar ni los tres archivos de producción de la SMA a Git. Se puede retirar la carpeta privada cuando ya no se necesite, teniendo en cuenta que contiene la comparación local entre consultas.

## Preparar el commit

Integra las modificaciones revisadas y crea el commit local. La preparación toma únicamente los archivos de ese commit, vuelve a comprobar los datos públicos y ejecuta pruebas, compilación y controles de interfaz. No publica y no modifica el árbol de trabajo.

```sh
npm run contingencia:preparar
```

Sin opciones conserva la serie y la hora que ya sirve Cloudflare. Para incorporar una revisión SMA ya cotejada, incluso si solo cambió la hora de consulta, usa en su lugar la huella exacta que revisaste en `sma.version`.

```sh
npm run contingencia:preparar -- --revision HUELLA_DE_64_CARACTERES
```

La aprobación solo selecciona la revisión de la SMA. La SISS, la DGA y las demás fuentes requieren sus propios cambios revisados en el commit. La preparación usa PostgreSQL temporal, lee de vuelta la edición y registra sus huellas en `.cache/contingencia/preparada.json`.

## Publicar y comprobar

Confirma que Linux sigue fuera de servicio. Sube los cambios en una rama y sigue la [revisión del repositorio](../CONTRIBUTING.md) mediante un pull request a `main`. Tras integrarlo, actualiza la copia local de `main` con `git pull --ff-only origin main`. Si el SHA integrado es distinto del preparado, repite la preparación para ese SHA. Espera que GitHub complete **Validar Alerta Sanitaria** sobre esa versión de `main`.

```sh
npm run contingencia:publicar
```

La publicación comprueba la aprobación de GitHub y la punta de `main`. Se detiene si cambiaron los archivos preparados o la edición en línea. Si Linux ya publicó, comprueba primero el SHA servido. Si cambió la base, vuelve a revisar y preparar. No fuerces el envío. Tras la subida se verifican los datos, el comprobante y el SHA en Pages y en el dominio principal. Las pruebas públicas solo leen el sitio. Si fallan después de la subida, comprueba qué versión está en línea antes de repetir.

Para actualizar también la interfaz del respaldo, usa la [compilación y vista previa aisladas de Netlify](../CONTRIBUTING.md#comprobar-una-publicación) con el mismo commit. La tarea de datos de GitHub conserva su propia hora de consulta. Para un mismo corte contrasta el histórico y el CSV en ambos destinos.

## Volver a Linux

No hay interruptor que desactivar en el Mac. Al incorporar esta versión, Linux comprueba la edición pública antes de publicar. Si la revisión pública es más reciente y los datos coinciden, recupera esa hora. Si hay nuevas mediciones, reconstruye el histórico con los anexos originales y exige coincidencia antes de reanudar la publicación de código. Si no coinciden, se mantiene el sitio en línea y queda pendiente la revisión del recolector. La protección empieza cuando Linux carga la versión que la incluye.

Comprueba que el commit activo de Linux coincide con `/despliegue.json`, que el [comprobante](https://alertasanitaria.cl/series/edicion.json) coincide con la edición activa del servidor y que la siguiente revisión regular conserva los datos. La base temporal del Mac no sustituye el archivo histórico del servidor.
