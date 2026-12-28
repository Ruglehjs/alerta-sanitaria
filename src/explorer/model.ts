import {
  date,
  num,
  standard,
  irrigationMaxima,
  metals,
  smaSites,
  type Station,
  type Metal,
} from '@/data'
import { chartPath } from '@/aportes/informe'
import { riverPath } from '@/navigation'
import {
  agencyDates,
  monitoringDates,
  monitoringSites,
  unconfirmedFraction,
} from '@/aportes/monitoreo'
import { magnitude } from '@/irrigation'
import { waterReport } from '@/sources'
import potable from '../../public/data/resumen-potable.json' with { type: 'json' }
import maipo from './data/maipo-2026-12-20.json'
import rows22 from './data/red-filas-2026-12-22.json'
import rows24 from './data/red-filas-2026-12-24.json'
import rows25 from './data/red-filas-2026-12-25.json'
import rows26 from './data/red-filas-2026-12-26.json'
import report from '../../public/data/reporte-mapocho.json'
import type { Area, Display, Reading, Reference, Series, Study } from './types'

export const areas: Record<Area, string> = {
  rio: 'Ríos',
  captacion: 'Captación',
  riego: 'Riego',
  potable: 'Agua potable',
}
const names: Record<string, string> = {
  mn: 'Manganeso total',
  mnd: 'Manganeso disuelto',
  mnx: 'Manganeso',
  cu: 'Cobre total',
  cud: 'Cobre disuelto',
  cux: 'Cobre',
  fe: 'Hierro total',
  fed: 'Hierro disuelto',
  fex: 'Hierro',
  as: 'Arsénico total',
  asd: 'Arsénico disuelto',
  asdicp: 'Arsénico disuelto · ICP-OES',
  asx: 'Arsénico',
  cd: 'Cadmio total',
  cdd: 'Cadmio disuelto',
  cdx: 'Cadmio',
  mo: 'Molibdeno total',
  mod: 'Molibdeno disuelto',
  mox: 'Molibdeno',
  al: 'Aluminio total',
  ald: 'Aluminio disuelto',
  alx: 'Aluminio',
  zn: 'Zinc total',
  znd: 'Zinc disuelto',
  znx: 'Zinc',
  ni: 'Níquel total',
  nid: 'Níquel disuelto',
  nix: 'Níquel',
  co: 'Cobalto total',
  cod: 'Cobalto disuelto',
  cox: 'Cobalto',
  cr: 'Cromo total',
  crd: 'Cromo disuelto',
  crx: 'Cromo',
  pb: 'Plomo total',
  pbd: 'Plomo disuelto',
  pbx: 'Plomo',
  seleniox: 'Selenio',
  ph: 'pH',
  so4: 'Sulfato',
  ce: 'Conductividad',
  temp: 'Temperatura del agua',
  od: 'Oxígeno disuelto',
  sat: 'Saturación de oxígeno',
  turb: 'Turbiedad',
  cl: 'Cloruro',
  no3n: 'Nitrato como nitrógeno',
  po4p: 'Fosfato como fósforo',
  ca: 'Calcio',
  mg: 'Magnesio',
  k: 'Potasio',
  na: 'Sodio',
}
const locations: Record<string, string> = {
  ...Object.fromEntries(maipo.points.map((p) => [p.site, p.location])),
  ...smaSites,
  'DGA-SF': 'San Francisco antes de Yerba Loca',
  'DGA-YL': 'Yerba Loca antes de San Francisco',
  'DGA-MO': 'Molina antes de San Francisco',
  'MP-EM': 'El Monte',
  'MP-CO': 'Después del estero Colina',
  'MP-HU': 'Después del estero Hualtatas',
  'MP-ZA': 'Después del Zanjón de la Aguada',
}
export const place = (site: string) => locations[site] ?? site
export const parameter = (key: string) => names[key] ?? key
const units: Record<string, string> = {
  ph: '',
  ce: 'µS/cm',
  temp: '°C',
  sat: '%',
  turb: 'NTU',
}
export const unit = (key: string) => units[key] ?? 'mg/L'
export const pretty = (p: Reading) =>
  [p.raw, unit(p.parameter)].filter(Boolean).join(' ')
