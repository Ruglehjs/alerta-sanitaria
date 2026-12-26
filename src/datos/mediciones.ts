import {
  ficha,
  hour,
  irrigationMaxima,
  num,
  sma,
  type Snapshot,
  type Station,
} from '../data'
import { casePath, quantity, type Result } from '../rios/model'
import maipo from '../explorer/data/maipo-2026-12-20.json'
import extra from './molibdeno.json'
import type { Insight, Source } from './model'

export const standard: Source = {
  title: 'NCh 1333 · Requisitos del agua para riego',
  url: 'https://radiojgm.uchile.cl/wp-content/uploads/2021/12/NCh1333-1978_Mod-1987.pdf#page=8',
  locator:
    'Of. 1978, modificada en 1987 · Tabla 1, página 8 del PDF. Límites generales para riego.',
}

const points: Station[] = ['SF-VTO', 'SF-PMS', 'SF-AYL', 'YL-ASF', 'RM-LA']
const lab =
  'Laboratorio CEA · Método DI-212 v2, ICP-MS. Hoja DatosMonitoreo del anexo 2 y página 1 de cada certificado.'
const columns = [
  'Punto',
  'Fecha',
  'Hora en Chile',
  'Resultado (mg/L)',
  'Muestra CEA',
  'Celda',
  'Anexo SMA',
  'Publicación',
]
function dayAt(
  snapshot: Snapshot | undefined,
  day: string,
  metal: 'cu' | 'mn' | 'mo',
) {
  const batches = snapshot?.batches.filter((b) => b.day === day)
  if (batches?.length !== 1) return
  const batch = batches[0]
  const data = points.flatMap((station) => {
    const samples = batch.samples.filter((s) => s.station === station)
    if (samples.length !== 1) return []
    const { sample, sampledAt, results, sheetAt, fieldReport } = samples[0]
    const result = results[metal]
    if (!result || !Number.isFinite(result.value)) return []
    return [
      {
        station,
        day,
        time: hour(sampledAt),
        sheet: hour(sheetAt),
        fieldReport,
        sample,
        result: (result.op === '<' ? '<' : '') + num(result.value),
        row: result.row,
        document: batch.document,
        published: batch.published,
      },
    ]
  })
  if (data.length === points.length) return data
}
type Entry = NonNullable<ReturnType<typeof dayAt>>[number]
const fields = (
  entry: Omit<Entry, 'station' | 'sheet' | 'fieldReport'> & { station: string },
) => [
  entry.station,
  entry.day,
  entry.time,
  entry.result,
  entry.sample,
  'F' + entry.row,
  entry.document,
  entry.published,
]
const number = (text: string) => Number(text.replace(',', '.'))
const zip = (batch: Entry, title: string, locator: string): Source => ({
  title: 'Anglo American · ' + title + ' (ZIP)',
  url: sma + batch.document,
  locator: locator + ' Publicado el ' + batch.published + '.',
})

