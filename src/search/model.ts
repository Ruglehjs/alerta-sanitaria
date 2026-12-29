export const labels = {
  lugares: 'Ríos y comunas',
  mediciones: 'Mediciones',
  fuentes: 'Fuentes y documentos',
  noticias: 'Noticias',
  cronologia: 'Cronología',
  datos: 'Datos importantes',
  aportes: 'Aportes ciudadanos',
  secciones: 'Secciones y estudios',
}

export type Group = keyof typeof labels
export type Entry = {
  group: Group
  title: string
  meta: string
  href: string
  detail?: string
  day?: string
  measure?: {
    series: string
    site?: string
    parameter?: string
    time?: string
    kind?: 'sample' | 'daily' | 'preliminary'
    uncertain?: boolean
    reference?: {
      use: string
      max: number
      min?: number
      preliminary?: boolean
    }
    value: number | null
    unit: string
    area: string
    tone: string
  }
  sections?: string[]
  terms?: string[]
  place?: string
  eventDay?: string
  eventEnd?: string
  milestone?: 'spill' | 'charges'
  company?: import('../company').CompanyRecord
  referenceLink?: [string, string]
  passages?: string[]
  questions?: string[]
  excerpt?: string
  limitationAt?: number
  document?: string
  keywords?: string
}

const months: Record<string, string> = {
  enero: 'ene',
  febrero: 'feb',
  marzo: 'mar',
  abril: 'abr',
  mayo: 'may',
  junio: 'jun',
  julio: 'jul',
  agosto: 'ago',
  septiembre: 'sept',
  octubre: 'oct',
  noviembre: 'nov',
  diciembre: 'dic',
}

export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/(\d)[.,](?=\d)/g, '$1,')
    .replace(/[^a-z0-9,]+/g, ' ')
    .replace(/,(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function prepare(entries: Entry[]) {
  return entries.map(({ keywords, ...entry }) => {
    const title = normalize(entry.title)
    const visible =
      ' ' +
      title +
      ' ' +
      normalize(entry.meta + ' ' + (entry.detail ?? '')) +
      ' '
    const text =
      visible + normalize(labels[entry.group] + ' ' + (keywords ?? '')) + ' '
    return { entry, title, visible, text }
  })
}
export type Index = ReturnType<typeof prepare>

const symbols = new Set([
  'cu',
  'mn',
  'cd',
  'as',
  'fe',
  'mo',
  'ph',
  'pb',
  'zn',
  'al',
  'ni',
  'cr',
  'co',
  'cl',
])
const connectors = new Set([
  'de',
  'del',
  'el',
  'la',
  'los',
  'las',
  'en',
  'y',
  'un',
  'una',
  'para',
])

// Una fecha puede coincidir también con una hora o una fila del informe.
function requestedDay(phrase: string) {
  const iso = phrase.match(/\b\d{4} \d\d \d\d\b/)
  if (iso) return iso[0].replaceAll(' ', '-')
  const numeric = phrase.match(/\b(\d{1,2}) (\d{1,2}) (\d{4})\b/)
  const date =
    numeric ??
    phrase.match(/\b(\d{1,2}) (?:de )?([a-z]{3,4})(?: (?:de )?(\d{4}))?\b/)
  if (!date) return
  const month = numeric
    ? Number(date[2])
    : Object.values(months).indexOf(date[2]) + 1
  if (month >= 1 && month <= 12)
    return [
      date[3] ?? '',
      String(month).padStart(2, '0'),
      date[1].padStart(2, '0'),
    ].join('-')
}

function measurementPriority(query: string, phrase: string) {
  const day = requestedDay(phrase)
  const words = new Set(phrase.split(' '))
  const codes = query
    .split(/\s+/)
    .filter((word) => /[\d-]/.test(word))
    .map(normalize)
    .filter((code) => !day || requestedDay(code) !== day)
  return (entry: Entry, text: string) => {
    if (day && !entry.day?.endsWith(day)) return -2
    // Un código completo como M3 tiene prioridad sobre un prefijo de M30.
    if (!codes.every((code) => text.includes(' ' + code + ' '))) return -1
    const study = entry.measure?.series.split('|', 1)[0]
    return Number(!!study && words.has(study))
  }
}

export function matches(index: Index, query: string) {
  const input = query.slice(0, 140)
  const phrase = normalize(input).replace(/\b[a-z]+\b/g, (word) =>
    Object.hasOwn(months, word) ? months[word] : word,
  )
  const order = Object.keys(labels)
  const terms = phrase
    .split(' ')
    .filter((word) => word && !connectors.has(word))
    .map(
      (word) =>
        ' ' + word + (/^\d+$/.test(word) || symbols.has(word) ? ' ' : ''),
    )
  const priority = measurementPriority(input, phrase)
  const groups = new Map<
    Group,
    { entry: Entry; score: number; priority: number }[]
  >()
  if (terms.length) {
    for (const { entry, title, visible, text } of index) {
      if (!terms.every((term) => text.includes(term))) continue
      const score =
        title === phrase || title === 'rio ' + phrase
          ? 5
          : title.startsWith(phrase) || title.startsWith('rio ' + phrase + ' ')
            ? 4
            : title.includes(phrase)
              ? 3
              : terms.every((term) => visible.includes(term))
                ? 2
                : 1
      const rows = groups.get(entry.group) ?? []
      // Una definición también coincide con el nombre de la serie.
      rows.push({
        entry,
        score: entry.terms ? Math.min(score, 3) : score,
        priority: entry.group === 'mediciones' ? priority(entry, text) : 0,
      })
      groups.set(entry.group, rows)
    }
  }
  return Array.from(groups, ([id, rows]) => {
    // La relevancia del grupo se conserva aunque cambie la primera medición.
    const top = rows.reduce((best, row) => Math.max(best, row.score), 0)
    if (id === 'mediciones') {
      rows.sort(
        (a, b) =>
          b.priority - a.priority ||
          (b.entry.day ?? '').localeCompare(a.entry.day ?? '') ||
          (b.entry.measure?.time ?? '').localeCompare(
            a.entry.measure?.time ?? '',
          ) ||
          Number(b.entry.measure?.parameter === 'Manganeso total') -
            Number(a.entry.measure?.parameter === 'Manganeso total') ||
          b.score - a.score,
      )
    } else rows.sort((a, b) => b.score - a.score)
    // Los nombres de parámetros, el lugar y el estudio tienen prioridad
    // sobre una mención incidental en una nota o una referencia.
    const score = id === 'mediciones' && top >= 2 ? Math.min(4, top + 1) : top
    return { id, score, items: rows.map((row) => row.entry) }
  }).sort(
    (a, b) => b.score - a.score || order.indexOf(a.id) - order.indexOf(b.id),
  )
}

// La URL identifica la cita, nunca lleva el texto elegido por el modelo.
// La página de una noticia cambia al publicarse otras, su slug se conserva.
export function passageId(entry: Entry, text: string) {
  const key = [
    entry.href.replace(/([?&])pagina=\d+&/, '$1'),
    entry.title,
    entry.meta,
    entry.day,
    entry.document,
    text,
  ].join('\n')
  let id = 2166136261
  for (let i = 0; i < key.length; i++)
    id = Math.imul(id ^ key.charCodeAt(i), 16777619)
  return (id >>> 0).toString(36)
}
