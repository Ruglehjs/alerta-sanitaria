# Mapa de ríos de Chile

La vista de `/rios` ubica los tramos con ficha en el sitio. La animación muestra en qué sentido corre el agua. Su velocidad es ilustrativa. El brillo identifica la selección. El mapa no mide el caudal, la calidad del agua ni la extensión de una descarga.

La región de cada ficha es la del caso estudiado. El cauce puede atravesar otras regiones. Por ejemplo, el caso del Maipo se consulta en Valparaíso. La lista usa la misma toma que la portada inicial de cada río. La fecha es la de la muestra y puede variar entre ríos.

## Cartografía del 25 de diciembre de 2026

- Los [trazados simplificados](../public/geo/cauces.json) provienen de [© colaboradores de OpenStreetMap, ODbL 1.0](https://www.openstreetmap.org/copyright). La [consulta de Overpass](../scripts/atlas.ql) fija las 115 vías y el corte de las 12:38:59 de Chile continental (UTC−3). Se respeta el [sentido de las vías de agua](https://wiki.openstreetmap.org/wiki/Tag:waterway%3Driver). La base adaptada se distribuye bajo la [misma licencia](https://opendatacommons.org/licenses/odbl/1-0/).
- Las [regiones](../src/rios/regiones.json) proceden de [Natural Earth, Admin 1, escala 1 a 10 millones](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), versión 5.1.1, dominio público. Se conserva la [proyección de Chile continental](../scripts/regions.py). Los límites son orientativos. La escala horizontal se calcula a la latitud central del encuadre.
- El relieve se calculó con las alturas de [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), con datos de la NOAA (ETOPO1) y del USGS (SRTM y GMTED2010). Véanse las [fuentes y atribuciones de Mapzen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). El sombreado viene del noroeste. La vista general, los cuatro recortes de detalle y los trazados se sirven desde este sitio.

## Uniones y vacíos

El [generador](../scripts/atlas.py) recorre nodos enlazados en el orden de la corriente. Simplifica cada tramo con una tolerancia de 0,018 unidades del plano de 150 × 630. El primer y el último nodo delimitan el tramo representado. No siempre corresponden al nacimiento y la desembocadura.

- El Blanco de Los Andes comparte el nodo 2379421429 con el Juncal. El inicio del Aconcagua sigue el [Decreto 41 del Ministerio del Medio Ambiente, tabla 1, AC-1, p. 5](https://planesynormas.mma.gob.cl/archivos/2023/proyectos/DS_41_NSCA_rio_Aconcagua.pdf#page=5). En OpenStreetMap una parte de ese tramo figura como Juncal. El Blanco incluye vías sin nombre conectadas al curso principal.
- El Mapocho se une al Maipo en el nodo 13228390749. El Maipo conserva dos trazados separados entre los nodos 6309869528 y 6309828097. La selección de vías no aporta una conexión dirigida entre ellos.
- Para el Estrecho se usa la [vía 1343853749](https://www.openstreetmap.org/way/1343853749). El inventario de estaciones de calidad de la DGA de septiembre de 2026 no incluye una estación del Estrecho.
- La [regresión de ubicación](../tests/atlas.test.mjs) contrasta los trazados con las [40 estaciones DGA](../src/rios/estaciones.json) y con Los Almendros en el Mapocho. Las marcas que conectan los nombres al mapa indican puntos del cauce. Las ubicaciones de muestreo se consultan en cada ficha.

## Reproducción

Desde la raíz del proyecto, con Python, NumPy 2.5.5, Shapely 2.2.0, tifffile 2026.12.12 y cwebp 1.6.0 disponibles, ejecuta lo siguiente para rehacer los archivos locales. No se requiere este paso para compilar el sitio.

```sh
mkdir -p .cache/atlas
curl -fsSL -A 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/contacto)' \
  --get --data-urlencode 'data@scripts/atlas.ql' \
  https://overpass-api.de/api/interpreter -o .cache/atlas/verified.json
python scripts/atlas.py
node --test tests/atlas.test.mjs
```

Los GeoTIFF se guardan en `.cache/atlas/tiles`. La lista `WINDOWS` contiene el nivel, el centro, la superficie y la densidad de cada recorte. Si se cambia la fecha de la consulta, hay que volver a revisar los nodos de los extremos y las confluencias en la cartografía de ese corte. Un tramo desconectado interrumpe la generación.