// Estos cruces se refieren a dos partes concretos. No se desplazan al
// incorporarse nuevas jornadas ni se completan con otra fecha o estación.
export function copper(snapshot?: Snapshot): Insight | undefined {
  const a = dayAt(snapshot, '2026-12-12', 'cu')
  const b = dayAt(snapshot, '2026-12-13', 'cu')
  if (
    !a ||
    !b ||
    a[0].document !== '2072100009379' ||
    b[0].document !== '2072100009386'
  )
    return
  const rows = a.flatMap((entry, i) => [entry, b[i]])
  const increases = b.filter(
    (r, i) => number(r.result) > number(a[i].result),
  ).length
  if (
    increases !== 3 ||
    rows.some((r) => !(number(r.result) > irrigationMaxima.cu)) ||
    !b.slice(3).every((r, i) => number(r.result) < number(a[i + 3].result))
  )
    return
  return {
    id: 'cobre-cinco-puntos',
    river: 'mapocho',
    place: 'Cuenca alta del Mapocho',
    date: '12 y 13 dic 2026',
    status: 'Diferencia entre texto y tablas',
    title: 'El informe contó cuatro alzas de cobre. La tabla muestra tres',
    summary:
      'Anglo American señaló que el cobre total subió en cuatro de cinco puntos. Los resultados de laboratorio muestran que bajó en Yerba Loca y en Los Almendros.',
    scope:
      'Incluso después de esas dos bajas, las cinco tomas del día 13 seguían sobre el límite general para riego de 0,20 mg/L. Son muestras de agua superficial.',
    metric: increases + ' de ' + b.length,
    caption: 'puntos con alza de cobre total',
    chart: {
      kind: 'changes',
      up: increases,
      rows: b.map((entry, i) => [
        entry.station + ' · ' + (i < 3 ? 'subió' : 'bajó'),
        a[i].result + ' → ' + entry.result + ' mg/L',
      ]),
    },
    method:
      'Comparamos cada estación consigo misma, del 12 al 13. Las tablas 2 y 6 de ambos reportes identifican los mismos cinco puntos. SF corresponde al estero San Francisco, YL a Yerba Loca y RM-LA al río Mapocho en Los Almendros. ' +
      lab,
    sources: [
      zip(
        b[0],
        'Reporte diario 12, del 13 dic',
        'Página 17, conclusión 3. Tablas 2 y 6, páginas 6 y 10.',
      ),
      zip(
        a[0],
        'Reporte diario 11, del 12 dic',
        'Tablas 2 y 6, páginas 6 y 9.',
      ),
      standard,
    ],
    records: { columns, rows: rows.map(fields) },
  }
}

export function molybdenum(snapshot?: Snapshot): Insight | undefined {
  const a = dayAt(snapshot, '2026-12-20', 'mo')
  const b = dayAt(snapshot, '2026-12-21', 'mo')
  if (
    !a ||
    !b ||
    a[0].document !== '2071200009400' ||
    b[0].document !== '2071200009411'
  )
    return
  // Los informes incluyen otros doce puntos que no forman parte de la
  // serie diaria de cinco estaciones. Se usan solo en este cotejo.
  const pairs = [
    ...a.map((p, i) => [p, b[i]]),
    ...extra.map((p) =>
      p.days.map((d, i) => ({
        ...d,
        station: p.station,
        document: i ? b[0].document : a[0].document,
        published: i ? b[0].published : a[0].published,
      })),
    ),
  ]
  const limit = irrigationMaxima.mo
  const up = pairs.filter(
    ([old, now]) => old.result === '<0,00002' && number(now.result) >= 0.00002,
  )
  const over = (i: number) =>
    pairs
      .filter((pair) => number(pair[i].result) > limit)
      .map((pair) => pair[i].station)
  if (
    pairs.length !== 17 ||
    up.length !== 16 ||
    over(0).join() !== 'SF-PMS' ||
    over(1).join() !== 'RM-PSE' ||
    a[1].result !== '0,014' ||
    b[1].result !== '0,005' ||
    !pairs.some(([, p]) => p.station === 'RM-PSE' && p.result === '0,021')
  )
    return
  return {
    id: 'molibdeno-17-puntos',
    river: 'mapocho',
    place: 'Cuenca alta del Mapocho',
    date: '20 y 21 dic 2026',
    status: 'Cruce de 34 certificados',
    title: 'El reporte destacó bajas de molibdeno. Solo bajó en un punto',
    summary:
      'Anglo American mencionó descensos de molibdeno sin precisar dónde. Al comparar los mismos 17 puntos, el molibdeno total solo bajó en Paso Marchant, de 0,014 a 0,005 mg/L.',
    scope:
      'Cada día hubo un punto sobre el límite general de 0,010 mg/L para riego. El 20 fue Paso Marchant y el 21, aguas arriba de la planta San Enrique. Es agua del río, antes de la captación.',
    metric: up.length + ' de ' + pairs.length,
    caption: 'puntos con alza de molibdeno total',
    chart: {
      kind: 'count',
      marked: up.length,
      total: pairs.length,
      rows: [
        ['Subieron', '16 puntos'],
        ['Bajó', '1 punto'],
        ['San Enrique · río', '<0,00002 → 0,021 mg/L'],
      ],
    },
    method:
      'El día 20, en 16 puntos el laboratorio solo pudo informar que el valor estaba bajo 0,00002 mg/L. Al día siguiente los 16 superaron esa cifra. Se conoce la dirección del cambio, pero no el porcentaje exacto. Son cinco puntos del monitoreo habitual y doce adicionales. El punto RM-PSE (9-268) está aguas arriba de la planta. Es distinto de la toma de agua y de la red potable. El laboratorio distingue cinco puntos del servicio ETFA y doce del servicio acreditado. ' +
      lab,
    sources: [
      zip(
        b[0],
        'Reporte del 21 dic',
        'Conclusión 3, páginas 20–21. Tablas 6 a 9, páginas 10–11.',
      ),
      zip(a[0], 'Reporte del 20 dic', 'Tablas 6 a 9, páginas 10–11.'),
      standard,
    ],
    records: {
      columns: [...columns, 'Tabla del reporte', 'Servicio CEA'],
      rows: pairs.flatMap((pair, i) =>
        pair.map((p) => [
          ...fields(p),
          String('table' in p ? p.table : 6),
          i < points.length ? 'ETFA' : 'Acreditado',
        ]),
      ),
    },
  }
}