export const unique = <T>(v: T[]) => [...new Set(v)]
// Una sola campaña, sin horas publicadas. El eje identifica laboratorios, no horas.
export const labName = (p: Reading) => p.sample?.split('-').at(-1) ?? ''
export const dayNumber = (d: string) => Date.parse(d + 'T00:00:00Z') / 86400000
export const short = (d: string) => date(d, false)
export const stamp = (p: Reading) =>
  [short(p.day), p.time || p.slot].filter(Boolean).join(' · ')
export const span = (a: string, b: string) =>
  a === b
    ? short(a)
    : (a.slice(0, 7) === b.slice(0, 7)
        ? Number(a.slice(-2))
        : date(a, a.slice(0, 4) !== b.slice(0, 4))) +
      ' – ' +
      short(b)
// Las páginas de PostgreSQL se ordenan por hora, con las horas nulas al final.
export const storageOrder = (a: Reading, b: Reading) =>
  a.day.localeCompare(b.day) ||
  a.time.localeCompare(b.time) ||
  ((a.sample ?? '') < (b.sample ?? '')
    ? -1
    : (a.sample ?? '') > (b.sample ?? '')
      ? 1
      : 0) ||
  (a.row ?? 0) - (b.row ?? 0)

// Para recorrer una jornada se conoce el orden de las rondas incluso sin hora.
export const order = (a: Reading, b: Reading) =>
  a.day === b.day && a.slot && b.slot && a.slot !== b.slot
    ? a.slot.localeCompare(b.slot, 'es')
    : storageOrder(a, b)

// Un turno sin hora se sitúa por orden de campaña, nunca a medianoche.
// La misma escala categórica sirve al gráfico y a la descarga.
export function roundAxis(points: Reading[]) {
  if (!points.some((p) => p.slot && !p.time)) return []
  const singleDay = points.every((p) => p.day === points[0].day)
  return [...points].sort(order).map((p) => ({
    point: p,
    label: (singleDay ? '' : p.day.slice(-2) + ' · ') + (p.time || p.slot),
  }))
}

export function reference(study: Study, key: string): Reference | undefined {
  // La figura 2 aplica la misma referencia de riego al río y al pozo.
  // La captación de San Enrique tiene otra referencia y otro uso.
  if (study.mode === 'labs') {
    if (key === 'mn' || key === 'cu')
      return {
        preliminary: true,
        value: magnitude(maipo.irrigation)!,
        use: 'riego',
        source: 'NCh 1333 según PUCV',
        url: maipo.report + '#page=3',
      }
    return
  }
  if (study.area === 'captacion')
    return {
      value: Number(report.intake.intakeLimit.replace(',', '.')),
      use: 'captación',
      source: 'Gob.cl',
      url: report.url,
    }
  if (study.area === 'potable') {
    const m = potable.metales[key as keyof typeof potable.metales]
    if (m)
      return {
        value: m.referencia,
        use: 'agua potable',
        source: 'SISS',
        url: waterReport,
      }
    return
  }
  // Gob.cl prints a separate irrigation reference with each preliminary result.
  if (study.id === 'pre') {
    const value = (
      { mnx: 0.2, cux: 0.2, alx: 5, fex: 5 } as Record<string, number>
    )[key]
    if (value)
      return {
        value,
        preliminary: true,
        use: 'riego',
        source: 'Gob.cl',
        url: report.url,
      }
    return
  }
  if (Object.hasOwn(irrigationMaxima, key)) {
    return {
      value: irrigationMaxima[key as keyof typeof irrigationMaxima],
      use: 'riego',
      url: standard,
      source: 'NCh 1333',
    }
  }
}
export function refLabel(ref: Reference) {
  return num(ref.value, ref.value < 1 ? 2 : 0) + ' mg/L'
}
export const sitesOf = (s: Study) => {
  const places = unique((s.index?.series ?? s.points).map((p) => p.site))
  return places.includes('RM-LA')
    ? ['RM-LA', ...places.filter((p) => p !== 'RM-LA')]
    : places
}

