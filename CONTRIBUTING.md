# Cómo contribuir a Alerta Sanitaria

Para proponer un cambio, crea un fork, abre una rama y envía un pull request a `main`. La persona responsable del proyecto revisa las propuestas antes de incorporarlas. Para compartir una fuente sin usar GitHub, usa [Contacto](https://alertasanitaria.cl/contacto).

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

## Contacto en producción

Cloudflare Pages guarda cada aporte en KV y lo remite al formulario `aportes` de Netlify. Mantén activo el [formulario de Netlify](public/aportes.html) con su notificación de correo verificada. El destinatario se configura en Netlify y queda fuera del código público. El sitio confirma el envío cuando Netlify acepta el aporte. Las pruebas locales simulan esa respuesta y no envían correos.

## Antes de enviar el pull request

Ejecuta el análisis estático y la compilación con sus pruebas. Para el recorrido de la interfaz necesitas Google Chrome.

```sh
npm run lint
npm run build:pages
npm run qa:local
```

Si cambias la interfaz, incluye capturas de móvil y escritorio en modo claro y oscuro. Describe cómo comprobar la interacción con teclado. Para renovar las imágenes del README, ejecuta `npm run docs:images` después de compilar. Comprueba la fecha de revisión, los hitos y los datos del ejemplo antes de incluir las capturas.

Si modificas el procesamiento de datos, ejecuta también las pruebas con Python 3.12 o superior.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r worker/requirements.txt
.venv/bin/python -m unittest discover -s tests -v
```

Para incluir las pruebas de integración, antepón `SNIFA_INTEGRATION=1` al último comando. Estas pruebas buscan dos archivos en `SNIFA_ARCHIVES` o, por defecto, en `.cache/`. Si faltan, los descargan de la SMA.

Los pull requests pueden generar **vistas previas públicas**. Revisa que el código, los datos y las capturas no contengan información privada. Abrir un pull request no modifica el sitio principal.
