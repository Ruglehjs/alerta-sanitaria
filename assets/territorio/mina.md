# Obras de Los Bronces en 3D

La malla ubica obras declaradas por Anglo American Sur y conserva la procedencia de cada grupo. Las alturas, los acabados y el ancho de los trazos son ilustrativos. La reconstrucción no permite inferir niveles de agua, caudales ni el recorrido de una descarga.

## Generar y comprobar

Ejecuta desde la raíz con el entorno de [capas.md](capas.md), Python 3.13 y `curl`. El generador reutiliza los datos de `qa/recorrido/` y descarga las vías que falten de OpenStreetMap.

```sh
qa/recorrido/env/bin/python assets/territorio/relieve.py
qa/recorrido/env/bin/python assets/territorio/mina.py qa/recorrido
qa/recorrido/env/bin/python assets/territorio/mina_pruebas.py qa/recorrido
```

El resultado es `qa/recorrido/mina/mina.json`. El visor usa la copia revisada en `public/territorio/mina.json`. Los vértices contienen longitud y latitud WGS84 y altura en metros EGM2008. Cada material lleva su color sRGB y los índices de sus triángulos. Las pruebas verifican 19 grupos, 38 referencias de superficie y tres caminos interiores. También comprueban que la inspección de la SMA esté separada de la planta.

Para revisar las cámaras en Blender 4.5 LTS, con `blender` en el PATH, genera el recorte de imagen y de relieve. La escena editable y las vistas quedan junto al JSON. Usa `--render todas` para ver los demás sectores.

```sh
qa/recorrido/env/bin/python assets/territorio/satelite.py qa/recorrido/imagen
qa/recorrido/env/bin/python assets/territorio/mina.py qa/recorrido --blender
blender -b --factory-startup --python-exit-code 1 --python assets/territorio/mina_blender.py -- qa/recorrido/mina --render muro neutralizacion clarificador
```

## Fuentes y límites

- [Expediente de la SMA](https://snifa.sma.gob.cl/General/Descargar/1107458100), consulta del 29 de diciembre de 2026. El Anexo 2 contiene la respuesta al acta del 26 de noviembre, tabla 1, pp. 5 a 7. Del KMZ del punto 2 provienen siete huellas y tres caminos. El Anexo 3 contiene la respuesta al acta del 1 de diciembre, tabla 1, pp. 2 y 3, y punto 2, p. 7. Su KMZ agrega 31 referencias, entre ellas los dos polígonos de neutralización, el clarificador, el espesador y sus pasarelas. Se conservaron una vez las seis obras repetidas. Los archivos indican coordenadas sin cota constructiva ni licencia abierta declarada.
- [Fiscalización de la SMA, p. 26](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=26). El acceso de la planta está en E 375339, N 6328598, UTM 19S. Es el punto de inspección. La salida del líquido queda sin ubicar en esta malla.
- [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) aporta la superficie histórica, con resolución aproximada de 30 m. La [escena Sentinel-2 del 28 de noviembre de 2026](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2C_T19HCD_20261128T144108_L2A) aporta color y referencias visuales de 10 m para las plantas de molienda. Los créditos completos acompañan el JSON y la escena.
- [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, corte del 25 de diciembre de 2026. Se usan el contorno de referencia del rajo y vías privadas. En Confluencia se contrastaron cubiertas de [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) con Sentinel-2. Rige [CDLA Permissive 2.0](mina-cdla.txt).

Para cotejar el extracto incluido con los KMZ originales, descomprime los archivos del punto 2 de cada respuesta y ejecuta el siguiente comando en el orden indicado. [mina_anexos.py](mina_anexos.py) verifica las sumas SHA-256, compara las huellas de [mina-huellas.json](mina-huellas.json) y regenera [mina-anexos.json](mina-anexos.json).

```sh
qa/recorrido/env/bin/python assets/territorio/mina_anexos.py \
  "Anexo 2 Asociados a incidentes 25-11.kmz" "2026-12-10_OIAS_SOLICITADAS_SMA_SF_.kmz"
```

## Sombras del visor

[El generador](sombras.py) usa la malla integrada en `public/territorio/mina.json`, la grilla de `mapocho.json` y el relieve de `bronces-altitud.webp`. Ejecuta desde la raíz con el entorno anterior y SciPy. El control regenera la máscara en memoria, coteja cada píxel y comprueba que las sombras sigan unidas a las obras.

```sh
qa/recorrido/env/bin/python -m pip install scipy==1.18.1
qa/recorrido/env/bin/python assets/territorio/sombras.py
qa/recorrido/env/bin/python assets/territorio/sombras.py --check
```

Solo las obras con volumen de San Francisco y Confluencia proyectan sombras. Se calcula la profundidad de los triángulos desde el noroeste y se compara con el terreno. La penumbra se ensancha con la distancia a la base. La luz y la oclusión son ilustrativas y carecen de hora de referencia.

[La máscara](../../public/territorio/sombras.webp) tiene 2048 × 2048 píxeles. [Sus límites](../../public/territorio/sombras.json) son los bordes externos en orden oeste, sur, este, norte, con la primera fila al norte. En WebGL 2, carga el canal rojo como `R8` y usa interpolación lineal con la coordenada vertical invertida, igual que en la foto. Cero conserva la luz del terreno y uno indica oclusión máxima. Aplícala al terreno solo cuando la malla esté visible.
