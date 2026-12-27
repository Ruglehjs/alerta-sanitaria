# Publicaciones de Alerta Sanitaria

Una persona que recibe una sola lámina por teléfono debe entender **qué pasó, dónde, cuándo y qué permite concluir la evidencia**. Escribe en español de Chile, con frases cortas. Identifica quién midió, quién hizo una declaración y qué verificó la autoridad.

Usa el [carrusel del Maipo](maipo-upla-pucv-26-dic/vista-previa.png) como referencia para mediciones y el [de Los Bronces](mapocho-contraste/vista-previa.png) para investigaciones documentales. Las carpetas de campañas anteriores conservan sus diseños originales.

![Portada, cinco hallazgos y cierre del Maipo con el marco vigente](maipo-upla-pucv-26-dic/vista-previa.png)

## Marco común

| Elemento | Composición para un PNG de 1080 × 1350 px |
| --- | --- |
| Formato | Vertical 4:5. Márgenes laterales de 62 px y superior de 52 px. Comprueba el resultado a 360 × 450 px. |
| Arriba a la izquierda | [Logo rojo](../../public/gota.svg) de 70 × 70 px. A 14 px, **alertasanitaria.cl** en minúsculas, IBM Plex Sans de 38 px, peso 630, en el color del texto. El dominio aparece una sola vez. |
| Arriba a la derecha | Una etiqueta breve en mayúsculas, de 34 px. Deja al menos 32 px libres entre el dominio y la etiqueta. Acorta el texto si falta espacio. |
| Título | Barlow Condensed 700, en torno a 98–111 px. Una o dos líneas. Destaca la palabra o cifra que cambia la lectura. |
| Texto y gráfico | IBM Plex Sans de 42–46 px para el texto. Como punto de partida, 40–49 px para las cifras y rótulos del gráfico. Mantén juntos el número y su unidad. |
| Pie | Línea fina de 2 px, 26 px de separación y referencia a la izquierda en 33 px. Borde inferior a 49 px. Reserva al menos 25 px libres sobre la línea. |

