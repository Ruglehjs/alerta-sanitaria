import { irrigationMaxima, num } from '../data'
import firstDay from '../../public/data/riego.json'
import morning from '../../public/data/riego-2026-12-22-c24.json'
import evening from '../../public/data/riego-2026-12-22-c25.json'
import nextDay from '../../public/data/riego-2026-12-23-c26.json'
import { standard } from './mediciones'
import type { Insight, Source } from './model'

function minute(n: 13 | 14, page: number, locator: string): Source {
  const source = n === 13 ? morning.source : nextDay.source
  return {
    title: source.title,
    url: source.pdf + '#page=' + page,
    locator: 'Documento del 23 dic 2026 · ' + locator,
  }
}

const interval = (start: string, end: string) =>
  (Date.parse(end) - Date.parse(start)) / 60_000
const change = (start: number, end: number) =>
  num(Math.round((end / start - 1) * 1000) / 10, 1) + ' %'

export function dissolved(): Insight | undefined {
  const readings = [morning, evening, nextDay].map((campaign) => {
    const sample = campaign.sites.find((s) => s.code === 'BC7')?.samples[0]
    if (!sample) return
    // La posición de CuD cambió al agregarse conductividad en C25.
    const column = campaign.parameters.findIndex((p) => p.code === 'CuD')
    const value = sample.values[column]
    return {
      value,
      amount: Number(value?.replace(',', '.')),
      at: campaign.day + 'T' + sample.time + ':00-03:00',
      label: campaign.day.slice(-2) + ' dic · ' + sample.time,
    }
  })
  const [a, b, c] = readings
  if (!a || !b || !c) return
  const minutes = interval(a.at, c.at)
  if (
    minutes !== 1430 ||
    interval(b.at, c.at) !== 720 ||
    a.amount !== 0.1255 ||
    b.amount !== 0.056 ||
    c.amount !== 0.0695
  )
    return
  return {
    id: 'horas-las-mercedes',
    river: 'mapocho',
    place: 'Canal Las Mercedes · Bocatoma',
    date: '22 y 23 dic 2026',
    status: 'Diferencia en el cálculo',
    title: 'La baja que ACHIPIA atribuyó a 12 horas tomó casi un día',
    summary:
      'La agencia de inocuidad alimentaria (ACHIPIA) informó que el cobre disuelto bajó 45 % en 12 horas. Sus tres tomas muestran una baja neta de ' +
      change(a.amount, c.amount).slice(1) +
      '. En las últimas 12 horas subió ' +
      change(b.amount, c.amount) +
      '.',
    scope:
      'El repunte por sí solo no demuestra una nueva descarga. El límite de riego para cobre total no se aplica directamente a la fracción disuelta.',
    metric: Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min',
    caption: 'entre la primera y la última toma',
    chart: {
      kind: 'bars',
      rows: [a, b, c].map((r) => [r.label, r.value + ' mg/L', r.amount]),
    },
    method:
      'Usamos las tres horas de Las Mercedes (BC7) que publicó ACHIPIA. Dividimos cada cambio por el valor al inicio del tramo. Primero bajó ' +
      change(a.amount, b.amount).slice(1) +
      ' en 11 h 50 min. Luego subió ' +
      change(b.amount, c.amount) +
      ' en 12 h. La figura 3 compara la primera y la última toma. El análisis es de ANAM. Las tablas no detallan la técnica instrumental.',
    sources: [
      minute(
        14,
        10,
        'Página 10, cobre disuelto. Figura 3, página 11. La conclusión 3 de la página 23 repite el plazo de 12 horas.',
      ),
      minute(
        13,
        12,
        'Páginas 9 y 12, fila BC7 y fracción disuelta. Campaña C24.',
      ),
    ],
    more: {
      label: 'Ver las tomas de Las Mercedes',
      href: '/mediciones?estudio=anam&punto=Las+Mercedes&parametro=cud&fecha=2026-12-23',
    },
  }
}

