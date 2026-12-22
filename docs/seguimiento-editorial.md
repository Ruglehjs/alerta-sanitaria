# Seguimiento editorial de Alerta Sanitaria

## Consultas y edición

- **Linux** consulta fuentes públicas cada seis horas, a la 01:00, 07:00, 13:00 y 19:00 en la zona `America/Santiago`. El temporizador persistente de systemd recupera una ejecución omitida después de un reinicio. La consulta sigue funcionando mientras el Mac duerme. Usa un usuario aislado y escribe únicamente en su directorio de estado.
- **Sincronización previa**. Al comenzar cada ciclo, incluso si la última revisión no encontró novedades, Linux descarga la versión actual de `main` desde GitHub en un repositorio temporal. Registra el commit en `main` y la hora en `syncedAt` en `intento.json` antes de consultar las fuentes. Astra recibe las noticias, hitos recientes y referencias de esa versión, aunque la web pública siga sirviendo la edición anterior. Si falla la descarga o la lectura, se detiene la ejecución y se conserva la revisión anterior. Los cambios hechos en otro equipo se incorporan cuando llegan a GitHub.
- **Codex en Linux** usa la sesión de ChatGPT del proyecto con GPT-6.3 Astra en `high`. En el mismo servicio, tras consultar los índices, busca novedades en la web incluso con cero cambios. Contrasta con tribunales, autoridades regionales, municipios, Aguas Andinas, prensa local e internacional y fuentes de empresa. Se le piden hasta cuatro consultas enfocadas y hasta cuatro propuestas. El primer intervalo cubre 72 horas y los siguientes solapan 24 horas con la última revisión válida. El límite de consultas es una instrucción al modelo. El tiempo sí está limitado por el proceso y systemd.
- **Segunda revisión en Linux**. Cuando hay propuestas, se vuelve a consultar GitHub. Si cambió el commit de `main`, se cancela la entrega y el ciclo siguiente vuelve a consultar la nueva versión. Con la misma base, Astra compara los hechos con main y con las doce ramas de noticias más recientes. Solo acepta candidatos que haya podido abrir en la fuente original. Las mediciones, recomendaciones, datos personales y contradicciones quedan fuera del flujo automático.
- **Entrega en Linux**. El mismo temporizador encadena tres servicios de una sola ejecución. `alerta-sanitaria-pruebas.service` recibe un JSON con las propuestas aceptadas. En un clon temporal de main genera filas de Noticias, comprueba el diff y ejecuta npm ci sin scripts, lint, build:pages y qa:local. No tiene acceso al inicio de sesión de Codex ni a la clave SSH. Son pruebas sobre el árbol que se someterá a dictamen.
- **Dictamen final**. `alerta-sanitaria-dictamen.service` abre un turno nuevo y efímero de GPT-6.3 Astra en high. Examina el parche probado y exige que se haya registrado la apertura de los originales. Guarda la decisión en `dictamen.json`. Ante rechazo, fallo, o ausencia de un enlace obligatorio, la entrega queda bloqueada. Sin novedades las unidades terminan sin publicar.
- **Publicación**. `alerta-sanitaria-entrega.service` comprueba la identidad Ruglehjs, la decisión, el árbol y la base. Solo acepta cambios automáticos en `src/reports.ts`. Conserva una rama `noticias/linux-…` e intenta un push normal del mismo commit a main si la base sigue vigente. Si GitHub exige un PR o una comprobación adicional, la rama se conserva y el servicio registra el error. En este repositorio Ruglehjs ya dispone de una excepción. GitHub registra el push directo como una omisión del PR y de la validación previa. La prueba de GitHub Actions se ejecuta sobre main después del push. El despliegue automático espera su resultado. No se modifican reglas ni se fuerzan referencias.
- **Mediciones** tienen su propio temporizador y validación. La edición puede avanzar con las mismas muestras. La fecha de toma, la fecha de aparición del anexo en SNIFA y la fecha de consulta identifican tres momentos distintos.

## Cobertura del monitor

Las direcciones exactas están en [el monitor](../worker/editorial.py). Se revisan los expedientes SNIFA 536, 538 y 4797, SMA, CDE, DGA, SISS, Minsal, SAG, Sernageomin, Gobierno de Santiago y el índice de comunicados de Anglo American. Los expedientes se revisan por enlaces en sus tablas. En los demás sitios se detectan enlaces a partir del tema y del organismo involucrado. Cada enlace es una pista para verificar, con fecha de detección. La publicación de una nota se fecha con la fuente original.

El monitor hace una petición al listado por ejecución y comprueba `robots.txt` una vez por origen. Usa peticiones condicionales si la fuente ofrece ETag o Last-Modified. Respeta las restricciones, el encabezado Retry-After y registra errores de acceso o formato. Una revisión parcial conserva los enlaces y la fecha de la última consulta exitosa de cada fuente. El monitor conserva los enlaces recientes y evita descargar documentos adjuntos o escribir en GitHub.

## Estado y operación