Los carruseles usan fondo oscuro, texto claro y amarillo. Usa los colores de [themes.css](../../src/themes.css). Mantén el logo rojo en los carruseles. En las descargas de **Compartir** del sitio, el logo y la curva siguen la [paleta activa](../../docs/interfaz.md#cambiar-los-colores) y el modo elegido por el visitante. El color acompaña una palabra, un valor o una posición que también explique el resultado.

## Cómo contar la historia

1. **Portada.** Una pregunta concreta o un hecho atribuible, el lugar destacado y una bajada que entregue el hallazgo principal. Arriba, contexto y fecha. Al centro, una foto real del lugar a todo el ancho, con fundido en los bordes. Al pie, «5 hallazgos →» si hay cinco. Usa la cantidad real.
2. **Hallazgos.** Cada lámina resuelve una pregunta. La etiqueta «Hallazgo 1 de 5» cuenta solo las láminas interiores. Incluye lugar y fecha, un titular completo, la evidencia visual y una aclaración si hace falta. Al pie, institución y documento, figura, página o fila. Evita repetir el titular en tres tamaños.
3. **Cierre.** Etiqueta «Fuentes». Agrupa los originales por institución, fecha y aporte. Explica el método, qué se cotejó y qué sigue pendiente. Al pie, la fecha de corte. Mantén el tono de una iniciativa ciudadana, sin publicidad, QR ni llamados a seguir la cuenta.

El número de hallazgos depende de la evidencia. Cuenta la portada y el cierre por separado.

### Descripción para Instagram

Escribe en texto plano, sin negritas de Markdown ni emojis. Abre con el dato o la pregunta que explica por qué importa el post. En uno o dos párrafos breves sitúa el caso y aclara el alcance. Deja el detalle de cada hallazgo en las láminas. Añade el enlace directo al original y, si corresponde, el crédito fotográfico. Prepara aparte un [texto alternativo por imagen](maipo-upla-pucv-26-dic/texto-alternativo.txt) con los valores y las diferencias que muestra el gráfico.

## Compartir desde el sitio

**Cada descarga debe entenderse por sí sola.** Sigue los [ejemplos de Datos importantes](../../docs/datos-importantes.md). La etiqueta indica el tema o estado, por ejemplo «Datos preliminares» o «Cargo en trámite». Para un estado que puede cambiar, indica a qué fecha corresponde. No numeres una imagen suelta como parte de una secuencia.

Conserva el lugar, la fecha, el indicador y la selección en la imagen y el vínculo exacto en la acción de compartir. Evita imprimir una URL con parámetros en el pie. Las miniaturas horizontales de enlaces adaptan esta jerarquía a su proporción.

De izquierda a derecha se ve el hallazgo del carrusel, la descarga en tema oscuro y la descarga en tema claro. Cada columna muestra el ancho de lectura de un teléfono.

![El cobre en M3 y el aviso de Los Bronces en los tres formatos. Las descargas reemplazan el número del hallazgo por el estado de la evidencia.](plantilla/ejemplos.png)

- En [M3](../../docs/imagenes/datos-importantes-cobre-maipo.png), el título nombra el metal y el punto. La imagen lleva los dos resultados, la unidad, el límite y el carácter preliminar del informe. Se entiende sin haber visto la portada del carrusel.
- En [Los Bronces](../../docs/imagenes/datos-importantes-aviso-los-bronces.png), la escala de tiempo permite ver cuándo venció el plazo. La nota recoge la respuesta de la empresa y el pie indica la fecha de corte.

Para agregar otro hallazgo a Datos importantes, prepara el [texto y su alternativa accesible](../../src/datos/lamina.ts), elige el [gráfico](../../src/datos/graficos.ts) y conserva el [marco de la descarga](../../src/datos/imagen.ts). Si una línea queda pequeña, acorta el rótulo visible y conserva el detalle en el texto alternativo. Comprueba el [contenido](../../tests/laminas.test.mjs) y la [descarga en ambos temas](../../tests/datos-importantes-browser.mjs).

## Elegir la evidencia visual

| Si la pregunta es… | Recurso recomendado |
| --- | --- |
| ¿Se superó el límite? | [Barras desde cero](maipo-upla-pucv-26-dic/03-cobre.png), valor por barra, unidad, línea discontinua y uso de la referencia. Rojo sobre el límite y verde bajo el límite, sin cruces ni vistos. Escribe cuántos resultados lo superaron. |
| ¿Por qué difieren dos mediciones? | [Resultados lado a lado](maipo-upla-pucv-26-dic/04-cobre-en-m3.png), con punto, fecha, laboratorio y «sobre» o «bajo». Explica qué compara un múltiplo. En M3, «7,8 veces» compara laboratorios. El límite de riego se muestra aparte. |
| ¿Qué cambió o se corrigió? | Rotula cada versión y fecha. Ubica «En revisión» junto a la cifra cuestionada. Compara lo que dice cada documento. Evita poner porcentajes y concentraciones en un mismo eje. |
| ¿Cuántos casos hubo? | Define qué cuenta cada marca y el total. Agrupa por lugar o tramo. Distingue un aumento entre fechas de una superación del límite. |
| ¿Cuánto tiempo pasó? | Muestra el inicio, el vencimiento y el aviso con sus fechas y horas. Si dibujas duraciones, conserva las proporciones. Si solo muestras el orden, usa fechas y rótulos. |

Prioriza el gráfico. Si un matraz o un reloj obliga a achicar nombres o valores, reduce el dibujo o retíralo. Un símbolo explica una idea. Una serie representa valores cotejados. Mantén la misma escala y el mismo orden en gráficos comparables.

Separa río, pozo, captación, riego y red potable. Cuando el resultado coincide con la referencia, escribe «en el límite». Una muestra bajo un límite de riego no acredita que el agua sea apta para beber.

## Fuentes, fotografías e IA

- Coteja cada dato con el documento original y el [registro de fuentes](../../docs/fuentes.md). Guarda página o fila, fecha de toma en Chile, difusión y consulta. Respeta fracción, método, decimales, «<», vacíos y discrepancias. Si una cota no permite decidir, escribe «No concluyente». Conserva por separado las series y los laboratorios.
- Elige una foto real con procedencia y permiso de uso compatibles con la pieza. Deja la portada sin créditos visibles. Guarda autor, fecha, fuente, licencia y adaptación en la descripción, la ficha de fuentes y los metadatos del PNG. Identifica una imagen de referencia anterior al hecho. No la presentes como registro del muestreo.
- Explica el trabajo concreto que se hizo con IA. En el Maipo escribimos «Usamos IA para la minería de datos y el cruce de informes. Comparamos fechas, puntos de muestreo y resultados de cada laboratorio». Los gráficos se calculan con los valores cotejados. Una segunda lectura verifica la transcripción. Los resultados preliminares mantienen ese carácter. No atribuyas a la IA la elaboración de los gráficos ni una verificación sanitaria.

## Preparar otra edición

1. Crea una carpeta en `assets/instagram/` para el tema y la fecha. Conserva intactas las ediciones anteriores. Carga [themes.css](../../src/themes.css) en el HTML con `<html lang="es-CL" class="dark">`. En el CSS de la edición importa [marco.css](plantilla/marco.css) con `@import url('../plantilla/marco.css');`.
2. Genera cada imagen con [lamina](plantilla/marco.mjs). La función recibe etiqueta, contenido HTML de autoría propia, texto del pie y clase de la lámina. Usa `cover` para la portada y `sources` para el cierre. Consulta el [guion del Maipo](maipo-upla-pucv-26-dic/laminas.mjs) y sus [estilos para gráficos](maipo-upla-pucv-26-dic/estilo.css).
3. Adapta el [exportador](maipo-upla-pucv-26-dic/exportar.mjs) a la nueva edición. Cambia datos, pruebas, fuentes, foto, fechas, nombres y recuentos. Espera a que carguen tipografías e imágenes. Verifica los datos por separado del diseño.

```js
import { lamina } from '../plantilla/marco.mjs'

export function interiores(hallazgos) {
  return hallazgos
    .map(({ titular, lugar, fecha, grafico, referencia }, i) =>
      lamina(
        `Hallazgo ${i + 1} de ${hallazgos.length}`,
        `<h1>${titular}</h1><p class="place">${lugar} · ${fecha}</p>${grafico}`,
        referencia,
        'measure',
      ),
    )
    .join('\n')
}
```

Desde la raíz del proyecto, con las [dependencias y Chrome](../../CONTRIBUTING.md) instalados, puedes revisar una edición ya generada sin modificarla. El segundo comando regenera el ejemplo del Maipo. El [verificador](plantilla/revisar.mjs) revisa el tamaño, el dominio, las separaciones y los desbordes. El cotejo de datos corresponde al exportador de cada edición.

```sh
node assets/instagram/plantilla/revisar.mjs assets/instagram/maipo-upla-pucv-26-dic/carrusel.html
node assets/instagram/maipo-upla-pucv-26-dic/exportar.mjs
```

## Antes de entregar

- [ ] Abre la vista conjunta y cada PNG a tamaño de teléfono. ¿Se entiende el hallazgo sin la descripción? ¿El gráfico se puede leer sin ampliar? Comprueba ambos temas en Compartir.
- [ ] Revisa el logo, el dominio único, la etiqueta, el pie y los márgenes. Corrige cortes, solapamientos y texto demasiado pequeño.
- [ ] Contrasta valores, escalas, fechas, referencias, estado y recuentos con los originales. Si cambió el sitio, sigue también las [pruebas del proyecto](../../AGENTS.md).
- [ ] Entrega PNG numerados por separado, `vista-previa.png`, `descripcion.txt`, `texto-alternativo.txt` con una entrada por imagen y `fuentes-y-creditos.txt` con enlaces directos. Si preparas un ZIP local, comprueba el orden y excluye código, borradores y vista previa.