export function sulfate(): Insight | undefined {
  const column = morning.parameters.findIndex((p) => p.code === 'SO4')
  const rows = morning.sites.map((site) => {
    const { time, values } = site.samples[0]
    const value = values[column]
    const amount = Number(value?.replace(',', '.'))
    return { label: site.name + ' · ' + time, value, amount }
  })
  const limit = irrigationMaxima.so4
  const count = rows.filter((r) => r.amount > limit).length
  if (
    count !== 2 ||
    rows.length !== 4 ||
    !rows.every((r) => Number.isFinite(r.amount))
  )
    return
  return {
    id: 'sulfato-canales',
    river: 'mapocho',
    place: 'Canales de riego del Mapocho',
    date: '22 dic 2026 · Mañana',
    status: 'Rectificación de ACHIPIA',
    title: 'La minuta decía un canal. Dos superaron el límite de sulfato',
    summary:
      'La tabla de ACHIPIA mostraba a Esperanza Bajo y Mallarauco sobre los 250 mg/L para riego. El texto contaba solo uno. La agencia corrigió la cifra en la minuta siguiente.',
    scope:
      'Las Mercedes y Lo Aguirre quedaron bajo el límite de sulfato esa mañana. Este recuento no evalúa otros metales ni indica si las hortalizas son seguras.',
    metric: count + ' de ' + rows.length,
    caption: 'canales sobre el límite de riego',
    chart: {
      kind: 'bars',
      limit: { value: limit, label: 'Límite de riego · 250 mg/L' },
      rows: rows.map((r) => [r.label, r.value + ' mg/L', r.amount]),
    },
    method:
      'Contamos los resultados de sulfato de la campaña C24, uno por canal, que superaron los 250 mg/L de la NCh 1333. Usamos las horas de muestreo de Chile. ANAM realizó los análisis. La minuta no detalla la técnica instrumental.',
    sources: [
      minute(14, 19, 'Página 19, primera rectificación de la minuta 13.'),
      minute(
        13,
        9,
        'Páginas 9 y 10, tabla de la mañana y comentario sobre sulfato.',
      ),
      standard,
    ],
  }
}

export const attribution: Insight = {
  id: 'laboratorio-equivocado',
  river: 'mapocho',
  place: 'Suelos y hortalizas · Cuenca del Mapocho',
  date: '23 dic 2026',
  status: 'Error reconocido por ACHIPIA',
  title: 'La planilla atribuía los análisis a otro laboratorio',
  summary:
    'Según ACHIPIA, las 180 filas de suelo y tejido vegetal indicaban que los análisis eran de ANAM. Los 21 certificados que recibió la agencia eran del Laboratorio Ambiental CEA.',
  scope:
    'La agencia pudo conciliar 164 de 166 resultados. Las dos diferencias, en calcio y magnesio, no entraban al modelo de riesgo.',
  metric: '180 filas',
  caption: 'con el laboratorio mal identificado',
  chart: {
    kind: 'contrast',
    rows: [
      ['Laboratorio en la planilla', 'ANAM'],
      ['9 certificados de suelo', 'CEA'],
      ['12 de tejido vegetal', 'CEA'],
    ],
  },
  method:
    'ACHIPIA cotejó los certificados del reporte preliminar ANG017 con la planilla. En la minuta señala que aún faltaba aplicar las correcciones. Identificar al laboratorio permite saber si dos análisis son independientes. Recogemos el cotejo de la agencia. No tuvimos a la vista los 21 certificados.',
  sources: [
    minute(
      14,
      18,
      'Páginas 18–19, trazabilidad del dato de laboratorio y correcciones pendientes. Reporte ANG017 recibido el 23 dic.',
    ),
  ],
}