export const pageSize = 25
export const studyDays = (s: Study) =>
  s.index?.days ?? unique(s.points.map((p) => p.day)).sort()
export function seriesInfo(s: Study, site: string, key: string) {
  return s.index?.series.find((v) => v.site === site && v.parameter === key)
}
function calendar(s: Study, site: string, key: string) {
  const index = s.index
  const info = seriesInfo(s, site, key)
  return index && info
    ? index.calendars[info.calendar].map((n) => index.days[n])
    : series(s, site, key)
        .map((p) => p.day)
        .reverse()
}

type View = 'grafico' | 'tabla' | 'comparar'
type Period = '7' | '30' | 'todo' | 'fechas'
interface Pair {
  study: Study
  site: string
  days: Set<string>
  points: Reading[]
}
export interface Selection {
  study: string
  site: string
  metal: string
  view: View
  period: Period
  from: string
  to: string
  page?: number
  peer?: string
  peerSite?: string
  day?: string
  time?: string
  sample?: string
  row?: number
}
export function keyAt(p?: Reading) {
  return { day: p?.day, time: p?.time, sample: p?.sample, row: p?.row }
}

// Cada tabla traduce los números de fila a los de la edición siguiente.
// Los enlaces anteriores al 25 no incluían la fecha de la planilla.
const networkEditions: [string, Record<string, number>][] = [
  ['2026-12-22', rows22],
  ['2026-12-24', rows24],
  ['2026-12-25', rows25],
  ['2026-12-26', rows26],
]

function networkRow(q: URLSearchParams, sample?: string, row?: number) {
  const old = /^Fila (\d+)$/.exec(sample ?? '')?.[1]
  const edition = q.get('planilla') ?? (old ? '2026-12-22' : '2026-12-24')
  const start = networkEditions.findIndex(([date]) => date === edition)
  if (start < 0) return
  let current = Number(old ?? /^Hoja1 · Fila (\d+)$/.exec(sample ?? '')?.[1] ?? row)
  for (let i = start; i < networkEditions.length; i++) {
    current = networkEditions[i][1][String(current)]
    if (!current) return
  }
  return current
}

