# Vuelo de Los Bronces al Mapocho

Abre `qa/recorrido/vuelo/San-Francisco-vuelo.blend` en Blender 4.5 LTS. En la vista de cámara, selecciona Previsualización de materiales o Renderizado y reproduce desde el fotograma 1. El movimiento está guardado en la escena y funciona con la ejecución automática de scripts desactivada.

La cámara **Vuelo continuo** recorre 12 lugares en 48 segundos. Las otras 12 cámaras se conservan como referencias editables. Las marcas de la línea de tiempo señalan los encuadres originales, sin cambiar la cámara activa. La imagen de Sentinel-2 está empaquetada. En el editor de texto de Blender se incluyen los créditos y las limitaciones.

## Reproducir la copia

Desde la raíz del proyecto, con las dependencias de Node instaladas y Blender en el PATH, parte del máster `qa/recorrido/entrega/San-Francisco.blend` creado con [escena.py](escena.py) y la opción `--save`. El primer comando toma la trayectoria y la red de cauces del sitio. El segundo abre el máster, reemplaza las cintas de agua en memoria y guarda otra escena en la carpeta del vuelo. El tercero vuelve a abrir esa copia y renderiza cuadros de control.

```sh
node assets/territorio/vuelo.mjs
blender -b --factory-startup --disable-autoexec qa/recorrido/entrega/San-Francisco.blend --python-exit-code 1 --python assets/territorio/vuelo.py -- qa/recorrido/vuelo/vuelo.json
blender -b --factory-startup --disable-autoexec qa/recorrido/vuelo/San-Francisco-vuelo.blend --python-exit-code 1 --python assets/territorio/vuelo.py -- qa/recorrido/vuelo/vuelo.json --check --frames 96 337 385 481 529 533 577 625 721 852 964 1057
```

En un equipo con CUDA añade `--gpu` al último comando. Por defecto las pruebas usan cinco muestras a la mitad de la resolución. Para resolución completa usa `--scale 100 --samples 16`. Los ajustes de las pruebas se aplican en memoria. El control de reapertura deja `control-reapertura.json` junto al archivo y comprueba las texturas, cámaras, posiciones, giros y señales en los 1.152 fotogramas.

## Trayectoria y señales

[vuelo.mjs](vuelo.mjs) compila en memoria [la ruta del visor](../../src/recorrido/camara.ts) y [su proyección](../../src/recorrido/geografia.ts) mediante esbuild. A 24 fps, cada lugar ocupa 96 fotogramas. El progreso es `clamp((n - 1) / 96 - 0.5, 0, 11)`. Los encuadres de referencia caen a mitad de cada intervalo. Se centra la imagen sin el desplazamiento reservado a los textos de la interfaz. [vuelo.py](vuelo.py) interpola la altitud en el relieve del máster y registra un cuaternión por fotograma para evitar saltos de orientación.

Entre Paso Marchant y Yerba Loca, una ladera se interpone en la visual al fondo del valle. El visor eleva la cámara y su objetivo en paralelo hasta 18 metros durante parte del trayecto. El ajuste empieza y termina suavemente, con las mismas posiciones en las paradas. El vuelo exporta esta corrección y añade tres claves de altura entre cada par de cuadros de ese tramo para seguir el relieve al interpolar. La comprobación revisa la visual hasta el 99,5 % de la distancia al objetivo y considera las dos diagonales posibles de cada celda.

El rojo se limita a la quebrada La Disputada junto al muro durante los cuadros 289 a 384 y a la conducción informada durante los cuadros 481 a 576. El borde de la marca del muro se suaviza entre 32 y 62 píxeles en un encuadre de referencia de 1440 × 900. El ancho, el color y la velocidad de las estelas son ilustrativos. No expresan caudal, concentración ni extensión de una descarga. Revisa las [fuentes de las obras](mina.md) y las [capas del territorio](capas.md).

El material del suelo conserva la imagen de Sentinel-2. En los acercamientos mezcla el color del suelo con tonos según la pendiente. El grano de roca usa dos escalas de ruido ancladas al terreno y pierde contraste al alejar la cámara. Es un acabado ilustrativo que modifica el color y la iluminación de la superficie, sin desplazar la malla. En las cintas, la distancia al borde modela los reflejos estrechos de la corriente. El ajuste de color de Blender es Khronos PBR Neutral.

## Continuidad de los cauces

El exportador aplica [la red de visualización del visor](../../src/recorrido/red.ts) a `cauces.json` y `obras.json`. Conserva los originales de las descargas. Los pasos cortos se unen sobre sus propios ejes cartográficos y comparten la fase del pulso. La Disputada y Dolores coinciden en el punto informado en la tabla 1 de los anexos 2 y 3. La conducción termina unos 3,7 m antes de ese punto. El remate se redondea hacia dentro de la cinta, sin prolongar el eje del plano.

El trazo celeste discontinuo entre las ventanas del túnel permanece quieto. Solo indica una conexión entre las ubicaciones que constan en la planilla 3.3, hoja PuntosMonitoreo, filas 14 y 17. No representa un cauce en superficie, una dirección verificada ni el trazado interior.

Para mantener la lectura a través de la trampa de piedras, el muro y los caminos, el script proyecta cada perfil de la cinta sobre las caras del terreno y las obras. Aplica un realce local y suaviza la entrada y la salida de la obra. La altura del dibujo carece de significado hidráulico. El informe de control registra la separación respecto de los obstáculos en el centro de las cintas. El control también comprueba los extremos, la continuidad de las caras y la presencia de las señales solo en sus intervalos. La exportación falla si se corta la conexión entre la salida de Pérez Caldera y San Enrique.
