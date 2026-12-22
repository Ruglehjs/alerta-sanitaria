# Alerta Sanitaria

Tablero ciudadano independiente para seguir el episodio de Los Bronces en la cuenca del Mapocho. Las alertas enlazan a la autoridad que las emitió. El estado de una vivienda o alimento no se deduce de una medición del río.

[Sitio](https://alerta-sanitaria.netlify.app/) · [Cómo contribuir](CONTRIBUTING.md) · [Preview de revisión](https://revision--alerta-sanitaria.netlify.app/) · [Mi zona](https://revision--alerta-sanitaria.netlify.app/zona) · [Fuentes](docs/fuentes.md) · [Operación y recuperación](docs/operacion.md)

## Desarrollo

Usa Node 22.19 o posterior de la rama 22, npm y Python 3.12 o superior con datos de zona horaria.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4297
```

El sitio se sirve en http://localhost:4297/. React, TypeScript, Vite, shadcn/ui estilo New York, Tailwind CSS v4 y Public Sans y Source Serif 4 locales. Los gráficos usan Chart de shadcn/ui y Recharts. La geometría de los mapas se dibuja a partir de datos geográficos documentados. El mapa y los gráficos se descargan por separado. No se requiere una clave de mapas.

## Verificación

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4298 --strictPort
```

En otra terminal, con Google Chrome instalado, se puede usar el servidor anterior o el preview remoto.

```sh
npm run qa
PREVIEW_URL=https://revision--alerta-sanitaria.netlify.app/ npm run qa
PREVIEW_URL=https://revision--alerta-sanitaria.netlify.app/ node --test tests/published.mjs
python3 -m venv .venv
.venv/bin/python -m pip install -r worker/requirements.txt
SNIFA_INTEGRATION=1 .venv/bin/python -m unittest discover -s tests -v
```

El build valida el esquema, el identificador de versión, la correspondencia del CSV, la cobertura geográfica y el informe regional. Las pruebas del navegador recorren las ocho secciones en cinco anchos. Las capturas y el resultado de axe quedan en `qa/`, fuera de la publicación. Las pruebas oficiales usan los ZIP 2071200009398 y 2071200009400 en `SNIFA_ARCHIVES` o `.cache/` si están presentes. De lo contrario los descargan de la SMA.

Para comprobar la publicación en producción, ejecuta `node --test tests/published.mjs` sin definir `PREVIEW_URL`. Esta prueba solo lee datos. Comprueba el HTML inicial, los filtros y la paginación de noticias, la versión de las mediciones y los enlaces públicos. La prueba de navegador simula el envío del formulario sin generar correos.

## Alcance

La revisión automática cubre la ficha 536 y los archivos de una serie concreta del titular. Noticias, alerta, mapas, fotos e informe del GORE se revisan manualmente. El flujo de GitHub Actions comprueba cada seis horas los anexos de la SMA en Linux. El sitio usa Netlify Functions para generar el HTML y Netlify Blobs para conservar el último conjunto validado. El servidor de desarrollo de Vite permite probar también la interfaz estática.
