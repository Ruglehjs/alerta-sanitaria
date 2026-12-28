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
export function matches(index: Index, query: string) {
  const phrase = normalize(query.slice(0, 140)).replace(
    /\b[a-z]+\b/g,
    (word) => (Object.hasOwn(months, word) ? months[word] : word),
  )
  const order = Object.keys(labels)
  const terms = phrase
    .split(' ')
    .filter((word) => word && !connectors.has(word))
    .map(
      (word) =>
        ' ' + word + (/^\d+$/.test(word) || symbols.has(word) ? ' ' : ''),
    )
  const groups = new Map<Group, { entry: Entry; score: number }[]>()
  if (terms.length) {
    for (const { entry, title, visible, text } of index) {
      if (!terms.every((term) => text.includes(term))) continue
      // A igual relevancia se conserva el orden editorial o la hora de muestreo.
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
      rows.push({ entry, score: entry.terms ? Math.min(score, 3) : score })
      groups.set(entry.group, rows)
    }
  }
  return Array.from(groups, ([id, rows]) => {
    rows.sort((a, b) => b.score - a.score)
    // Los nombres de parámetros, el lugar y el estudio tienen prioridad
    // sobre una mención incidental en una nota o una referencia.
    const top = rows[0].score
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