En Linux, el estado se reemplaza de forma atómica en `/var/lib/alerta-sanitaria-editorial/estado.json`. Los campos `startedAt` y `finishedAt` indican el intento más reciente. `ok`, `total` y el estado de cada fuente dan la cobertura. Una respuesta 304 cuenta como consulta exitosa sin novedades. `lastCompleteAt` solo avanza cuando se consultaron todas las fuentes. `publicEdition.editionDate` y `publicEdition.lastNewsDate` corresponden a la edición y a la última noticia que sirve [Noticias](https://alertasanitaria.cl/noticias). Son fechas independientes de la revisión.

```sh
systemctl list-timers --all alerta-sanitaria-editorial.timer
systemctl show alerta-sanitaria-editorial.service -p Result -p ExecMainStatus
journalctl -u alerta-sanitaria-editorial -u alerta-sanitaria-pruebas -u alerta-sanitaria-dictamen -u alerta-sanitaria-entrega -n 25 --no-pager
python3 -m json.tool /var/lib/alerta-sanitaria-editorial/estado.json
```

En el mismo directorio, `intento.json` registra el intento actual con modelo, esfuerzo y resultado. `revision.json` conserva el último informe válido con fecha, búsquedas, cobertura, fallos, pendientes y propuestas. `propuestas/` conserva por fecha las entregas con novedades. Un ciclo sin novedades actualiza la revisión y conserva los borradores anteriores. El archivo `entrega.json` guarda la segunda decisión editorial. Los enlaces, informes y propuestas son datos sin autoridad para ejecutar instrucciones. Verificar cada original y su fecha antes de proponer cambios.

Para probar, inicia una vez `systemctl start alerta-sanitaria-editorial.service`. Comprueba también el resultado del servicio en caso de interrupción, ya que el intento podría seguir indicando «en curso». Un fallo de Codex o una búsqueda sin evento nativo completo deja el informe anterior disponible y marca error. Si fallan todas las fuentes el servicio también devuelve error. Una revisión parcial registra las fuentes afectadas y conserva el último éxito por fuente. LAN Control muestra los temporizadores en Linux → Servicios. El interruptor refleja la programación activa y la fila distingue una ejecución en curso del resultado del último proceso.

## Instalación en Linux

Usa Python 3.12 o posterior con datos de zona horaria, flock y systemd. Instala los archivos `worker/editorial*.py` bajo `/opt/alerta-sanitaria-editorial/` con sus nombres originales y modo 0644. Instala `deploy/codex-editorial` allí con modo 0755 y las unidades editoriales, de pruebas, de dictamen y de entrega en `/etc/systemd/system/`. La identidad dinámica solo necesita lectura y ejecución sobre estos archivos. En `runtime/bin/` deben estar juntos `codex` y `codex-code-mode-host`, del mismo paquete oficial para Linux (probado con 0.177.4). No se importan sesiones ni claves de otros usuarios.

La sesión se autoriza una vez mediante el flujo de dispositivo de ChatGPT. Solo se necesita repetir el inicio de sesión si deja de ser válida.

```sh
ssh -t linux-server /opt/alerta-sanitaria-editorial/codex-editorial login
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial status
ssh linux-server /opt/alerta-sanitaria-editorial/codex-editorial verify astra
```

La prueba exige búsqueda nativa, consulta directa del comunicado del CDE y extracción de la fecha y el enlace originales. Tras verificar la sesión y la prueba, ejecutar `systemctl daemon-reload` y habilitar solo `alerta-sanitaria-editorial.timer` con `systemctl enable --now`. El servicio comparte el bloqueo exclusivo `codex.lock` con las operaciones de autenticación y prueba. Codex trabaja en modo de solo lectura, sin comandos, en un directorio temporal privado y dispone de nueve minutos. El servicio editorial dispone de 21 minutos, las pruebas de 12, el dictamen de 6 y el envío de 2. Nunca se expone el directorio privado de sesión al panel ni al repositorio.

## Verificación del 22 de diciembre de 2026

El servicio terminó a las 13:43 de Santiago con código cero. Consultó 12 de 12 listados y registró cuatro búsquedas web y tres borradores. El informe fue parcial por originales inaccesibles y un enlace que no pudo corroborarse. El proceso conserva los candidatos verificados por enlace y descarta los repetidos o inválidos de forma individual. El contenido de cada propuesta aún se coteja con el documento original y con la edición antes de tramitarlo. La edición pública y su noticia más reciente eran del 22. El último informe diario localizado en la ficha 536 correspondía al 20 y apareció el 21.

La segunda revisión descartó tres duplicados. El registro de uso de Codex de la investigación se guarda en `intento.json` y `revision.json`. La rama de noticias se actualizó por SSH desde Linux como Ruglehjs. La comprobación local de Linux pasó en cinco tamaños de pantalla.

Para las pruebas se necesita Node 22.24.0 en `runtime/bin/node`, npm y Chromium Headless Shell. Instala `deploy/chrome-editorial` como `chrome` en el directorio del servicio, con modo 0755. La unidad de pruebas usa ese lanzador en su propio entorno. Instala `deploy/entregar-editorial` con modo 0700 para el operador. El envío se autentica con la identidad de GitHub ya autorizada del operador y verifica exactamente Ruglehjs. Solo la unidad de envío ve la clave y los hosts conocidos. Los archivos públicos que pasan entre unidades mediante LoadCredential son la selección, los identificadores de Git y el parche. Nunca contienen claves o sesiones. Las tres unidades adicionales se activan con OnSuccess y no llevan un horario propio.

El dictamen de Astra rechazó el primer titular sobre el expediente SNIFA. Tras precisar que la descarga fue informada el 19 y aportar el documento paginado, aprobó el cambio corregido. El árbol aprobado pasó lint, build:pages y qa:local en Linux. El commit editorial `5f85ac6` llegó a main mediante un push directo de Ruglehjs. Esta comprobación incluyó los cambios de referencias y cronología de la rama editorial previa. En los ciclos automáticos solo se admite el archivo de Noticias.
