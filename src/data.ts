import photos from './riverPhotos.json'
import regional from '../public/data/gore.json'
export const stations = {
  'RM-LA': 'Río Mapocho · Los Almendros',
  'SF-AYL': 'San Francisco · Antes de Yerba Loca',
  'SF-PMS': 'San Francisco · SF-PMS',
  'SF-VTO': 'San Francisco · SF-VTO',
  'YL-ASF': 'Estero Yerba Loca · YL-ASF',
}
export const smaSites = {
  'RM-LA': 'Los Almendros',
  'SF-AYL': 'San Francisco antes de Yerba Loca',
  'SF-VTO': 'San Francisco · SF-VTO',
  'SF-PMS': 'Paso Marchant · SF-PMS',
  'YL-ASF': 'Yerba Loca · YL-ASF',
} satisfies Record<Station, string>
export const metals = {
  mn: ['Mn', 'Manganeso total'],
  mnd: ['Mn', 'Manganeso disuelto'],
  cu: ['Cu', 'Cobre total'],
  cd: ['Cd', 'Cadmio total'],
  as: ['As', 'Arsénico total'],
  fe: ['Fe', 'Hierro total'],
  mo: ['Mo', 'Molibdeno total'],
}
export type Station = keyof typeof stations
export type Metal = keyof typeof metals
export type Reading = {
  value: number
  op: '<' | '='
  ld: number
  lq: number
  row: number
}
type Sample = {
  station: Station
  sample: string
  sampledAt: string
  sheetAt: string
  fieldReport: string | null
  results: Record<Metal, Reading>
}
type Batch = {
  day: string
  published: string
  document: string
  letter?: string
  samples: Sample[]
}
export type Point = Omit<Batch, 'samples'> & Sample
export type Snapshot = {
  batches: Batch[]
  checkedAt: string
  deis?: {
    checkedAt: string
    historical: number
    results: number
    samples: number
    below: number
    dga: number
    lastDga: string
    seremi: number
    lastSeremi: string
  }
}
export const ficha = 'https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536'
export const sma = 'https://snifa.sma.gob.cl/General/Descargar/'
export const health =
  'https://www.minsal.cl/comunicado-de-prensa-como-ministerio-de-salud-hemos-decidido-decretar-alerta-sanitaria-en-la-region-metropolitana/'
export const gore = regional.source
export const regionalPoints = regional.points
export const irrigation = sma + '1104458097#page=105'
export const date = (d: string, year = true) =>
  new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
  })
    .format(new Date(d.length === 10 ? d + 'T12:00Z' : d))
    .replaceAll('.', '')
    // WebKit abrevia septiembre como «sep» y el HTML de Node usa «sept».
    .replace(/\bsep\b/, 'sept')
export const hour = (d: string) =>
  new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(d))
export function age(d: string, clock: number) {
  const h = Math.floor((clock - Date.parse(d)) / 3600000)
  return h < 1
    ? 'hace menos de 1 h'
    : h < 48
      ? 'hace ' + h + ' h'
      : 'hace ' + Math.floor(h / 24) + ' días'
}
export const num = (n: number, min = 0) =>
  n.toLocaleString('es-CL', {
    minimumFractionDigits: min,
    maximumFractionDigits: 9,
  })
export const value = (r: Reading) =>
  (r.op === '<' ? '< ' : '') + num(r.value, Number.isInteger(r.value) ? 0 : 2)
export const series = (data: Snapshot, key: Station): Point[] =>
  data.batches.flatMap(({ samples, ...b }) =>
    samples.filter((s) => s.station === key).map((s) => ({ ...b, ...s })),
  )

export const irrigationMaxima = {
  mn: 0.2,
  cu: 0.2,
  cd: 0.01,
  as: 0.1,
  fe: 5,
  mo: 0.01,
  zn: 2,
  al: 5,
  so4: 250,
}
export const limits: Partial<Record<Metal, number>> = irrigationMaxima
export const standard = sma + '2061200054201#page=17'
export function limitLabel(max: number) {
  return num(max, max < 1 ? 2 : 0) + ' mg/L'
}
export function exceedance(amount: number, max: number) {
  const ratio =
    Math.round((amount / max + Number.EPSILON * (amount / max)) * 100) / 100
  return ratio === 1 && amount > max ? '> 1' : num(ratio)
}

export function compare(m: Metal, r: Reading) {
  const max = limits[m]
  if (max === undefined || r.op === '<')
    return {
      state: 'neutral',
      text:
        r.op === '<'
          ? 'Bajo el límite de cuantificación'
          : 'Sin referencia para esta fracción',
    }
  if (r.value <= max)
    return { state: 'within', text: 'Dentro del límite de riego' }
  const factor = exceedance(r.value, max)
  return { state: 'high', factor, text: factor + ' veces el límite de riego' }
}

export { photos }
export function riverForStation(station: Station) {
  return (Object.keys(photos) as (keyof typeof photos)[]).find((key) =>
    photos[key].stations.includes(station),
  )!
}
