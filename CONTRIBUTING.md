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

### Probar las preguntas con Workers AI

Sin credenciales funcionan la búsqueda y las reglas locales. Para probar [GPT-OSS 20B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) y [GPT-OSS 120B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/) en desarrollo, usa un perfil de Wrangler llamado `alerta-ia` con permiso para Workers AI en una sola cuenta. `npm ci` instala la versión de Wrangler que usa el adaptador. Si falta ese perfil, créalo una vez con `npm exec --offline -- wrangler auth create alerta-ia --scopes account:read user:read ai:write`. Conserva el perfil de publicación.

El [adaptador de desarrollo](scripts/ia-local.ts) acepta las preguntas del propio equipo en localhost. Hay dos modalidades.

- Para uso continuo, agrega `ALERTA_IA_LOCAL=1` en `.env.ia-respaldo.local` con permisos `0600`. Vite lee el archivo en cada consulta y conserva el permiso al cambiar el día o reiniciar el servidor. Con `ALERTA_IA_LOCAL=0` desactivas las llamadas incluso si hay un ensayo vigente. El modo continuo usa los cupos reales de las cuentas. Verifica el [plan gratuito de Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/) y el respaldo antes de habilitarlo. El permiso del equipo no pone un tope de facturación en un plan de pago.
- Para un ensayo de un día, omite `ALERTA_IA_LOCAL` y ejecuta `TZ=America/Santiago date +%F > .dev.vars.preguntas`. El permiso vence al cambiar el día en Chile o eliminar el archivo. El máximo local del ensayo es de 4.000 neuronas por día UTC. Se puede indicar un límite entre 100 y 8.000 después de la fecha, separado por un espacio. Se reservan 100 neuronas por llamada en curso a 20B y 250 para 120B. Este límite local solo cubre Workers AI.

El registro `.cache/preguntas/` contiene el consumo informado por las llamadas locales, sin preguntas y sin el uso de otras aplicaciones. La medianoche de Chile no reinicia las cuotas de los proveedores. Evita pegar documentos aún sin publicar en el chat del sitio, incluido el de Vite.

El [Worker](cloudflare/worker.mjs) usa la vinculación `AI` de Pages en producción. El modelo interpreta la pregunta o selecciona una posición entre pasajes. El texto, las cifras y los enlaces provienen de la edición del sitio. «¿Y la anterior?» se resuelve con la serie y la ficha seleccionadas. Si el servicio falla, sigue disponible la búsqueda local.

Prueba «¿Cuánto cobre total se midió en Los Almendros el 23 de diciembre de 2026?» y sigue con «Comparar con la anterior», «Ver evolución» o «¿Qué significa?». El [selector de series](src/search/compare.ts) conserva la toma y comprueba las fechas y las fracciones. Los [cálculos](src/search/analysis.ts) usan las referencias de las fichas. Una diferencia entre lugares del mismo día no es un cambio en el tiempo. Conserva los signos de los límites de detección y evita convertir diferencias de pH en porcentajes. Comprueba los casos con `node --test tests/analysis.test.mjs tests/comparaciones-chat.test.mjs`.

### Vercel y respaldo opcional de IA

Puedes configurar Vercel y Netlify juntos en los secretos de Pages de producción. Para desarrollo, usa las mismas variables en `.env.ia-respaldo.local`, excluido de Git y sin prefijo `VITE_`. Mantén el archivo con permisos de lectura y escritura solo para su dueño. Sin la vinculación de IA o con la prueba local desactivada, el chat usa el índice de la edición.

- **Vercel AI Gateway**. Usa `ALERTA_IA_VERCEL` con una clave de AI Gateway del equipo gratuito. Comprueba que el equipo mantenga el nivel gratuito, sin recarga automática. Verifica el acceso a GPT-OSS 20B, 120B y [DeepSeek V4.1 Flash](https://vercel.com/ai-gateway/models/deepseek/deepseek-v4.1-flash). La elegibilidad varía y el crédito mensual de US$5 se comparte con el resto del equipo. Comprar créditos cancela el [beneficio mensual](https://vercel.com/docs/ai-gateway/pricing/).
- **Netlify AI Gateway**. Usa un proyecto independiente en un equipo Free con créditos. El [servicio](deploy/netlify-ia/functions/preguntar.mjs) se publica desde [su propia carpeta](deploy/netlify-ia/) con las dependencias de npm del proyecto. No lo despliegues en el sitio de contingencia. En Pages configura `ALERTA_IA_SITIO` con el nombre del proyecto sin dominio y `ALERTA_IA_NETLIFY` con un secreto de 32 bytes aleatorios en hexadecimal. Netlify recibe solo el SHA-256 en hexadecimal del texto del secreto como `ALERTA_IA_NETLIFY_SHA256`. El Gateway suministra sus propias variables de OpenRouter. La función limita los intentos a 125 por día UTC y guarda únicamente el recuento. Una pregunta puede requerir dos llamadas.

Para una pregunta simple se usa GPT-OSS 20B. Las consultas que necesitan distinguir autoridades, actos o fechas usan 120B si la edición no las resuelve directamente. En análisis, contrastes e investigaciones, el servidor pide a Vercel DeepSeek V4.1 Flash con `reasoning_effort` en `medium`. [AI Gateway](https://vercel.com/docs/ai-gateway/models-and-providers/reasoning) traduce el esfuerzo a los controles del proveedor. Si Vercel se queda sin saldo, está en pausa o falla, el Worker pide el mismo modelo a Netlify con `reasoning.effort` en `medium`. Si tampoco responde, intenta 120B en Cloudflare y después la búsqueda local. Las definiciones, los seguimientos con fecha y fuente inequívocas y las preguntas sugeridas se resuelven localmente.

Solo el [error 3036 de Cloudflare](https://developers.cloudflare.com/workers-ai/platform/errors/) deriva las llamadas a GPT-OSS al respaldo. Vercel conserva el tamaño del modelo. Si también falla, se usa DeepSeek en Netlify. Con Netlify como único respaldo de GPT-OSS se conserva 20B. Cada instancia vuelve a probar Cloudflare a las 00:00 UTC. Una instancia nueva puede comprobar el cupo antes. Un error transitorio de Workers AI en una pregunta simple deja disponible la búsqueda local. Cada pasarela respeta su propia pausa. Si el contador diario de Netlify se agota, indica cuánto falta para las 00:00 UTC. Las pruebas de `npm test` simulan ambos proveedores sin gastar consultas.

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
