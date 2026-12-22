# Alerta Sanitaria

Tablero ciudadano independiente para seguir el episodio de Los Bronces en la cuenca del Mapocho. Las alertas enlazan a la autoridad que las emitió. El estado de una vivienda o alimento no se deduce de una medición del río.

[Sitio](https://alertasanitaria.cl/) · [Cómo contribuir](CONTRIBUTING.md) · [Cloudflare Pages](https://alerta-sanitaria.pages.dev/) · [Mi zona](https://alertasanitaria.cl/zona) · [Fuentes](docs/fuentes.md) · [Operación y recuperación](docs/cloudflare.md)

## Desarrollo

Usa Node 22.19 o posterior de la rama 22, npm y Python 3.12 o superior con datos de zona horaria.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4297
```

El sitio se sirve en http://localhost:4297/. React, TypeScript, Vite, shadcn/ui estilo New York, Tailwind CSS v4 y Public Sans y Source Serif 4 locales. Los gráficos usan Chart de shadcn/ui y Recharts. La geometría de los mapas se dibuja a partir de datos geográficos documentados. El mapa y los gráficos se descargan por separado. No se requiere una clave de mapas.

## Verificación

```sh
npm run build:pages
cd .pages/site
npx wrangler@4.176.2 pages dev dist --ip 127.0.0.1 --port 4793 --kv APORTES
```

En otra terminal desde la raíz, con Google Chrome instalado, se puede verificar el sitio local y consultar la publicación de Pages.

```sh
PAGES_TEST=1 PREVIEW_URL=http://127.0.0.1:4793/ npm run qa
PAGES_TEST=1 PREVIEW_URL=https://alerta-sanitaria.pages.dev/ node --test tests/published.mjs
python3 -m venv .venv
.venv/bin/python -m pip install -r worker/requirements.txt
SNIFA_INTEGRATION=1 .venv/bin/python -m unittest discover -s tests -v
```

El build valida el esquema, el identificador de versión, la correspondencia del CSV, la cobertura geográfica y el informe regional. Las pruebas del navegador recorren las ocho secciones en cinco anchos. Las capturas y el resultado de axe quedan en `qa/`, fuera de la publicación. Las pruebas oficiales usan los ZIP 2071200009398 y 2071200009400 en `SNIFA_ARCHIVES` o `.cache/` si están presentes. De lo contrario los descargan de la SMA.

Para comprobar el dominio principal, usa `PAGES_TEST=1 PREVIEW_URL=https://alertasanitaria.cl/ node --test tests/published.mjs`. Esta prueba solo lee datos. Comprueba el HTML inicial, los filtros y la paginación de noticias, la versión de las mediciones y los enlaces públicos. La prueba de navegador simula el envío del formulario sin generar correos.

## Alcance

La revisión automática cubre la ficha 536 y los archivos de una serie concreta del titular. Noticias, alerta, mapas, fotos e informe del GORE se revisan manualmente. Linux revisa los anexos de la SMA cada seis horas, valida el conjunto, genera el HTML y lo publica en Cloudflare Pages. Los aportes nuevos se guardan en Cloudflare KV. Se conserva una [guía del respaldo de Netlify](docs/operacion.md). El servidor de desarrollo de Vite permite probar también la interfaz estática.

## Buscadores y vistas previas

Cloudflare Pages entrega las etiquetas de cada página en el HTML inicial. La navegación interna actualiza esas mismas etiquetas. La compilación genera `robots.txt` y `sitemap.xml` y comprueba las URL, los datos estructurados y las dimensiones reales de los JPEG. El dominio canónico de la compilación de Pages es `https://alertasanitaria.cl`. Si cambia, configura `VITE_SITE_URL` con el nuevo origen HTTPS antes de compilar.

La tarjeta de portada usa la misma [fotografía de Deensel](https://commons.wikimedia.org/wiki/File:Gran_Torre_Santiago_(39693576311).jpg) que el sitio, con encuadre adaptado y texto superpuesto ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)). Las demás tarjetas conservan la ilustración de `assets/cuenca.jpg`. Todas usan los textos de `src/cards.json` y las fuentes locales del sitio.

Ejecuta `npm run cards` con Chrome instalado cuando cambie el diseño. Guarda los JPEG generados en el repositorio. Al sustituir tarjetas ya publicadas, cambia la carpeta de versión en `scripts/cards.mjs` y `src/seo.ts` para renovar sus URL. El formato de Open Graph es 1200 × 630 y el de X es 1200 × 600. La información esencial queda en el cuadrado central.
