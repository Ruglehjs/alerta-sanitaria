import regional from '../public/data/gore.json'
export const stations = {
  'RM-LA': 'Río Mapocho · Los Almendros',
  'SF-AYL': 'San Francisco · Antes de Yerba Loca',
  'SF-PMS': 'San Francisco · SF-PMS',
  'SF-VTO': 'San Francisco · SF-VTO',
  'YL-ASF': 'Estero Yerba Loca · YL-ASF',
}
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
  samples: Sample[]
}
export type Point = Omit<Batch, 'samples'> & Sample
export type Snapshot = { batches: Batch[]; checkedAt: string }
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

export const manganeseLimit = 0.2
export const limits: Partial<Record<Metal, number>> = {
  mn: manganeseLimit,
  cu: 0.2,
  cd: 0.01,
  as: 0.1,
  fe: 5,
  mo: 0.01,
}
export const standard = sma + '2061200054201#page=17'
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
  const factor = num(+(r.value / max).toFixed(2))
  return { state: 'high', factor, text: factor + ' veces el límite de riego' }
}

export const photos = {
  mapocho: {
    name: 'Río Mapocho y Gran Torre Santiago, Providencia',
    by: 'Deensel · CC BY 2.0 · 2018',
    url: 'https://commons.wikimedia.org/wiki/File:Gran_Torre_Santiago_(39693576311).jpg',
  },
  'san-francisco': {
    name: 'San Francisco antes de Yerba Loca',
    by: 'SMA · Foto 20 · 1 dic 2026',
    url: sma + '1104458097#page=48',
  },
  'yerba-loca': {
    name: 'Valle de Yerba Loca',
    by: 'Consejo de Monumentos Nacionales · p. 6',
    url: 'https://www.monumentos.gob.cl/sites/default/files/2024-12/Apuntes%20%20para%20el%20Aula%20Yerba%20Loca%202022.pdf#page=6',
  },
}
