# Seguimiento editorial de Alerta Sanitaria

## Consultas y edición

- **Linux** consulta fuentes públicas cada seis horas, a la 01:00, 07:00, 13:00 y 19:00 en la zona `America/Santiago`. El temporizador persistente de systemd recupera una ejecución omitida después de un reinicio. La consulta sigue funcionando mientras el Mac duerme. Usa un usuario aislado y escribe únicamente en su directorio de estado.
- **Codex en el Mac** hace una revisión editorial cada seis horas con GPT-6.2 Sol en `high` y la suscripción existente. Lee el registro de Linux y comprueba los documentos originales. Cubre también prensa, municipios, la Seremi, Aguas Andinas y fuentes pertinentes que no están en el listado fijo. Si el Mac está suspendido o T3 queda cerrado, la preparación editorial espera hasta que el Mac esté disponible. Las fuentes ya consultadas quedan registradas en Linux.
- **GitHub** conserva la última edición válida. El agente solo propone hechos comprobados en un pull request. La publicación automática requiere la revisión obligatoria y `validacion`. Una consulta sin hallazgos actualiza el registro operativo y conserva la edición. Los cambios de recomendaciones sanitarias requieren revisión humana y una referencia a la autoridad competente.
- **Mediciones** tienen su propio temporizador y validación. La edición puede avanzar con las mismas muestras. La fecha de toma, la fecha de aparición del anexo en SNIFA y la fecha de consulta identifican tres momentos distintos.

## Cobertura del monitor

Las direcciones exactas están en [el monitor](../worker/editorial.py). Se revisan los expedientes SNIFA 536, 538 y 4797, SMA, CDE, DGA, SISS, Minsal, SAG, Sernageomin, Gobierno de Santiago y el índice de comunicados de Anglo American. Los expedientes se revisan por enlaces en sus tablas. En los demás sitios se detectan enlaces a partir del tema y del organismo involucrado. Cada enlace es una pista para verificar, con fecha de detección. La publicación de una nota se fecha con la fuente original.

El monitor hace una petición al listado por ejecución y comprueba `robots.txt` una vez por origen. Usa peticiones condicionales si la fuente ofrece ETag o Last-Modified. Respeta las restricciones, el encabezado Retry-After y registra errores de acceso o formato. Una revisión parcial conserva los enlaces y la fecha de la última consulta exitosa de cada fuente. El monitor conserva los enlaces recientes y evita descargar documentos adjuntos o escribir en GitHub.

## Estado y operación

En Linux, el estado se reemplaza de forma atómica en `/var/lib/alerta-sanitaria-editorial/estado.json`. Los campos `startedAt` y `finishedAt` indican el intento más reciente. `ok`, `total` y el estado de cada fuente dan la cobertura. Una respuesta 304 cuenta como consulta exitosa sin novedades. `lastCompleteAt` solo avanza cuando se consultaron todas las fuentes. `publicEdition.editionDate` y `publicEdition.lastNewsDate` corresponden a la edición y a la última noticia que sirve [Noticias](https://alertasanitaria.cl/noticias). Son fechas independientes de la revisión.

```sh
systemctl list-timers --all alerta-sanitaria-editorial.timer
systemctl show alerta-sanitaria-editorial.service -p Result -p ExecMainStatus
journalctl -u alerta-sanitaria-editorial.service -n 12 --no-pager
python3 -m json.tool /var/lib/alerta-sanitaria-editorial/estado.json
```

Para una prueba manual, inicia `alerta-sanitaria-editorial.service` una sola vez con systemctl. Un fallo parcial aparece en el registro aunque el servicio termine con código cero. Si fallan todas las fuentes, el servicio devuelve error. Ante un bloqueo, revisa el registro y espera el plazo indicado o usa la verificación editorial autorizada. La edición publicada continúa disponible.

El informe editorial de Codex aparece en T3. Su archivo de continuidad local guarda cobertura, fuentes pendientes y fechas de revisión/publicación en `.cache/seguimiento-editorial/estado.json` del proyecto.

El 22 de diciembre de 2026, la comprobación manual de las 13:18 en Santiago consultó las 12 fuentes. La edición pública y la última noticia llevaban fecha del 22. El titular más reciente informaba de la querella del CDE. El estado y el diario de systemd registran las revisiones posteriores.

## Instalación en el Linux de Alerta Sanitaria

El monitor requiere Python 3.12 o posterior con datos de zona horaria y systemd. Instalar `worker/editorial.py` en `/opt/alerta-sanitaria-editorial/editorial.py` y las unidades `deploy/alerta-sanitaria-editorial.*` en `/etc/systemd/system/`, como archivos de administración de solo lectura para el servicio. Tras `systemctl daemon-reload`, habilitar únicamente `alerta-sanitaria-editorial.timer`. El monitor lee fuentes públicas sin credenciales y usa un estado separado del publicador y de las mediciones.

## Preparar Codex en el Linux

El piloto usa la identidad dinámica `alerta-sanitaria-editorial` y el directorio privado de esa unidad. Se instala el ejecutable de Codex en `/opt/alerta-sanitaria-editorial/runtime/bin/codex`. Solo se instala el ejecutable. No se importan sesiones, ajustes ni credenciales de otros usuarios. Copiar `deploy/codex-editorial` a `/opt/alerta-sanitaria-editorial/codex-editorial` con modo 0755 y `worker/editorial_codex_probe.py` a `/opt/alerta-sanitaria-editorial/probe.py` con modo 0644.

Desde una terminal con acceso autorizado al Linux, inicia sesión con tu cuenta de ChatGPT en el flujo de dispositivo. Introduce el código directamente en la página de OpenAI. Si el flujo está desactivado, habilita el inicio por código de dispositivo desde las opciones de seguridad de tu cuenta o pide al administrador que lo autorice.

```sh
ssh -t linux-server /opt/alerta-sanitaria-editorial/codex-editorial login
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial status
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial verify sol
```

`verify astra` permite repetir la prueba con GPT-6.3 Astra en `high`. Sol en `high` sigue siendo el modelo de la rutina. La prueba exige sesión de ChatGPT, búsqueda web en vivo registrada por Codex y la identificación del anuncio oficial del CDE. Se ejecuta en modo de solo lectura, con bloqueo exclusivo y un límite de cuatro minutos. El resultado operativo se puede consultar mediante la salida de la prueba. El diario de la unidad transitoria registra cuándo se ejecutó y el resultado de systemd.

Una prueba con `status: verified` acredita la búsqueda de prueba. La migración editorial requiere además validar un ciclo con la rutina completa y el flujo autorizado de pull requests. Después de comprobar ambos, integrar Codex al servicio editorial que ya usa el temporizador de Linux y pausar solo la tarea editorial de T3 en el Mac. El temporizador de mediciones es independiente. Hasta entonces, Linux sigue reuniendo fuentes y el Mac sigue haciendo la revisión editorial.