export function pairedMetals(snapshot?: Snapshot): Insight | undefined {
  const dates = Array.from(
    { length: 15 },
    (_, i) => '2026-12-' + String(i + 9).padStart(2, '0'),
  )
  const pairs = dates.flatMap((day) => {
    const cu = dayAt(snapshot, day, 'cu')
    const mn = dayAt(snapshot, day, 'mn')
    return cu && mn ? cu.map((p, i) => [p, mn[i]]) : []
  })
  const over = pairs.filter(
    ([cu, mn]) =>
      number(cu.result) > irrigationMaxima.cu &&
      number(mn.result) > irrigationMaxima.mn,
  )
  if (over.length !== dates.length * points.length) return
  const peak = over.find(
    ([p]) => p.station === 'SF-VTO' && p.day === '2026-12-20',
  )
  if (!peak || peak[0].result !== '642' || peak[1].result !== '343') return
  return {
    id: 'dos-metales',
    river: 'mapocho',
    place: 'Mapocho, San Francisco y Yerba Loca',
    date: '9 al 23 dic 2026',
    status: 'Resultados de laboratorio',
    title: 'Cobre y manganeso superaron juntos el límite de riego en cada toma',
    summary:
      'En cinco puntos, durante 15 días, cada muestra superó el límite general de riego de 0,20 mg/L para cada metal. El 20 de diciembre a las 08:03, el estero San Francisco registró 642 mg/L de cobre total y 343 mg/L de manganeso total en SF-VTO.',
    scope:
      'Son mediciones puntuales en tres cauces. No describen todas las horas del día ni la calidad del agua de la llave.',
    metric: over.length + ' de ' + pairs.length,
    caption: 'muestras sobre ambos límites de riego',
    chart: {
      kind: 'count',
      total: pairs.length,
      marked: over.length,
      rows: [
        ['San Francisco · 3 puntos', '45 de 45'],
        ['Yerba Loca · 1 punto', '15 de 15'],
        ['Los Almendros · 1 punto', '15 de 15'],
      ],
    },
    method:
      'Contamos una vez cada combinación de fecha, estación y muestra. En cada toma exigimos dos resultados cuantificados, ambos mayores que 0,20 mg/L. En dos muestras las horas de la planilla y el certificado difieren. Usamos la hora que confirman el certificado y el acta de terreno. La descarga conserva ambas horas. ' +
      lab,
    sources: [
      {
        title: 'SMA · Expediente de medidas provisionales',
        url: ficha,
        locator:
          'Res. Ex. 3291/2026 · Reportes diarios del 9 al 23 dic. Anexo 2, calidad de agua superficial.',
      },
      zip(
        peak[0],
        'Reporte del 20 dic',
        'Muestra 72607-1/2026.0 · SF-VTO, celdas F54 y F57.',
      ),
      standard,
    ],
    records: {
      columns: [
        'Estación',
        'Fecha',
        'Hora del certificado en Chile',
        'Hora de planilla',
        'Acta si difieren',
        'Muestra CEA',
        'Cobre total (mg/L)',
        'Celda Cu',
        'Manganeso total (mg/L)',
        'Celda Mn',
        'Anexo SMA',
        'Publicación',
      ],
      rows: pairs.map(([cu, mn]) => [
        cu.station,
        cu.day,
        cu.time,
        cu.sheet,
        cu.fieldReport ?? 'Sin diferencia',
        cu.sample,
        cu.result,
        'F' + cu.row,
        mn.result,
        'F' + mn.row,
        cu.document,
        cu.published,
      ]),
    },
    more: {
      label: 'Ver las mediciones de San Francisco',
      href: '/mediciones?estacion=SF-VTO&metal=cu&fecha=2026-12-20',
    },
  }
}