export function cadmium(): Insight | undefined {
  const rows = [firstDay, morning, evening, nextDay]
    .flatMap((campaign) => {
      const column = campaign.parameters.findIndex((p) => p.code === 'Cd')
      return campaign.sites.flatMap((site) =>
        site.samples.map((sample) => {
          const value = sample.values[column]
          return {
            date: campaign.day,
            time: sample.time,
            site: site.name,
            code: site.code,
            page: sample.page,
            value,
            source: campaign.source,
            amount: value
              ? Number(value.replace(/^</, '').replace(',', '.'))
              : NaN,
          }
        }),
      )
    })
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  // Una cota puede descartar que sea el máximo, nunca establecer su valor.
  const maximum = rows.reduce((best, row) =>
    row.amount > best.amount ? row : best,
  )
  const last = rows.filter((r) => r.date + 'T' + r.time >= '2026-12-22T17:15')
  const limit = irrigationMaxima.cd
  if (
    rows.length !== 19 ||
    maximum.value !== '0,00429' ||
    maximum.code !== 'EBA' ||
    maximum.date !== '2026-12-22' ||
    maximum.time !== '05:45' ||
    rows.some((r) => !Number.isFinite(r.amount) || r.amount >= limit) ||
    last.length !== 7 ||
    Math.max(...last.map((r) => r.amount)) !== 0.00288
  )
    return
  const percent = (maximum.amount / limit) * 100
  return {
    id: 'maximo-cadmio',
    river: 'mapocho',
    place: 'Canales de riego del Mapocho',
    date: '21 al 23 dic 2026',
    status: 'Diferencia en el período informado',
    title:
      'El máximo de cadmio fue mayor que el del resumen y siguió bajo el límite',
    summary:
      'ACHIPIA situó el máximo desde el 21 de diciembre en el 29 % del límite de riego. El 22 a las 05:45, Esperanza Bajo registró 0,00429 mg/L de cadmio total, un 42,9 % del límite.',
    scope:
      'Las 19 tomas quedaron bajo el límite de 0,010 mg/L para riego. El 29 % coincide con el máximo de las siete tomas más recientes, desde la tarde del 22.',
    metric: num(percent, 1) + ' %',
    caption: 'del límite de riego en Esperanza Bajo',
    chart: {
      kind: 'bars',
      limit: { value: 100, label: '100 % equivale a 0,010 mg/L para riego' },
      rows: [
        ['Resumen de ACHIPIA', '29 %', 29],
        ['Máximo desde el 21', '42,9 %', percent],
      ],
    },
    method:
      'Revisamos las cinco rondas de ANAM en las minutas 12, 13 y 14. La página 8 de la última informa 0,00288 mg/L como máximo de las dos rondas finales. En la página 23 se extiende esa comparación al día 21. Para comprobarlo, dividimos el mayor resultado de las cinco rondas por 0,010 mg/L. Dos tomas se informaron como menores que 0,00004 mg/L. La técnica instrumental no se detalla.',
    sources: [
      minute(
        14,
        23,
        'Conclusión 4 en la página 23 y tabla de las dos últimas rondas en la página 8.',
      ),
      minute(
        13,
        9,
        'Páginas 9–10 · El 22 a las 05:45, fila de Esperanza Bajo, columna Cd.',
      ),
      {
        title: firstDay.source.title,
        url: firstDay.source.pdf + '#page=9',
        locator:
          'Documento del 22 dic 2026 · Páginas 9 y 10, tablas de la mañana y tarde del día 21.',
      },
      standard,
    ],
    records: {
      columns: [
        'Canal',
        'Código',
        'Fecha',
        'Hora en Chile',
        'Cadmio total (mg/L)',
        'Minuta',
        'Página',
        'Fecha del documento',
      ],
      rows: rows.map((r) => [
        r.site,
        r.code,
        r.date,
        r.time,
        r.value!,
        r.source.title.split('N.º ').at(-1)!,
        String(r.page),
        r.source.dated,
      ]),
    },
    more: {
      label: 'Ver las tomas de Esperanza Bajo',
      href: '/mediciones?estudio=anam&punto=Esperanza+Bajo&parametro=cd&fecha=2026-12-22&hora=05%3A45',
    },
  }
}
