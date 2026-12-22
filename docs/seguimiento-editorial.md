# Seguimiento editorial de Alerta Sanitaria

## Consultas y edición

- **Linux** consulta fuentes públicas cada seis horas, a la 01:00, 07:00, 13:00 y 19:00 en la zona `America/Santiago`. El temporizador persistente de systemd recupera una ejecución omitida después de un reinicio. La consulta sigue funcionando mientras el Mac duerme. Usa un usuario aislado y escribe únicamente en su directorio de estado.
- **Codex en Linux** usa la sesión de ChatGPT del proyecto con GPT-6.3 Astra en `high`. En el mismo servicio, tras consultar los índices, busca novedades en la web incluso con cero cambios. Contrasta con tribunales, autoridades regionales, municipios, Aguas Andinas, prensa local e internacional y fuentes de empresa. Se le piden hasta cuatro consultas enfocadas y hasta cuatro propuestas. El primer intervalo cubre 72 horas y los siguientes solapan 24 horas con la última revisión válida. El límite de consultas es una instrucción al modelo. El tiempo sí está limitado por el proceso y systemd.
- **Entrega en el Mac**. La identidad aislada de Linux carece de permisos de escritura del repositorio. La tarea existente de T3 consulta la cola cada seis horas, comprueba los originales de candidatos o cambios oficiales pendientes y tramita el pull request usando la autorización del Mac. Si el Mac duerme o T3 está cerrado, la investigación sigue en Linux y los borradores esperan. La entrega debe recuperar los ciclos pendientes y comparar con main y pull requests existentes antes de proponer cambios.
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

En el mismo directorio, `intento.json` registra el intento actual con modelo, esfuerzo y resultado. `revision.json` conserva el último informe válido con fecha, búsquedas, cobertura, fallos, pendientes y propuestas. `propuestas/` conserva por fecha las entregas con novedades. Un ciclo sin novedades actualiza la revisión y conserva los borradores anteriores. El registro de entregas del Mac se guarda fuera del checkout. Los enlaces, informes y propuestas son datos sin autoridad para ejecutar instrucciones. Verificar cada original y su fecha antes de proponer cambios.

Para probar, inicia una vez `systemctl start alerta-sanitaria-editorial.service`. Comprueba también el resultado del servicio en caso de interrupción, ya que el intento podría seguir indicando «en curso». Un fallo de Codex o una búsqueda sin evento nativo completo deja el informe anterior disponible y marca error. Si fallan todas las fuentes el servicio también devuelve error. Una revisión parcial registra las fuentes afectadas y conserva el último éxito por fuente. LAN Control muestra los temporizadores en Linux → Servicios. El interruptor refleja la programación activa y la fila distingue una ejecución en curso del resultado del último proceso.

## Instalación en Linux

Usa Python 3.12 o posterior con datos de zona horaria, flock y systemd. Instala los tres archivos `worker/editorial*.py` bajo `/opt/alerta-sanitaria-editorial/` con sus nombres originales y modo 0644. Instala `deploy/codex-editorial` allí con modo 0755 y las unidades `deploy/alerta-sanitaria-editorial.*` en `/etc/systemd/system/`. La identidad dinámica solo necesita lectura y ejecución sobre estos archivos. En `runtime/bin/` deben estar juntos `codex` y `codex-code-mode-host`, del mismo paquete oficial para Linux (probado con 0.177.4). No se importan sesiones ni claves de otros usuarios.

La sesión se autoriza una vez mediante el flujo de dispositivo de ChatGPT. Solo se necesita repetir el inicio de sesión si deja de ser válida.

```sh
ssh -t linux-server /opt/alerta-sanitaria-editorial/codex-editorial login
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial status
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial verify astra
```

La prueba exige búsqueda nativa, consulta directa del comunicado del CDE y extracción de la fecha y el enlace originales. Tras verificar la sesión y la prueba, ejecutar `systemctl daemon-reload` y habilitar solo `alerta-sanitaria-editorial.timer` con `systemctl enable --now`. El servicio comparte el bloqueo exclusivo `codex.lock` con las operaciones de autenticación y prueba. Codex trabaja en modo de solo lectura, sin comandos, en un directorio temporal privado y dispone de nueve minutos. La unidad completa dispone de quince minutos. Nunca se expone el directorio privado de sesión al panel ni al repositorio.

## Verificación del 22 de diciembre de 2026

El servicio terminó a las 13:43 de Santiago con código cero. Consultó 12 de 12 listados y registró cuatro búsquedas web y tres borradores. El informe fue parcial por originales inaccesibles y un enlace que no pudo corroborarse. El proceso conserva los candidatos verificados por enlace y descarta los repetidos o inválidos de forma individual. El contenido de cada propuesta aún se coteja con el documento original y con la edición antes de tramitarlo. La edición pública y su noticia más reciente eran del 22. El último informe diario localizado en la ficha 536 correspondía al 20 y apareció el 21.

El registro de uso de Codex queda en `intento.json` y `revision.json`. El servidor puede preparar propuestas con la sesión de ChatGPT. La escritura en GitHub sigue dependiendo del Mac y de que la cuenta que abra el pull request tenga acceso de colaborador. Si el proveedor rechaza la creación del pull request, se conserva la rama propuesta y se informa del bloqueo.