export function arsenic(samples: Result[]): Insight | undefined {
  const rows = samples
    .filter(
      (r) =>
        r.caso === 'loa' &&
        r.fecha.startsWith('2025-') &&
        r.parametro === 'Arsénico total',
    )
    .sort((a, b) => b.valor - a.valor)
  const count = rows.filter(
    (r) =>
      r.unidad === 'mg/L' &&
      r.fraccion === 'total' &&
      r.signo === '=' &&
      r.valor > irrigationMaxima.as,
  ).length
  const high = rows[0],
    low = rows.at(-1)
  if (
    rows.length !== 19 ||
    count !== 19 ||
    new Set(rows.map((r) => r.muestra)).size !== 7 ||
    high.fila !== 1510872 ||
    low?.fila !== 1513827 ||
    high.valor !== 3.94 ||
    low.valor !== 0.155
  )
    return
  return {
    id: 'arsenico-loa',
    river: 'loa',
    place: 'Río Loa · Región de Antofagasta',
    date: '13 ene al 20 nov 2025',
    status: 'Registro de la DGA',
    title: 'Hasta la muestra con menos arsénico superó el límite de riego',
    summary:
      'En siete estaciones del río Loa, todas las tomas de arsénico total registradas por la Dirección General de Aguas (DGA) en 2025 superaron los 0,10 mg/L de la referencia general para riego.',
    scope:
      'Son tomas puntuales de agua del río. Estos resultados no identifican el origen del arsénico ni describen la red potable.',
    metric: count + ' de ' + rows.length,
    caption: 'muestras sobre la referencia de riego',
    chart: {
      kind: 'count',
      total: rows.length,
      marked: count,
      rows: [
        ['Mínimo · Salida de Conchi', quantity(low) + ' mg/L'],
        ['Máximo · Desembocadura', quantity(high) + ' mg/L'],
        [
          'Máximo frente al límite',
          num(high.valor / irrigationMaxima.as) + ' veces',
        ],
      ],
    },
    method:
      'Filtramos el archivo nacional de la DGA por año de muestreo, estaciones del río Loa y parámetro 8041. El mínimo se midió el 22 de abril a las 13:01 y el máximo, el 3 de abril a las 13:15. El archivo no indica la técnica analítica ni la fecha de publicación de cada fila.',
    sources: [
      {
        title: 'DGA · Calidad de agua histórica (ZIP)',
        url: high.url,
        locator:
          'calidad_agua_historico.txt · Filas 1513827 y 1510872. La descarga de esta ficha incluye las 19 filas de origen.',
      },
      standard,
    ],
    records: {
      columns: [
        'Lugar',
        'Estación',
        'Fecha',
        'Hora en Chile',
        'Arsénico total (mg/L)',
        'Fila DGA',
      ],
      rows: rows.map((r) => [
        r.lugar,
        r.muestra!,
        r.fecha,
        r.hora ?? 'Sin hora',
        quantity(r),
        String(r.fila),
      ]),
    },
    more: {
      label: 'Ver la muestra de la desembocadura',
      href: casePath('loa', high),
    },
  }
}

