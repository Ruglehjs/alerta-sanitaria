# Respaldo de Alerta Sanitaria en Netlify

La publicación principal usa [Cloudflare Pages y Linux](cloudflare.md). Esta guía describe el entorno anterior, que mantiene su propio almacén y flujo de recuperación.

## Actualización programada

[El flujo de revisión](../.github/workflows/revision.yml) ejecuta `python -m worker.sync` en Linux a las 00:17, 06:17, 12:17 y 18:17 UTC. El proveedor puede retrasar el inicio. GitHub permite iniciar una revisión manual en Actions, en «Revisar mediciones de la SMA». El trabajo solo lee el repositorio y pide una identidad OIDC temporal. No almacena tokens personales ni vuelve a construir el sitio en cada revisión.

1. El proceso descarga la versión publicada en [la API](https://alerta-sanitaria.netlify.app/api/revisar), coteja el hash y valida la estructura.
2. Descubre los anexos de MP-016-2026 a partir del 9 de diciembre. Comprueba nuevamente el último ZIP y busca cambios en identificadores y fechas. No ejecuta macros ni fórmulas. Coteja muestra, estación, hora, método DI-212 v2 y resultados en los certificados. Conserva las dos discrepancias de hora explicadas en [Fuentes](fuentes.md).
3. Solo una ejecución desde la rama principal de este repositorio con identidad verificada puede subir la revisión al sitio. La función comprueba esquema, reloj, versión y continuidad y conserva las revisiones por hash en Netlify Blobs. El cambio de la versión activa es condicional. Un fallo antes de la escritura conserva la anterior. El worker comprueba la versión leída después de publicar.
4. El servidor responde con HTML generado por React. El CDN puede reutilizarlo durante cinco minutos y revalidarlo durante un minuto adicional. Los archivos de datos consultan la misma versión. Si se pierde acceso a Blobs, se conserva la copia de emergencia del último build, que puede ser anterior. El aviso de antigüedad usa la fecha real de esa copia. Tras doce horas sin revisión se señala la demora.

## Operación manual y recuperación

Para pruebas locales usar `.venv/bin/python -m worker.refresh`. Las revisiones se guardan en `worker/state/history`. La opción `--rollback VERSION` restaura una copia local sin alterar el reloj. `--full` permite volver a comprobar hasta catorce anexos. La descarga ordinaria tiene un presupuesto de ocho anexos nuevos por ejecución.

El proceso alternativo con PM2 se mantiene disponible para Linux propio con un usuario dedicado, un PM2_HOME separado y `pm2 start ecosystem.config.cjs --only medicionagua`. No iniciarlo en paralelo con el flujo de GitHub. La publicación de datos activa la gestiona el flujo, no la compilación del sitio.

Para recuperar una revisión remota, suspender el flujo, consultar la clave `historial/<sha256>` del almacén `mediciones-v1`, validar el JSON, el CSV y la revisión antes de restaurar el objeto comprimido `actual`. Verificar después el endpoint y reiniciar la revisión tras resolver la causa. Un rollback de código en Netlify no modifica el almacén de datos.

## Publicar cambios de código

El sitio Netlify es `alerta-sanitaria`, del equipo `ruglehjs`, con identificador `4512bd70-f172-4548-83d2-974d4f1fa65d`. La compilación produce los recursos públicos en dist y el servidor en .server. Las funciones solo reciben archivos procesados. No enviar ZIP, documentos originales ni directorios de trabajo.

```sh
npm ci
npm run build
netlify deploy --no-build --site 4512bd70-f172-4548-83d2-974d4f1fa65d --dir dist --alias revision
PREVIEW_URL=https://revision--alerta-sanitaria.netlify.app/ npm run qa
```

El despliegue principal usa el mismo comando con `--prod` en lugar del alias. Verificar el encabezado X-Alerta-Render, las páginas de noticias, los enlaces, las advertencias fechadas y el formulario aportes en Netlify Forms. El reenvío de notificaciones se configura en el panel. Nunca guardar direcciones privadas de notificación en el repositorio.
