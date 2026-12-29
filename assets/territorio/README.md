# Escena de Los Bronces y el alto Mapocho

La [guía del recorrido](../../docs/recorrido.md) identifica el origen y los límites de cada afirmación. El relieve procede de Copernicus GLO-30 y los colores de una toma Sentinel-2C del 28 de noviembre de 2026. La escena usa un plano local en kilómetros, con el norte en el eje Y y la altura en el eje Z. El modelo de superficie tiene otra fecha que la imagen. Los techos y los estanques tienen alturas ilustrativas.

Los 12 encuadres se definen una sola vez en [encuadres.json](../../src/recorrido/encuadres.json). Cada fila contiene centro WGS84 en longitud y latitud, distancia en km, rumbo en grados desde el norte e inclinación respecto de la horizontal. La cámara usa un campo de visión vertical de 51 grados. El visor ajusta el encuadre al espacio que dejan el texto y la barra de navegación.

## Preparar el terreno

Desde la raíz del proyecto, instala las dependencias, descarga el relieve y los cauces según [capas.md](capas.md) y genera y verifica las obras según [mina.md](mina.md). Los archivos intermedios quedan en `qa/recorrido`. Para reutilizar el modelo revisado basta con conservar los JSON de `public/territorio`. Para volver a extraer las líneas de los informes, pasa los ZIP originales de los anexos 2 y 3 del [expediente de la SMA](https://snifa.sma.gob.cl/General/Descargar/1107458100) a [conduccion.py](conduccion.py), en ese orden. El programa comprueba las huellas y el número de vértices.

```sh
qa/recorrido/env/bin/python assets/territorio/satelite.py qa/recorrido/imagen
qa/recorrido/env/bin/python assets/territorio/capas.py qa/recorrido
qa/recorrido/env/bin/python assets/territorio/capas.py qa/recorrido --blender
cp src/recorrido/encuadres.json public/territorio/{mapocho,mina,cauces,obras}.json qa/recorrido/capas/
```

La malla completa se guarda como `dem.npy` y la textura como `sentinel.png`. La web solo solicita el panorama, los archivos del sector activo y los objetos que necesita. El motor usa el mismo origen y las mismas alturas para el cauce, el terreno y los puntos. Las cotas de los parches se almacenan en dos canales WebP sin pérdida.

## Renderizar en Blender 4.5 LTS

En el equipo de renderizado se necesitan [escena.py](escena.py) y los siete insumos anteriores. El cálculo con CUDA se activa mediante `--gpu`. Omite esa opción para ejecutar en CPU.

```sh
blender -b --factory-startup --python-exit-code 1 --python assets/territorio/escena.py -- --gpu --source qa/recorrido/capas --dest qa/recorrido/entrega --save --width 1920 --samples 16
qa/recorrido/env/bin/python assets/territorio/vistas.py qa/recorrido/entrega
node assets/territorio/agua_vistas.mjs
node assets/territorio/agua_vistas.mjs --check
```

La opción `--save` genera `San-Francisco.blend` con la textura incorporada. Hay una cámara por parada. La línea de tiempo cambia de cámara cada 96 fotogramas a 24 fps. El agua animada está en la colección 04. El tiempo de la animación sirve para recorrer la escena y no corresponde a las horas de la contingencia. El archivo contiene las fuentes en el bloque de texto «Fuentes y alcance».

Los PNG se renderizan sin la corriente. La web dibuja el agua una sola vez, mediante WebGL 2 o con los trazados SVG alineados a cada cámara de Blender. Para cambiar un encuadre, vuelve a producir su PNG con `--stops`, convierte las vistas y regenera los trazados. No publiques los TIFF, los PNG intermedios ni el archivo de Blender en la web.

Las nueve cuencas regionales usan el procedimiento de [capas.md](capas.md). Los íconos de los accesos y las cinco categorías se mantienen en 2D.

## Vuelo, iluminación y fotografías

El [vuelo continuo](vuelo.md) recorre las doce paradas en 48 segundos. Usa el mismo relieve y los mismos encuadres que la portada. Las instrucciones incluyen cómo volver a calcular la trayectoria y comprobar que la cámara pase por encima de la superficie. El archivo de Blender queda fuera del sitio.

La [máscara de cielo](cielo.md) modula la luz ambiente de las laderas. En el visor, el filtro de suavizado se aplica al paisaje y se reutiliza ese fondo mientras solo cambia la corriente. El agua y los puntos se dibujan después para conservar la nitidez. Los [créditos de las fotografías de Mediciones](fotos.md) incluyen los originales, las licencias y el recorte de cada imagen.

## Lectura y derechos

- El examen de cada aviso o muestra parte de su lugar y fecha. La animación no modela concentración, caudal ni dispersión.
- © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright). Los trazados derivados se distribuyen bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Contains modified Copernicus Sentinel data 2026.
- Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.
- El detalle de las obras, las huellas de edificios y sus condiciones está en [mina.md](mina.md). Los créditos se consultan en **Más → Fuentes → Recorrido en 3D**.
- El filtro de bordes adapta [glsl-fxaa](https://github.com/mattdesl/glsl-fxaa) a WebGL 2. Se conserva la [licencia](../../public/territorio/glsl-fxaa-LICENSE.txt) en la edición pública.
