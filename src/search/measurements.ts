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
      study.area === 'rio' && study.id !== 'maipo' && 'Cuenca del río Mapocho',
      study.area === 'captacion' && 'agua cruda antes del tratamiento',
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
      meta: category
        ? 'Mediciones · ' + s.title
        : 'Mediciones · ' + areas[s.area],
      href: s.id === 'sma' ? '/mediciones?estudio=sma' : studyURL(s.id),
      keywords: s.info,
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
    readings.push({
      day: r.fecha,
      time: r.hora ?? '',
      item: {
        group: 'mediciones',
        title: valueLabel(r) + ' · ' + r.lugar,
        meta: stamp(r.fecha, r.hora) + ' · ' + study(r),
        detail: readingText(r) + ' · ' + regionalReference(r).text,
        href: casePath(r.caso, r),
        keywords: [
          r.fecha,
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