export function readSelection(
  search: string,
  station: Station,
  metal: Metal,
): Partial<Selection> {
  const q = new URLSearchParams(search)
  const study = q.get('estudio') || 'sma'
  let sample = q.get('muestra') ?? undefined
  let row = q.has('fila') ? Number(q.get('fila')) : undefined
  if (study === 'red') {
    const current = networkRow(q, sample, row)
    if (current) {
      sample = 'Hoja1 · Fila ' + current
      if (row) row = current
    }
  }
  return {
    study,
    site: study === 'sma' ? station : (q.get('punto') ?? undefined),
    metal:
      study === 'sma'
        ? metal
        : (q.get('parametro') ?? (study === 'monitoreo' ? 'cu' : 'mn')),
    view:
      q.get('vista') === 'comparar'
        ? 'comparar'
        : q.get('vista') === 'tabla'
          ? 'tabla'
          : 'grafico',
    period: ['7', '30', 'todo', 'fechas'].includes(q.get('periodo') ?? '')
      ? (q.get('periodo') as Period)
      : undefined,
    from: q.get('desde') ?? undefined,
    to: q.get('hasta') ?? undefined,
    page: /^\d+$/.test(q.get('pagina') ?? '')
      ? Number(q.get('pagina'))
      : undefined,
    peer: q.get('con') ?? undefined,
    peerSite: q.get('otro') ?? undefined,
    day: q.get('fecha') ?? undefined,
    time: q.get('hora') ?? undefined,
    sample,
    row,
  }
}
export function studyURL(study: string, site?: string, key?: string) {
  if (study === 'sma')
    return riverPath(
      (site ?? 'RM-LA') as Station,
      key && Object.hasOwn(metals, key) ? (key as Metal) : 'mn',
      'mediciones',
    )
  const q = new URLSearchParams({ estudio: study })
  if (site) q.set('punto', site)
  if (key) q.set('parametro', key)
  return (
    (study === 'monitoreo' || study === 'colina' ? chartPath : '/mediciones') +
    '?' +
    q
  )
}
export function link(sel: Selection) {
  const url = new URL(
    studyURL(sel.study, sel.site, sel.metal),
    'https://alertasanitaria.cl',
  )
  const q = url.searchParams
  if (sel.view !== 'grafico') q.set('vista', sel.view)
  if (sel.view === 'tabla' && sel.page && sel.page > 1)
    q.set('pagina', String(sel.page))
  if (sel.view === 'comparar') {
    if (sel.peer) q.set('con', sel.peer)
    if (sel.peerSite) q.set('otro', sel.peerSite)
  }
  if (sel.period !== defaultPeriod(sel.study)) q.set('periodo', sel.period)
  if (sel.period === 'fechas') {
    q.set('desde', sel.from)
    q.set('hasta', sel.to)
  }
  if (sel.day) {
    q.set('fecha', sel.day)
    if (sel.time) q.set('hora', sel.time)
    if (sel.sample) q.set('muestra', sel.sample)
    if (sel.row) q.set('fila', String(sel.row))
    if (sel.study === 'red' && (sel.sample || sel.row))
      q.set('planilla', potable.publicacion)
  }
  return url.pathname + url.search
}

function defaultPeriod(id: string): Period {
  return ['sma', 'peak', 'red'].includes(id)
    ? '7'
    : id.startsWith('arc')
      ? '30'
      : 'todo'
}
function series(study: Study, site: string, metal: string) {
  return study.points
    .filter((p) => p.site === site && p.parameter === metal)
    .sort(order)
}
function matches(
  catalog: Study[],
  source: Study,
  site: string,
  key: string,
  days: Set<string>,
  monitoring: boolean,
) {
  const pairs: Pair[] = []
  for (const peer of catalog) {
    if (peer.area !== source.area) continue
    const same = source.id === peer.id
    // Only Los Almendros has a reviewed cross-program correspondence.
    if (
      !same &&
      !(
        site === 'RM-LA' &&
        [source, peer].every((s) => ['sma', 'dga', 'nsca'].includes(s.id))
      )
    )
      continue
    for (const other of same ? sitesOf(peer) : [site]) {
      if (same && other === site) continue
      const shared = calendar(peer, other, key).filter(
        (d) =>
          days.has(d) &&
          (!monitoring ||
            same ||
            agencyDates.some((a) => a.peer === peer.id && a.day === d)),
      )
      if (shared.length)
        pairs.push({
          study: peer,
          site: other,
          points: series(peer, other, key).filter((p) =>
            shared.includes(p.day),
          ),
          days: new Set(shared.reverse()),
        })
    }
  }
  return pairs.sort(
    (a, b) =>
      Number(a.study === source) - Number(b.study === source) ||
      Array.from(b.days).at(-1)!.localeCompare(Array.from(a.days).at(-1)!),
  )
}

