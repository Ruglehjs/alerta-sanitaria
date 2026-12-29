import { gateUpdate, plantUpdate } from './updates'
import { waterReport } from '../sources'
import { mapocho } from '../components/MapochoReport'
import bulletin from '../explorer/data/gob-2026-12-27.json'
import { date, stations, metals, type Station } from '../data'
import { casePath, readingText, study } from '../rios/model'
import {
  reference as regionalReference,
  valueLabel,
} from '../rios/measurements'
import {
  areas,
  keyAt,
  link,
  parameter,
  place,
  pretty,
  reference,
  refLabel,
  studyURL,
  unit,
} from '../explorer/model'
import { unconfirmedFraction } from '../aportes/monitoreo'
import { referenceFor } from '../irrigation'
import { verdict } from '../explorer/verdict'
import type { Reading, Study } from '../explorer/types'
import type { Publication } from '../edition'
import type { Entry } from './model'

const symbols = new Map(
  Object.values(metals).map(([symbol, name]) => [
    name.split(' ')[0],
    symbol.slice(0, 2),
  ]),
)

function result(study: Study, point: Reading) {
  const label = parameter(point.parameter)
  const name = unconfirmedFraction(point) ? label.replace(/ total$/, '') : label
  const ref = reference(study, point.parameter)
  const conclusion = verdict({
    selected: point,
    primary: {
      study,
      site: point.site,
      label: place(point.site),
      points: [point],
    },
    parameter: name,
    unit: unit(point.parameter),
    reference: ref,
  })
  const guide = referenceFor({
    code: point.parameter,
    unit: unit(point.parameter),
  })
  const limit =
    ref && !unconfirmedFraction(point)
      ? ' (' +
        refLabel(ref) +
        (conclusion.title === 'Sin conclusión' ? ' para ' + ref.use : '') +
        ')'
      : guide.kind === 'range'
        ? ' (' + guide.label.toLowerCase() + ')'
        : ''
  // El chat calcula con la misma referencia y fracción que el gráfico.
  const uncertain =
    unconfirmedFraction(point) || (point.parameter.endsWith('x') && !ref)
  const benchmark = uncertain
    ? undefined
    : ref && unit(point.parameter) === 'mg/L'
      ? { use: ref.use, max: ref.value, preliminary: ref.preliminary }
      : (study.area === 'rio' || study.area === 'riego') &&
          guide.kind === 'range'
        ? { use: 'riego', min: guide.min, max: guide.max }
        : undefined
  const kind: NonNullable<Entry['measure']>['kind'] =
    study.mode === 'max'
      ? 'daily'
      : point.preliminary ||
          study.mode === 'labs' ||
          ref?.preliminary ||
          study.id === 'pre'
        ? 'preliminary'
        : 'sample'
  const site = place(point.site)
  const source =
    study.mode === 'labs'
      ? 'Preliminar · ' + point.sample
      : study.id === 'peak'
        ? point.sample + ' · ' + study.short
        : study.id === 'siss'
          ? point.source
          : study.short
  const href = link({
    study: study.id,
    site: point.site,
    metal: point.parameter,
    view: 'grafico',
    period: 'todo',
    from: '',
    to: '',
    ...keyAt(point),
  })
  return {
    href,
    title: name + ' · ' + site,
    source,
    day: point.day,
    measure: {
      series: [
        study.id,
        point.site,
        point.parameter,
        study.mode === 'labs' ? point.sample : '',
      ].join('|'),
      area: study.area,
      site,
      parameter: name,
      time: point.time || undefined,
      kind,
      reference: benchmark,
      ...(uncertain && { uncertain: true }),
      unit: unit(point.parameter),
      value: point.value,
      tone: conclusion.tone,
    },
    document: point.url,
    detail: pretty(point) + ' · ' + conclusion.title + limit,
    keywords: [
      point.site,
      point.fullSite,
      point.parameter,
      symbols.get(name.split(' ')[0]),
      point.day,
      point.sample,
      point.source,
      point.method,
      point.row && 'fila ' + point.row,
      study.title,
      areas[study.area],
      Object.hasOwn(stations, point.site) && stations[point.site as Station],
      study.area === 'rio' &&
        study.id !== 'maipo' &&
        (/Maipo/i.test(point.site) ? 'Río Maipo' : 'Cuenca del río Mapocho'),
      study.area === 'captacion' && 'agua cruda antes del tratamiento',
      study.id === 'siss' && 'Río Mapocho',
      study.area === 'riego' && 'canal',
    ]
      .filter(Boolean)
      .join(' '),
  }
}

