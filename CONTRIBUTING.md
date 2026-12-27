# Cómo contribuir a Alerta Sanitaria

Para proponer un cambio, crea un fork, abre una rama y envía un pull request a `main`. La persona responsable del proyecto revisa las propuestas antes de incorporarlas. Para compartir una fuente sin usar GitHub, usa [Contacto](https://alertasanitaria.cl/contacto).

## Lectura simple

Sigue la [regla de producto](AGENTS.md) en todo el sitio. Una persona debe poder entender el resultado, su alcance, el lugar y la fecha al entrar desde el teléfono. Deja el análisis técnico y las descargas en opciones cerradas por defecto.

## Evidencia

Incluye el enlace directo, la institución o autor, la fecha de publicación y el lugar exacto donde aparece el dato. Para una medición indica estación, matriz, unidad, fracción, método y fecha y hora de muestreo si constan. Explica cualquier discrepancia entre planilla y certificado. Mantén los límites con «<» y los vacíos. Distingue mediciones, decisiones administrativas, opiniones y declaraciones de empresa.

No incluyas credenciales, domicilios, datos personales, paquetes ZIP o certificados completos. Adjunta el crédito y la licencia de las fotografías. No sustituyas evidencias por imágenes sintéticas.

## Desarrollo local

Usa Node.js 22.19 o posterior de la serie 22 y npm. Ejecuta estos comandos desde la raíz del repositorio.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4297
```

Abre [el sitio local](http://127.0.0.1:4297/). Puedes explorar la interfaz con los datos incluidos en el repositorio, sin credenciales.

## Dónde hacer un cambio

- Los hitos y sus documentos están en [la cronología](src/events.ts). Las publicaciones por categoría se reúnen en [noticias](src/reports.ts).
- Las [páginas](src/pages) utilizan [componentes compartidos](src/components). Para añadir una sección, revisa los enlaces de [navegación](src/navigation.ts) y prueba tanto la entrada directa como el recorrido desde la portada.
- Para corregir una medición, parte del [registro de fuentes](docs/fuentes.md). Conserva la relación entre la muestra, el documento original y el resultado en la descarga.
- Para crear un post o una imagen de Compartir, sigue la [guía de publicaciones](assets/instagram/README.md). Incluye la plantilla, ejemplos y los controles de lectura en teléfono.

## Contacto en producción

Cloudflare Pages guarda cada aporte en KV y lo remite al formulario `aportes` de Netlify. Mantén activo el [formulario de Netlify](public/aportes.html) con su notificación de correo verificada. El destinatario se configura en Netlify y queda fuera del código público. El sitio confirma el envío cuando Netlify acepta el aporte. Las pruebas locales simulan esa respuesta y no envían correos.

## Conteo de visitas

En el dominio principal y en `www`, una visita comienza al ver el sitio después de 30 minutos de inactividad. Cada origen conserva en el navegador solo la hora de la última actividad. El [contador](src/visits.ts) respeta Do Not Track y Global Privacy Control. Las vistas previas, las precargas y el sitio de desarrollo quedan fuera. El resultado es una estimación de sesiones y puede omitir navegadores sin JavaScript o almacenamiento local.

El navegador envía un POST vacío a `/api/visitas`. [Pages](cloudflare/worker.mjs) suma uno al día de Santiago en [D1](cloudflare/visits.sql). La tabla solo contiene la fecha y el total diario. La lectura requiere el secreto de producción `VISITAS_READ_TOKEN`, que nunca debe incluirse en el repositorio, el cliente ni las URL.

El [servicio de Linux](deploy/alerta-sanitaria-visitas.service) ejecuta [visits.py](deploy/visits.py) cada minuto mediante su [temporizador](deploy/alerta-sanitaria-visitas.timer). Usa la credencial local `/etc/alerta-sanitaria/visitas-read` y conserva el historial en `/var/lib/alerta-sanitaria-visitas/daily.json`. LAN Control lee por SSH solo `summary.json`. Si falla una consulta, conserva la última lectura y su fecha. Para comprobar el estado usa `systemctl status alerta-sanitaria-visitas.timer` y `journalctl -u alerta-sanitaria-visitas.service -n 12`.

Mantén el plan gratuito. Las [solicitudes de Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) comparten el cupo de Workers. Si se agota ese cupo o el de [D1](https://developers.cloudflare.com/d1/platform/pricing/), el contador puede perder visitas hasta que se restablezca el servicio.

## Antes de enviar el pull request

Ejecuta el análisis estático y la compilación con sus pruebas. Para el recorrido de la interfaz necesitas Google Chrome.

```sh
npm run lint
npm run build:pages
npm run qa:local
```

Para reproducir la validación de GitHub usa `QA_PARALLEL=1 npm run qa:local`. Dos instancias de Chrome revisan la misma compilación. Una cubre la navegación general y el buscador. La otra revisa las secciones. La ejecución habitual en tu computador conserva el recorrido en serie.

Si cambias la interfaz, incluye capturas de móvil y escritorio en modo claro y oscuro. Describe cómo comprobar la interacción con teclado. Para renovar las imágenes del README, ejecuta `npm run docs:images` después de compilar. Comprueba la fecha de revisión, los hitos y los datos del ejemplo antes de incluir las capturas.

Si modificas el procesamiento de datos, ejecuta también las pruebas con Python 3.12 o superior.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r worker/requirements.txt
.venv/bin/python -m unittest discover -s tests -v
```

Para incluir las pruebas de integración, antepón `SNIFA_INTEGRATION=1` al último comando. Estas pruebas buscan los cinco ZIP del 19 al 23 de diciembre de 2026 y la carta del 23, con el identificador SNIFA como nombre, en `SNIFA_ARCHIVES` o, por defecto, en `.cache/`. Si faltan, los descargan de la SMA.

Los pull requests pueden generar **vistas previas públicas**. Revisa que el código, los datos y las capturas no contengan información privada. Abrir un pull request no modifica el sitio principal.

## Si Linux está fuera de servicio

La [guía de contingencia desde el Mac](deploy/contingencia.md) explica cómo consultar fuentes, preparar un commit con PostgreSQL temporal y publicar en Cloudflare con la validación de GitHub. El uso es manual y se mantienen los turnos de seis horas.

## Comprobar una publicación

Linux prepara cada edición en un directorio vacío. Solo `main` actualiza la caché de Git en `/var/lib/alerta-sanitaria/git-main`. Cada vista previa descarga sus cambios en una copia temporal. El publicador comprueba el commit exacto antes de compilar y vuelve a validar la rama antes de publicar. Si el pull request se cierra, GitHub deja de esperar su vista previa. La publicación de `main` tiene su propia comprobación.

El servicio usa una copia administrada de [autodeploy.py](deploy/autodeploy.py) en `/opt/alerta-sanitaria/`. Al actualizarla, coteja la copia instalada con la versión revisada y conserva el archivo privado `runtime/hosts-build` que resuelve localhost en el entorno sin red. El registro de `alerta-sanitaria-git.service` muestra el tiempo de preparación de cada commit.

En el sitio principal, contrasta el SHA de `/despliegue.json` con `main` y el comprobante de `/series/edicion.json` con la [edición activa en PostgreSQL](deploy/database/README.md). Comprueba el HTML, los recursos de la interfaz, las noticias y el corte de la SMA.

```sh
PAGES_TEST=1 PREVIEW_URL=https://alertasanitaria.cl/ node --test tests/published.mjs
```

Para Netlify, compila y despliega desde una misma carpeta aislada fuera de cualquier otro repositorio. Conserva juntos `dist`, `.server`, `netlify`, `public`, las dependencias y `netlify.toml`. Si el directorio de publicación y las funciones proceden de compilaciones distintas, el HTML puede enlazar archivos de JavaScript y CSS que faltan. Verifica primero la vista previa. Repite la prueba en el respaldo después de publicar.

```sh
PREVIEW_URL=https://revision--alerta-sanitaria.netlify.app/ node --test tests/published.mjs
PREVIEW_URL=https://alerta-sanitaria.netlify.app/ node --test tests/published.mjs
```

Abre una ficha en el teléfono, cambia de resultado y vuelve con Atrás. Comprueba una página interior de la tabla y descarga el CSV completo. Para el mismo corte de la SMA, coteja los archivos de datos de los dos sitios. Cada servicio conserva su hora de revisión.