export function labs(): Insight | undefined {
  const river = maipo.points.filter((p) => p.matrix === 'rio')
  const point = river.find((p) => p.site === 'M3')
  if (!point) return
  const a = point.results['LSA-PUCV'].cux,
    b = point.results['CEAM-UPLA'].cux
  if (a !== '0,764' || b !== '0,098') return
  return {
    id: 'cobre-maipo',
    river: 'maipo',
    place: 'Río Maipo · Punto M3, San Antonio',
    date: '20 dic 2026',
    status: 'Resultados preliminares',
    title: 'En M3, solo un laboratorio midió cobre sobre el límite de riego',
    summary:
      'La PUCV midió ' +
      a +
      ' mg/L de cobre total, sobre el límite de riego de 0,20 mg/L. La UPLA midió ' +
      b +
      ' mg/L, bajo el límite. En M1 y M4, ambos laboratorios lo superaron.',
    scope:
      'Según la PUCV, la diferencia podría deberse a los métodos o a las propias muestras. Falta confirmarlo. La DGA advirtió que una jornada no permite establecer el origen de los metales.',
    metric: num(Math.round((number(a) / number(b)) * 10) / 10) + ' veces',
    caption: 'al dividir la cifra de la PUCV por la de la UPLA',
    chart: {
      kind: 'bars',
      limit: {
        value: number(maipo.irrigation),
        label: 'Referencia de riego de la PUCV · 0,20 mg/L',
      },
      rows: [
        ['LSA-PUCV · sobre', a + ' mg/L', number(a)],
        ['CEAM-UPLA · bajo', b + ' mg/L', number(b)],
      ],
    },
    method:
      'Dividimos el resultado de la PUCV por el de la UPLA en PO3/M3. No promediamos las cifras. La tabla reúne 12 resultados en seis filas, una por punto del río y laboratorio. Los seis de manganeso total y cinco de cobre total superaron la referencia de riego de 0,20 mg/L. Se excluye el pozo de Cuncumén (M2).',
    sources: [
      {
        title: 'PUCV · Informe preliminar completo',
        url: maipo.report,
        locator:
          '24 dic 2026 · Página 1, fecha y fracción total. Páginas 2 y 3, métodos y diferencias entre laboratorios. Página 5, recomendaciones.',
      },
      {
        title: 'DGA · Qué se puede concluir sobre el riego',
        url: maipo.dga,
        locator: '25 dic 2026 · Página 1, viñetas 1, 2 y 6 a 9.',
      },
      {
        title: 'PUCV · Resultados preliminares',
        url: maipo.figure,
        locator:
          '24 dic 2026 · Figura 2, página 3. Cobre, punto M3, dos laboratorios.',
      },
      {
        title: 'PUCV · Ubicación de los puntos',
        url: maipo.map,
        locator: '24 dic 2026 · Figura 1, PO3/M3.',
      },
      {
        title: 'PUCV · Conclusiones',
        url: maipo.conclusion,
        locator:
          '24 dic 2026 · Apartado 4, recomendaciones para confirmar los resultados.',
      },
    ],
    records: {
      columns: [
        'Punto del río Maipo',
        'Laboratorio',
        'Cobre total (mg/L)',
        'Manganeso total (mg/L)',
        'Fecha de toma',
        'Método',
        'Fuente preliminar',
      ],
      rows: river.flatMap((p) =>
        Object.entries(p.results).map(([lab, values]) => [
          p.code,
          lab,
          values.cux,
          values.mnx,
          maipo.day,
          maipo.methods[lab as keyof typeof maipo.methods],
          'PUCV · Figura 2, p. 3 · ' + maipo.report + '#page=3',
        ]),
      ),
    },
    more: {
      label: 'Ver los dos laboratorios en el Maipo',
      href: '/rios/maipo/mediciones?dato=2026-12-20-rio-maipo-m3-cobre-po3-m3-lsa-pucv',
    },
  }
}