export type AddSource = (href: string, title: string, context: string) => void

export function measurements(edition: Publication, source: AddSource) {
  const entries: Entry[] = []
  const readings: { day: string; time: string; item: Entry }[] = []
  const days = new Map<string, string>()
  function stamp(day: string, time?: string | null) {
    if (!days.has(day)) days.set(day, date(day))
    return [days.get(day), time].filter(Boolean).join(' · ')
  }
  const studies = new Map(edition.directory.map((s) => [s.id, s]))
  for (const s of edition.directory) {
    const category = { peak: 'Captación', red: 'Agua potable', anam: 'Riego' }[
      s.id
    ]
    entries.push({
      group: 'secciones',
      title: category ?? s.title,
      meta:
        s.id === 'anam' || s.id === 'red'
          ? stamp(s.id === 'anam' ? mapocho.day : bulletin.published) +
            ' · Río Mapocho · ' +
            (s.id === 'anam' ? 'Gobierno de Chile' : 'SISS')
          : category
            ? 'Mediciones · ' + s.title
            : 'Mediciones · ' + areas[s.area],
      href: s.id === 'sma' ? '/mediciones?estudio=sma' : studyURL(s.id),
      excerpt: s.info,
      ...(s.id === 'anam'
        ? {
            day: mapocho.day,
            document: mapocho.url,
            excerpt: gateUpdate(mapocho.gates.open),
          }
        : s.id === 'red'
          ? {
              day: bulletin.published,
              document: waterReport,
              excerpt: plantUpdate,
            }
          : {}),
      keywords:
        s.id === 'anam'
          ? s.info + ' Río Mapocho ' + gateUpdate(mapocho.gates.open)
          : s.id === 'red'
            ? s.info + ' Río Mapocho ' + plantUpdate
            : s.info,
    })
  }
  // El Maipo de la PUCV y la UPLA también aparece en la ficha regional.
  // Identificar la misma toma por documento, fecha, lugar, laboratorio y parámetro.
  const common = new Set<string>()
  for (const body of edition.files.values()) {
    for (const point of JSON.parse(body) as Reading[]) {
      const s = studies.get(point.study)!
      const { source: lab, ...item } = result(s, point)
      if (s.mode === 'labs')
        common.add([point.url, point.day, item.title, point.sample].join('|'))
      source(point.url, point.source, s.title)
      const time = point.time || point.slot || ''
      const meta = [stamp(point.day, time), lab].filter(Boolean).join(' · ')
      readings.push({
        day: point.day,
        time,
        item: { group: 'mediciones', ...item, meta },
      })
    }
  }
  for (const r of edition.rivers.samples) {
    const title = r.parametro + ' · ' + r.lugar
    if (
      common.has(
        [r.url, r.fecha, title, r.muestra?.split(' · ').at(-1)].join('|'),
      )
    )
      continue
    source(r.url, r.documento, r.fuente)
    const limit = regionalReference(r)
    const [first, last] = limit.levels
    const benchmark =
      first === undefined
        ? undefined
        : {
            use:
              r.parametro === 'Coliformes fecales'
                ? 'riego de frutas y verduras a ras de suelo que se comen crudas'
                : 'riego',
            max: last ?? first,
            ...(last !== undefined && { min: first }),
          }
    readings.push({
      day: r.fecha,
      time: r.hora ?? '',
      item: {
        group: 'mediciones',
        title: valueLabel(r) + ' · ' + r.lugar,
        meta: stamp(r.fecha, r.hora) + ' · ' + study(r),
        detail: readingText(r) + ' · ' + limit.text,
        href: casePath(r.caso, r),
        day: r.fecha,
        measure: {
          series: [
            r.caso,
            r.lugar,
            r.parametro,
            r.fraccion,
            r.unidad,
            study(r),
          ].join('|'),
          area: 'rio',
          unit: r.unidad,
          value: r.signo === '=' ? r.valor : null,
          tone: limit.status,
          reference: benchmark,
          site: r.lugar,
          parameter: r.parametro,
          time: r.hora || undefined,
          kind: 'sample',
        },
        document: r.url,
        keywords: [
          r.fecha,
          r.caso,
          symbols.get(r.parametro.split(' ')[0]),
          r.muestra,
          r.fuente,
          r.metodo,
          r.documento,
          r.fila && 'fila ' + r.fila,
        ]
          .filter(Boolean)
          .join(' '),
      },
    })
  }
  readings.sort(
    (a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time),
  )
  return [...readings.map((r) => r.item), ...entries]
}
