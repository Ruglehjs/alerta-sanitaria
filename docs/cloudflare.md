# Alerta Sanitaria en Cloudflare Pages

El dominio canónico es [alertasanitaria.cl](https://alertasanitaria.cl/). La dirección [alerta-sanitaria.pages.dev](https://alerta-sanitaria.pages.dev/) permite comprobar el despliegue independientemente de la delegación del dominio.

## Qué se publica

Linux revisa los anexos de la SMA y genera una edición con el HTML de cada estación y sección, las noticias, las tarjetas sociales, los mapas y los archivos de datos. Cloudflare Pages conserva la última publicación si Linux se apaga. El navegador comprueba al abrir la página cuánto tiempo pasó desde la revisión. Transcurridas doce horas muestra el aviso de revisión pendiente.

Los visitantes reciben los archivos desde la CDN. La función de Pages solo atiende las entradas directas a noticias con sus filtros y el envío de aportes. El archivo `cloudflare/_routes.json` limita esas rutas. El navegador resuelve los filtros internos de noticias con los mismos datos de la edición. La ruta pública `/api/revisar` ofrece una copia de lectura de la revisión. Los archivos de trabajo, las credenciales, el historial y el código del extractor quedan fuera de la publicación.

En el panel de Cloudflare, abre **Storage & databases → Workers KV → alerta-sanitaria-aportes**. Cada clave con prefijo `aporte:` identifica un mensaje nuevo. El valor contiene fecha, correo, texto y enlace opcional. La vinculación `APORTES` solo está configurada en producción. El sitio carece de una ruta pública para leer mensajes. No se envían notificaciones. Las revisiones de código y los entornos locales no deben recibir acceso a los mensajes de producción. Los aportes anteriores permanecen en Netlify Forms.

## Prueba local

Desde la raíz, usa Node 22.19 o posterior de la serie 22. La compilación de Pages queda en `.pages/`, separada de la de Netlify.

```sh
npm ci
npm run build:pages
cd .pages/site
npx wrangler@4.176.2 pages dev dist --ip 127.0.0.1 --port 4793 --kv APORTES
```

En otra terminal, desde la raíz, comprueba HTML, navegación y accesibilidad. El formulario usa un envío simulado en la prueba del navegador. El comando sobre el sitio público solo hace lecturas.

```sh
PAGES_TEST=1 PREVIEW_URL=http://127.0.0.1:4793/ npm run qa
PAGES_TEST=1 PREVIEW_URL=http://127.0.0.1:4793/ node --test tests/published.mjs
PAGES_TEST=1 PREVIEW_URL=https://alerta-sanitaria.pages.dev/ node --test tests/published.mjs
```

## Actualización en Linux

La unidad `alerta-sanitaria.timer` inicia `alerta-sanitaria.service` a las 00:17, 06:17, 12:17 y 18:17 UTC. Recupera un ciclo perdido al encender el equipo. Los horarios locales cambian según la hora oficial chilena. El proceso corre con un usuario de servicio, sin abrir puertos. La autorización de Wrangler para Pages se mantiene en el perfil privado de ese usuario. El servicio usa la configuración local de la cuenta en `/etc/alerta-sanitaria/pages.env`. Nunca se debe publicar ese archivo.

```sh
systemctl list-timers alerta-sanitaria.timer
systemctl show alerta-sanitaria.service -p Result -p ExecMainStatus
journalctl -u alerta-sanitaria.service -n 50 --no-pager
cat /var/lib/alerta-sanitaria/state/published.json
```

La [publicación automática desde GitHub](despliegue.md) mantiene la versión activa en `/var/lib/alerta-sanitaria/releases/current`. El intérprete de Python, Node y Wrangler están en `/opt/alerta-sanitaria/runtime`. El estado persistente reside en `/var/lib/alerta-sanitaria/state`. El proceso usa un bloqueo exclusivo, mantiene las mediciones bajo `data/` y preserva versiones en `history/`. Una compilación inicial incluye los archivos de arranque. Cada ejecución posterior conserva la serie del servidor, incluso al actualizar el código. El modo `python -m worker.pages --existing` permite publicar código con los datos ya validados sin adelantar la hora de revisión.

El proceso comprueba el esquema, la versión, el CSV y las páginas antes de publicar. Tras la subida compara los datos y la portada de Pages con los archivos locales. Solo después registra `pages_verified` y actualiza `published.json`. La propagación puede tardar unos segundos. Si falla la verificación posterior, comprueba el despliegue en Pages antes de repetirlo.

## Recuperación

1. Si una publicación es incorrecta, detén `alerta-sanitaria-git.timer` y `alerta-sanitaria.timer` y espera a que terminen las ejecuciones en curso.
2. En **Workers & Pages → alerta-sanitaria → Deployments**, elige la última versión de producción válida y usa **Rollback**. Comprueba portada, CSV, fecha de revisión y la vinculación KV. El historial de mediciones en Linux y los aportes de KV son independientes del despliegue.
3. Corrige la causa. Si el problema está en los datos, conserva la copia afectada y comprueba la versión del historial contra el esquema y el CSV antes de restaurar los tres archivos. Mantén la hora auténtica de la revisión.
4. Corrige o revierte el cambio en `main`, reactiva `alerta-sanitaria-git.timer` y comprueba el commit publicado. Luego vuelve a activar `systemctl enable --now alerta-sanitaria.timer`.

Para volver provisionalmente a Netlify mientras conserve el dominio y un certificado válido, usa los dos registros CNAME en modo solo DNS con destino `alerta-sanitaria.netlify.app` para la raíz y `www`. Conserva la delegación en Cloudflare. La [guía de Netlify](operacion.md) describe el respaldo independiente.
