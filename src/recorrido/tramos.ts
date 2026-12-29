import { gauges, type Coord } from '@/geo'
import type { Station } from '@/data'
import type { View } from './geografia'
import cameras from './encuadres.json'

export type Place = keyof typeof cameras
export type Stop = {
  id: Place
  title: string
  label: string
  at: string
  text: string
  source: string
  link: string
  more: string
  point?: Coord
  station?: Station
  near?: { id: Place; label: string; point?: Coord }
}

const inspection = 'https://snifa.sma.gob.cl/General/Descargar/1104458097#page='
const report = 'https://snifa.sma.gob.cl/General/Descargar/2071200009400'
const sea = 'https://firma.sea.gob.cl/publicaciones/a2/56/2155784408#page=6'
const union =
  'https://www.diariooficial.interior.gob.cl/publicaciones/2026/01/16/44350/01/2752608.pdf#page=2'

export const stops: Stop[] = [
  {
    id: 'bronces',
    title: 'De Los Bronces al Mapocho',
    label: 'Mina Los Bronces',
    point: [-70.275911, -33.144221],
    at: 'Lo Barnechea · 25 nov 2026',
    text: 'La SMA investigó cómo una solución ácida de la mina llegó al estero San Francisco. Sigue el agua para ver qué se midió río abajo.',
    more: 'La excavación a cielo abierto se llama rajo. Los rebalses ocurrieron más abajo, en el sector San Francisco de la faena. La Superintendencia del Medio Ambiente (SMA) reunió los antecedentes de la empresa y sus inspecciones.',
    source: 'Informe de fiscalización de la SMA, pp. 21 a 23',
    link: inspection + '21',
  },
  {
    id: 'confluencia',
    title: 'Planta Confluencia',
    label: 'Sector Confluencia',
    at: 'Los Bronces · Lo Barnechea',
    text: 'Al bajar desde el rajo aparecen las instalaciones de Confluencia. Más abajo está la planta de cátodos, donde falló el sistema de bombeo.',
    more: 'El Servicio de Evaluación Ambiental distingue estos sectores en el proyecto Los Bronces Integrado. El punto ubica el sector en general. Los techos y estanques se reconstruyeron a partir de imágenes satelitales.',
    source: 'Servicio de Evaluación Ambiental, p. 6',
    link: sea,
  },
  {
    id: 'catodos',
    title: 'Se detuvieron las bombas',
    label: 'Planta de Cátodos',
    at: '25 nov 2026 · 02:24 h',
    text: 'Según Anglo American, una falla eléctrica en la planta de cátodos hizo que se acumulara la solución ácida usada para extraer cobre.',
    more: 'Según la cronología de la empresa, a las 03:25 se cerraron válvulas y subió el nivel de las piscinas 2 y 3. Para evitar que rebalsaran, se desvió líquido hacia el muro Cut Off 2800.',
    source: 'Cronología entregada a la SMA, p. 42',
    link: inspection + '42',
    near: { id: 'muro', label: 'Muro Cut Off' },
  },
  {
    id: 'muro',
    title: 'El primer rebalse',
    label: 'Sector del muro',
    at: '25 nov 2026 · 03:40 h',
    text: 'Según la empresa, la solución rebalsó junto al muro Cut Off 2800. Bajó por la quebrada La Disputada y llegó al San Francisco.',
    more: 'La marca corresponde al sector indicado en el plano de la empresa. La primera tabla contiene coordenadas distintas. La segunda confirma el punto del plano. A las 06:30 se cortó el aporte desde la piscina 2. El flujo restante cesó a las 06:50, según la empresa.',
    source: 'Cronología y plano entregados a la SMA, pp. 42 y 43',
    link: inspection + '42',
    near: { id: 'catodos', label: 'Planta de Cátodos' },
  },
  {
    id: 'camara',
    title: 'Un segundo rebalse',
    label: 'Cámara Colectora Final',
    at: '25 nov 2026 · 04:15 h',
    text: 'La empresa informó que otra parte de la solución salió de la cámara colectora, cruzó un camino interior y también llegó al San Francisco.',
    more: 'La empresa identificó los sectores por donde pasó la solución. Declaró que no pudo delimitar la superficie de agua afectada. La línea azul identifica el cauce cartografiado.',
    source: 'Informe de fiscalización de la SMA, pp. 42 y 43',
    link: inspection + '42',
    near: { id: 'muro', label: 'Primer rebalse' },
  },
  {
    id: 'neutralizacion',
    title: 'Otra descarga al estero',
    label: 'Planta de Neutralización',
    // Inicio de la línea del plano del 10 de diciembre (anexo 3, punto 2).
    point: [-70.33686052370011, -33.17440636976282],
    at: '3 dic 2026 · Inspección de la SMA',
    text: 'La SMA vio que la descarga de la planta se unía al estero Plomito y Dolores. Desde ahí el agua sigue por el San Francisco.',
    more: 'Anglo American informó el 29 de noviembre que la planta descargaba desde el día 27. La SMA observó la descarga el 1 de diciembre. Según la empresa, el 2 de diciembre se habilitó un desvío. La línea roja sigue su plano del día 10. Se desconoce la ruta exacta de la primera noche.',
    source: 'Inspecciones de la SMA, pp. 25 a 28, letra q',
    link: inspection + '28',
  },
  {
    id: 'san-francisco',
    title: 'Estero San Francisco',
    label: 'Estación SF-VTO',
    at: 'Lo Barnechea · Tramo alto',
    text: 'Aquí comienza la serie de estaciones que puedes consultar río abajo. Cada muestra describe el agua de ese lugar en la fecha de la toma.',
    more: 'Los documentos llaman río y estero al San Francisco. La estación SF-VTO está aguas abajo del sector de los rebalses. La ubicación de una toma por sí sola no explica su resultado.',
    source: 'Reporte del 20 dic 2026, anexo 2, planilla 3.3, fila 2',
    link: report,
    station: 'SF-VTO',
  },
  {
    id: 'perez-caldera',
    title: 'Pérez Caldera',
    label: 'Pérez Caldera 1',
    point: [-70.340563, -33.205446],
    near: {
      id: 'perez-caldera',
      label: 'Pérez Caldera 2',
      point: [-70.343229, -33.221139],
    },
    at: 'Lo Barnechea · Tranques de relaves',
    text: 'Aquí hay dos depósitos de residuos mineros. La línea punteada une la entrada y la salida del túnel del estero. Se desconoce su trazado interior.',
    more: 'Los antecedentes del 25 de noviembre describen rebalses de solución de proceso. No documentan una rotura de tranque. Sernageomin identifica estos depósitos como 0699-RM y 0700-RM. Las Tórtolas queda en Colina, fuera del recorrido.',
    source: 'Catastro de depósitos de relaves de Sernageomin, 2026',
    link: 'https://services1.arcgis.com/OyjvVdFTl5hfSdX3/arcgis/rest/services/Catastro_Relaves_Dashboard/FeatureServer/31',
  },
  {
    id: 'paso-marchant',
    title: 'Paso Marchant',
    label: 'Estación SF-PMS',
    at: 'Estero San Francisco · Lo Barnechea',
    text: 'El agua sigue por el valle hasta Paso Marchant. Aquí puedes comparar las tomas del San Francisco con las de la estación anterior.',
    more: 'SF-PMS es el código de Paso Marchant. Para comparar dos tomas revisa el parámetro, la fecha y la unidad. Un resultado aislado no acredita la seguridad del lugar.',
    source: 'Reporte del 20 dic 2026, anexo 2, planilla 3.3, fila 3',
    link: report,
    station: 'SF-PMS',
  },
  {
    id: 'yerba-loca',
    title: 'La unión con Yerba Loca',
    label: 'San Francisco · SF-AYL',
    at: 'Lo Barnechea · Dos estaciones',
    text: 'Antes de que se junten los dos esteros se mide el agua de cada uno por separado. Elige un estero para ver sus muestras.',
    more: 'La estación SF-AYL corresponde al San Francisco. La estación YL-ASF corresponde al estero Yerba Loca. Cada serie conserva su fecha y sus valores.',
    source: 'Reporte del 20 dic 2026, anexo 2, planilla 3.3, filas 4 y 5',
    link: report,
    station: 'SF-AYL',
    near: {
      id: 'yerba-loca',
      label: 'Yerba Loca · YL-ASF',
      point: gauges['YL-ASF'],
    },
  },
  {
    id: 'mapocho',
    title: 'Nace el Mapocho',
    label: 'Los Almendros · RM-LA',
    at: 'Lo Barnechea · Los Almendros',
    text: 'Los ríos San Francisco y Molina se juntan y forman el Mapocho. En Los Almendros se toma una muestra del río y se compara con la referencia para riego.',
    more: 'La muestra corresponde al río, antes de la captación de San Enrique. El límite de riego sirve para interpretar el uso agrícola. No permite evaluar el agua que llega a las casas.',
    source: 'Diario Oficial, 16 ene 2026, p. 2',
    link: union,
    station: 'RM-LA',
  },
  {
    id: 'san-enrique',
    title: 'Antes del tratamiento',
    label: 'Antes de San Enrique',
    at: 'Río Mapocho · San Enrique',
    text: 'Más abajo se capta agua para tratarla. La medición de la captación y la del agua potable que llega a las casas son distintas.',
    more: 'La marca indica una toma aguas arriba de San Enrique. La planilla no ubica la bocatoma exacta. El agua de la captación, el agua de la red y el río en Los Almendros tienen series y fechas independientes.',
    source: 'Reporte del 20 dic 2026, anexo 2, planilla 3.3, fila 18',
    link: report,
  },
]

export function frame(id: Place): View {
  const [center, distance, bearing, pitch] = cameras[id] as [
    Coord,
    number,
    number,
    number,
  ]
  return { center, distance, bearing, pitch }
}

export function stationStop(station: string): Place {
  return station === 'YL-ASF'
    ? 'yerba-loca'
    : (stops.find((stop) => stop.station === station)?.id ?? 'mapocho')
}

export function labels(stop: Stop) {
  const point =
    stop.point ?? (stop.station ? gauges[stop.station] : frame(stop.id).center)
  const result = [{ label: stop.label, point }]
  const near = stop.near
  if (near)
    result.push({
      label: near.label,
      point: near.point ?? frame(near.id).center,
    })
  return result
}
