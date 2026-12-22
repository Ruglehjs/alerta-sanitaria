# Publicar desde GitHub

Un push a `main`, incluido el merge de un PR, inicia la [validación](https://github.com/Ruglehjs/alerta-sanitaria/actions/workflows/pages.yml). GitHub ejecuta las pruebas de Python, TypeScript y la compilación de Pages en una máquina estándar de Ubuntu. El trabajo tiene permiso de lectura del repositorio. No guarda credenciales ni artefactos. Las reglas de revisión de GitHub se siguen aplicando.

Linux consulta las referencias públicas de GitHub unos 45 segundos después de cada ejecución. Solo consulta la API de Actions cuando hay cambios pendientes. Comprueba que la validación corresponde al mismo repositorio, evento, rama y commit. Descarga ese commit y repite las pruebas en un directorio temporal. Si falla una prueba, no publica. Si llega otro push durante la compilación, descarta el anterior antes de publicar. Los reintentos se espacian si falta la aprobación o hay errores de red.

El servidor publica mediante Wrangler y luego verifica la portada, las mediciones y [el identificador del commit](https://alerta-sanitaria.pages.dev/despliegue.json). Se puede ver el resultado desde [Confirmar publicación en Pages](https://github.com/Ruglehjs/alerta-sanitaria/actions/workflows/pages-verificar.yml). Si Linux se apaga, Cloudflare sigue sirviendo el sitio. La confirmación en GitHub tiene un tiempo máximo y puede fallar aunque Linux publique al volver.

## Vistas previas

Para un PR a `main`, la URL aparece en el resumen de validación. Por ejemplo, el PR 14 se publica en `https://pr-14.alerta-sanitaria.pages.dev/`. Espera a que pasen las pruebas y termine la publicación. GitHub puede pedir aprobación para ejecutar pruebas de contribuciones externas. Las vistas previas son públicas y quedan sujetas a la [retención de Pages](https://developers.cloudflare.com/pages/platform/limits/). Cerrar el PR no borra inmediatamente los archivos publicados.

Linux instala dependencias de npm desde el archivo de bloqueo, sin scripts de instalación. Las pruebas y la compilación corren aisladas mediante Bubblewrap, sin red ni acceso al perfil de Wrangler. Solo se montan las herramientas, el directorio temporal de código y una copia de las mediciones públicas. La vista previa admite contenido estático y utiliza el Worker y las reglas de la última publicación de confianza. No recibe el KV de producción ni guarda aportes. Los cambios del Worker se prueban en local y en CI.

## Datos y recuperación

Para producción, el publicador lee nuevamente la última revisión válida de Linux bajo un bloqueo compartido con el proceso de la SMA. El despliegue de código no consulta la SMA ni inventa una fecha de revisión. Solo tras la comprobación remota se mueve el enlace `/var/lib/alerta-sanitaria/releases/current`. El siguiente ciclo de seis horas utiliza esa versión. Se conserva también la anterior. El directorio original `/opt/alerta-sanitaria/app` queda como arranque inicial.

Estos comandos permiten consultar el estado en el servidor.

```sh
systemctl list-timers 'alerta-sanitaria*'
journalctl -u alerta-sanitaria-git.service -n 60 --no-pager
readlink /var/lib/alerta-sanitaria/releases/current
cat /var/lib/alerta-sanitaria/state/published.json
curl -fsS https://alertasanitaria.cl/despliegue.json
```

Si falla un cambio, corrígelo o revierte el commit en GitHub. Si se necesita un rollback inmediato, detén los dos temporizadores, espera a que terminen los procesos activos y sigue la [guía de recuperación](cloudflare.md#recuperación). Antes de reactivarlos, corrige `main` para evitar que vuelva a publicarse el cambio defectuoso. Activa primero el temporizador de Git y comprueba el commit servido. Después activa el de la SMA.

## Instalación del controlador

La máquina usa Debian 13, Git, npm, el entorno de Python 3.13 del servicio, Node 22 y Wrangler. Bubblewrap se extrae del paquete de Debian en `/opt/alerta-sanitaria/runtime/sandbox`. El temporizador y el controlador se instalan como archivos de solo lectura para el usuario de servicio. Los cambios de infraestructura en `deploy/` requieren una instalación explícita. Una actualización de las dependencias Python del servidor requiere actualizar también su entorno virtual.

Con la instalación de [Pages](cloudflare.md) ya operativa y las mediciones inicializadas, instala las unidades desde una versión revisada del repositorio.

```sh
install -o root -g alerta-sanitaria -m 0640 deploy/autodeploy.py /opt/alerta-sanitaria/autodeploy.py
install -m 0644 deploy/alerta-sanitaria-git.service deploy/alerta-sanitaria-git.timer /etc/systemd/system/
install -D -m 0644 deploy/alerta-sanitaria-current.conf /etc/systemd/system/alerta-sanitaria.service.d/current.conf
systemctl daemon-reload
systemctl enable --now alerta-sanitaria-git.timer alerta-sanitaria.timer
```

El acceso a GitHub es público y solo de lectura. El sistema aprovecha los [ejecutores estándar gratuitos para repositorios públicos](https://docs.github.com/en/billing/concepts/product-billing/github-actions), Linux existente y [la carga directa de Pages](https://developers.cloudflare.com/pages/get-started/direct-upload/). Si el repositorio pasa a privado hay que revisar la autenticación y las cuotas antes de continuar.