export function resolveQuery(catalog: Study[], input: Partial<Selection>) {
  const source = input.study === 'monitoreo' ? 'sma' : input.study
  const study = catalog.find((s) => s.id === source) ?? catalog[0]
  const monitoring =
    input.study === 'monitoreo' &&
    study.id === 'sma' &&
    studyDays(study).some(monitoringDates)
  const sites = sitesOf(study).filter(
    (site) => !monitoring || monitoringSites.includes(site),
  )
  // Los enlaces de riego sin punto pueden pedir un parámetro o día que
  // la nueva bocatoma no tiene. Conservar el primer canal que sí lo midió.
  const requestedMetal = input.metal
  const compatible =
    study.id === 'anam' && !input.site && requestedMetal
      ? sites.find((s) => {
          const days = calendar(study, s, requestedMetal)
          return input.day ? days.includes(input.day) : days.length > 0
        })
      : undefined
  const site = sites.find((s) => s === input.site) ?? compatible ?? sites[0]
  const present = new Set(
    (study.index?.series ?? study.points)
      .filter((p) => p.site === site)
      .map((p) => p.parameter),
  )
  // En estos informes los controles de terreno se repiten en cada toma.
  // Respetar el orden del certificado permite abrir la toma más reciente.
  const keys =
    study.id === 'laboratorio'
      ? [...present]
      : Object.keys(names).filter((k) => present.has(k))
  const metal =
    keys.find((k) => k === input.metal) ??
    keys.find((k) => k.replace(/x$/, '') === input.metal?.replace(/x$/, '')) ??
    keys[0]
  const dates = calendar(study, site, metal)
  // Los índices de "dates" siguen siendo los de la serie completa. Filtrar
  // esa lista desplazaría las filas al llegar una nueva edición de la SMA.
  const days = unique(dates)
    .reverse()
    .filter((day) => !monitoring || monitoringDates(day))
  const last = days.at(-1)!
  const daysLong = dayNumber(last) - dayNumber(days[0]) + 1
  const studyId = monitoring ? 'monitoreo' : study.id
  let period = input.period ?? defaultPeriod(studyId)
  // Un enlace antiguo con una toma identificada sigue abriéndola después
  // de que lleguen nuevos informes y se desplace la semana de portada.
  if (
    !input.period &&
    input.day &&
    days.includes(input.day) &&
    dayNumber(last) - dayNumber(input.day) >= Number(period)
  )
    period = 'todo'
  if (Number(period) >= daysLong || days.length === 1) period = 'todo'
  const from =
    period === 'fechas' && input.from && days.includes(input.from)
      ? input.from
      : days[0]
  const to =
    period === 'fechas' &&
    input.to &&
    days.includes(input.to) &&
    input.to >= from
      ? input.to
      : last
  const pairs = matches(
    catalog,
    study,
    site,
    metal,
    new Set(days),
    monitoring,
  ).filter(
    (pair) =>
      !monitoring ||
      (pair.site === 'RM-LA' &&
        site === pair.site &&
        (pair.study.id === 'nsca' || metal === 'mnd') &&
        agencyDates.some(
          ({ day, peer }) => peer === pair.study.id && pair.days.has(day),
        )) ||
      (pair.study.id === 'sma' && monitoringSites.includes(pair.site)),
  )
  // En el plan, comparar sin elegir otra fuente mantiene la serie de 15 días.
  if (monitoring)
    pairs.sort(
      (a, b) => Number(a.study.id !== 'sma') - Number(b.study.id !== 'sma'),
    )
  const pair =
    input.view === 'comparar'
      ? pairs.find(
          (p) =>
            (!input.peer || p.study.id === input.peer) &&
            (!input.peerSite || p.site === input.peerSite),
        )
      : undefined
  const view: View = pair
    ? 'comparar'
    : input.view === 'tabla'
      ? 'tabla'
      : 'grafico'
  const inRange = (day: string) =>
    pair
      ? pair.days.has(day)
      : day >= from &&
        day <= to &&
        (!(Number(period) > 0) ||
          dayNumber(last) - dayNumber(day) < Number(period))
  const positions = dates.flatMap((day, i) => (inRange(day) ? [i] : []))
  const total = positions.length
  const split = seriesInfo(study, site, metal)?.splits?.find(
    ([i, time, sample, row]) =>
      dates[i] === input.day &&
      (input.time === undefined || time === input.time) &&
      (!input.sample || sample === input.sample) &&
      (!input.row || row === input.row),
  )
  const requested = split?.[0] ?? positions.find((i) => dates[i] === input.day)
  // Date filters use complete server pages. Short ranges can cross a boundary
  // and still fit in one table, without another trip to the pager.
  const buckets = unique(positions.map((i) => Math.floor(i / pageSize)))
  const pages = total <= pageSize ? 1 : buckets.length
  const chosenPage =
    requested === undefined
      ? 1
      : buckets.indexOf(Math.floor(requested / pageSize)) + 1
  const page =
    view === 'tabla'
      ? Math.min(
          pages,
          Math.max(
            1,
            Math.floor(
              requested !== undefined && positions.includes(requested)
                ? chosenPage
                : input.page || 1,
            ),
          ),
        )
      : 1
  const visible =
    view === 'tabla' && pages > 1
      ? positions.filter((i) => Math.floor(i / pageSize) === buckets[page - 1])
      : positions
  const state: Selection = {
    study: studyId,
    site,
    metal,
    period,
    view,
    from,
    to,
    page: view === 'tabla' ? page : undefined,
    peer: pair?.study.id,
    peerSite: pair?.site,
    ...(requested !== undefined && visible.includes(requested)
      ? {
          day: input.day,
          time: input.time,
          sample: input.sample,
          row: input.row,
        }
      : {}),
  }
  return {
    study,
    sites,
    keys,
    metal,
    site,
    days,
    daysLong,
    pairs,
    pair,
    total,
    pages,
    page,
    visible,
    dates,
    state,
    range: [dates[positions.at(-1)!], dates[positions[0]]],
  }
}

