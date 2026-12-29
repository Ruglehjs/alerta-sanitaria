# Relieve, cauces y fotos regionales

Desde la raíz del proyecto, con Python 3.13, `curl` y `cwebp` 1.6.0 en el
`PATH`. La primera ejecución descarga los datos públicos. Las siguientes
reutilizan los originales en `qa/recorrido/`. El sitio sirve archivos locales.

```sh
python3.13 -m venv qa/recorrido/env
qa/recorrido/env/bin/python -m pip install numpy==2.6.0 Pillow==13.0.0 pyproj==3.8.0 shapely==2.2.0 rasterio==1.5.2
qa/recorrido/env/bin/python assets/territorio/relieve.py
qa/recorrido/env/bin/python assets/territorio/cauces.py
qa/recorrido/env/bin/python assets/territorio/regiones.py
qa/recorrido/env/bin/python assets/territorio/colores.py
cp qa/recorrido/relieve/cauces.json public/territorio/cauces.json
qa/recorrido/env/bin/python assets/territorio/colores.py --check
```

## Salidas y controles

- [relieve.py](relieve.py) verifica las huellas de los GeoTIFF y la cobertura de 18 referencias. Deja `relieve.f32` y `relieve.json` en `qa/recorrido/relieve/`. La malla del Mapocho tiene 2881 × 2161 nodos.
- [cauces.py](cauces.py) conserva las geometrías originales en `cauces.json`. [red.ts](../../src/recorrido/red.ts) enlaza los pasos registrados que tienen nodos comunes y ajusta la [confluencia en la planta](../../docs/recorrido.md#cómo-se-unen-los-cauces). En Pérez Caldera solo une con una guía discontinua las ventanas 1 y 4 del túnel que identifica el [anexo SMA, planilla 3.3, filas 14 y 17](https://snifa.sma.gob.cl/General/Descargar/2071200009400). En el río Blanco el paso largo sigue los nodos cartografiados del túnel.
- [regiones.py](regiones.py) genera nueve mallas de 513 × 513 en `qa/recorrido/regiones/`. Cada JSON conserva el sector y su referencia. `focus` es el centro del encuadre. Las [estaciones DGA](../../src/rios/estaciones.json) y las [fichas de mediciones](../../docs/mediciones-rios.md) mantienen su ubicación y fecha propias.
- [colores.py](colores.py) escribe `<id>.json`, `<id>-cauces.json`, `<id>-color.webp` y `<id>-altitud.webp` en `public/territorio/`. La fecha y la fuente corresponden a la foto. Se descartan escenas con huecos de cobertura, nubes o sombras de nube detectadas por SCL a 100 m de los cauces. `--check` contrasta registros, trazados, dimensiones, peso y cotas con los archivos locales, sin red.

Las mallas usan Float32 little endian en metros sobre EGM2008. El origen es el nodo noroeste. El paso es un segundo de arco. Los límites WGS84 incluyen los nodos extremos en orden oeste, sur, este y norte. Los trazados usan pares de longitud y latitud. En el WebP de altura, la cota redondeada es `256 × R + G − 512` con canales de 8 bits.

## Vistas regionales de respaldo

[vistas_regiones.py](vistas_regiones.py) genera nueve fotogramas en Blender
4.5 LTS con las cotas y fotos de `public/territorio/`. Cada escena conserva la
fecha de adquisición de su foto. Se usa el encuadre inicial de
[`regionalFrame`](../../src/recorrido/camara.ts), sin desplazamiento, con 51°
de campo vertical y proporción 1,6. La bruma suaviza el borde de la malla.
Las líneas de los cauces y las señales se dibujan en el visor.

Desde la raíz, con Node 22, las dependencias de `npm ci` y `cwebp` disponibles,
ejecutar los siguientes comandos. Si se usa CPU, omitir `--gpu`. Si Blender
corre en otra máquina, traer sus PNG y JSON juntos a la carpeta de trabajo.

```sh
blender -b --factory-startup --python-exit-code 1 --python assets/territorio/vistas_regiones.py -- --gpu --dest qa/recorrido/vistas-regiones/finales
node assets/territorio/exporta_regiones.mjs qa/recorrido/vistas-regiones/finales
node assets/territorio/exporta_regiones.mjs qa/recorrido/vistas-regiones/finales --check
```

[exporta_regiones.mjs](exporta_regiones.mjs) comprueba la foto, las alturas
y cinco puntos proyectados por cámara antes de copiar los WebP de 1600 × 1000
a `public/territorio/vistas/`. Con `--check` compara las vistas ya exportadas
con sus PNG de Blender y repite las comprobaciones sin escribir archivos.

## Cauces y marcadores de las vistas sin WebGL

[agua_vistas.mjs](agua_vistas.mjs) genera los 21 archivos locales de
`public/territorio/vistas/agua/`. Usa el `dem.npy` original de Blender para
las 12 paradas del Mapocho y las alturas WebP sin pérdida de las otras nueve
cuencas. Si falta la malla del Mapocho, se genera con el primer comando a
partir de los insumos del relieve y de la [imagen satelital](satelite.py).

```sh
qa/recorrido/env/bin/python assets/territorio/capas.py qa/recorrido
node assets/territorio/agua_vistas.mjs
node assets/territorio/agua_vistas.mjs --check
```

Regenerar los trazos después de modificar cámaras, alturas, cauces o puntos
de referencia. El script usa las funciones de cámara, recorrido y marcadores
del visor. Cada JSON contiene `paths` y `pins` en un `viewBox` de 1600 × 1000,
sin desplazamiento. Cada trazo conserva el orden de los puntos, su función
y, si corresponde, `wavesOnly`. La conducción sólo aparece en Neutralización.
La interfaz decide el color y el movimiento.

Los rayos se recortan contra la malla de elevaciones para ocultar los tramos
detrás de los cerros. El modo `--check` contrasta la visibilidad de una muestra
con perfiles cada 50 cm, exige menos de 0,7 px de desviación en los trazos
simplificados y compara cada archivo con el resultado regenerado en memoria.

## Fuentes y créditos

- [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/), modelo de superficie histórico de DLR y Airbus facilitado por la Unión Europea y la ESA. Conserva el [aviso de adaptación](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) completo de `CREDIT` en [relieve.py](relieve.py).
- [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), trazados bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Corte de [Overpass](https://overpass-api.de/) del 25 de diciembre de 2026, 15:38:59 UTC. Véase el [criterio de selección de tramos](../../docs/mapa-rios.md).
- [Sentinel-2 L2A Collection 1 en Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a), bandas B04, B03 y B02 en color natural. [Contains modified Copernicus Sentinel data 2026](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice#page=2).

Las capas muestran el territorio. No permiten inferir la calidad del agua, el caudal ni la trayectoria de una descarga.
