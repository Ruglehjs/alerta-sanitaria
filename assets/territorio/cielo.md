# Visibilidad del cielo en el relieve

La máscara indica cuánto cielo queda visible sobre el horizonte local. Un valle encajonado recibe menos luz ambiente que una cumbre despejada. Es una ayuda de iluminación. No representa la sombra del sol a una hora determinada, la nubosidad ni la calidad del agua.

## Uso en el visor

El Mapocho usa `cielo.webp`. Cada otra zona usa `<id>-cielo.webp`. Cargar solo la del sector activo, como textura lineal R8 con filtro bilineal, niveles reducidos y bordes limitados. Leer el canal rojo sin conversión sRGB. **1 significa cielo libre y 0 significa obstrucción total**. Esta escala es inversa a la de la sombra de contacto de las obras.

El raster empieza en la esquina noroeste. Las columnas avanzan al este y las filas al sur. El centro del primer y del último píxel de cada eje corresponden a los límites del sector. Si la carga conserva el orden de las filas, la siguiente expresión convierte las coordenadas del visor al centro del píxel correcto. La curva de atenuación es un punto de partida visual. Conviene aplicarla solo a la iluminación ambiente y conservar la luz solar y las señales del agua.

```glsl
vec2 size = vec2(textureSize(skyMap, 0));
vec2 grid = vec2(uv.x, 1.0 - uv.y);
float visible = texture(skyMap, (grid * (size - 1.0) + 0.5) / size).r;
ambient *= mix(0.52, 1.0, smoothstep(0.56, 0.965, visible));
```

Mientras se descarga o si falla la carga, usar 1. El valor interpolado en el nivel base es aproximadamente 0,70 en la planta de neutralización, 0,64 en Paso Marchant y 0,81 en San Enrique.

## Regeneración y pruebas

[El script](cielo.py) usa los originales preparados con [capas.py](capas.py) y [regiones.py](regiones.py) según la [guía de capas](capas.md). El Mapocho requiere `qa/recorrido/capas/dem.npy`. Cada zona adicional usa `qa/recorrido/regiones/<id>.f32`. Las alturas originales están en metros sobre EGM2008. Todas las entradas son locales.

Desde la raíz del proyecto, con Python 3.13, NumPy 2.6.0, SciPy 1.18.1, Pillow 13.0.0 y libwebp 1.6.0, ejecutar los siguientes comandos.

```sh
qa/recorrido/env/bin/python assets/territorio/cielo.py
qa/recorrido/env/bin/python assets/territorio/cielo.py --check
qa/recorrido/env/bin/python assets/territorio/cielo.py --sector mapocho --check
```

La opción `--check` regenera las máscaras en memoria y compara el canal R decodificado. Contrasta también cada malla con las cotas del visor, verifica un plano y una rampa de pendiente conocida y controla el peso, la memoria y el error de compresión. Si cambia libwebp, revisar las diferencias antes de regenerar.

## Cálculo y límites

Desde cada nodo seleccionado se observa el relieve en 16 direcciones uniformes. Se consultan distancias de 32, 64, 128, 256, 512 y 1.024 m, con interpolación bilineal sobre la malla completa. Para cada dirección se toma la mayor pendiente positiva `p`. La fracción de ángulo sólido visible es el promedio de `1 − p / √(1 + p²)` en las 16 direcciones. Se mide sobre el plano horizontal, sin ponderación por la inclinación de la ladera. El último radio aporta información de laderas opuestas en las quebradas anchas.

El Mapocho se muestrea cada tres nodos reales. En las regiones se usa un nodo de cada dos para conservar los extremos de las mallas de 513 × 513. Se aplica un filtro gaussiano de desviación estándar 0,7 píxeles en la malla de salida y se exporta a gris de 8 bits en WebP con pérdida, calidad 75. El error absoluto medio del Mapocho es 0,0098 en la escala de 0 a 1. El cálculo omite muestras fuera del recorte. Puede sobrestimar el cielo visible en los bordes. La máscara no añade edificaciones al modelo de superficie.

La base es [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/). Se conserva el aviso de adaptación de [relieve.py](relieve.py) y la [licencia de Copernicus](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM).

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## Calibración

Los percentiles se calculan después de decodificar el WebP. El Mapocho mide 625 × 577 y ocupa 480.409 bytes en R8 con todos sus niveles reducidos, unos 0,458 MiB. Cada zona adicional mide 257 × 257 y ocupa 87.894 bytes, unos 0,084 MiB. Las cifras excluyen la memoria temporal del decodificador y la gestión interna de la GPU.

| Sector | WebP en bytes | P5 | P25 | P50 | P75 | P95 |
|---|---:|---:|---:|---:|---:|---:|
| Mapocho | 27.404 | 0,678 | 0,749 | 0,804 | 0,859 | 0,949 |
| Aconcagua | 3.714 | 0,816 | 0,890 | 0,937 | 0,969 | 1,000 |
| Blanco | 5.298 | 0,635 | 0,706 | 0,753 | 0,800 | 0,855 |
| Choapa | 2.882 | 0,788 | 0,898 | 0,973 | 0,992 | 1,000 |
| Cruces | 4.142 | 0,784 | 0,890 | 0,945 | 0,973 | 0,988 |
| Damas | 2.002 | 0,922 | 0,965 | 0,976 | 0,980 | 0,992 |
| Estrecho | 4.344 | 0,686 | 0,749 | 0,784 | 0,816 | 0,871 |
| La Ligua | 3.612 | 0,800 | 0,886 | 0,941 | 0,969 | 0,988 |
| Loa | 1.248 | 0,906 | 0,973 | 0,988 | 0,992 | 0,992 |
| Maipo | 2.694 | 0,867 | 0,937 | 0,969 | 0,980 | 1,000 |