export function selectData(catalog: Study[], input: Partial<Selection>) {
  const query = resolveQuery(catalog, input)
  const { study, site, metal, pair, dates } = query
  const data = series(study, site, metal)
  const wanted = new Set(query.visible)
  const points = data.filter((p, i) =>
    wanted.has(p.position ?? dates.length - i - 1),
  )
  if (
    !points.length ||
    points.length !== query.visible.length ||
    points.some((p, i) => p.day !== dates[query.visible.at(-1 - i)!]) ||
    (pair &&
      pair.points.length !==
        calendar(pair.study, pair.site, metal).filter((d) => pair.days.has(d))
          .length)
  )
    throw Error('La serie no corresponde a esta edición.')
  const entries = pair
    ? points.filter((p, i) => points[i + 1]?.day !== p.day)
    : points
  const chosen =
    entries.find(
      (r) =>
        r.day === input.day &&
        (r.time === input.time || (input.sample && !input.time && !r.time)) &&
        (!input.sample || r.sample === input.sample) &&
        (!input.row || r.row === input.row),
    ) ?? entries.findLast((p) => p.day === input.day)
  const selected = chosen ?? entries.at(-1)!
  const primary: Series = { study, site, label: place(site), points }
  const secondary: Series | undefined = pair
    ? {
        study: pair.study,
        site: pair.site,
        label: place(pair.site),
        points: pair.points,
      }
    : undefined
  const display: Display = {
    ...(query.state.study === 'monitoreo' && { monitoring: true }),
    primary,
    secondary,
    selected,
    parameter: unconfirmedFraction(selected)
      ? parameter(metal).replace(/ total$/, '')
      : parameter(metal),
    unit: unit(metal),
    reference:
      unconfirmedFraction(selected) && !secondary
        ? undefined
        : reference(study, metal),
  }
  const state = { ...query.state, ...keyAt(chosen) }
  return {
    ...query,
    state,
    display,
    entries,
    data: display.monitoring
      ? data.filter((p) => monitoringDates(p.day))
      : data,
  }
}
export type Model = ReturnType<typeof selectData>
