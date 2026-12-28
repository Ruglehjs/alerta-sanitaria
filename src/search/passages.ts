import { analysisIntent, analysisPlan, needsReport } from './compare'
import { orient, scopes, type Scope } from './orientation'
import { suggestedIntent } from './suggestions'
import { contextIntent, contextPlan, concepts } from './context'
import { welcome, townForQuestion, wantsHelpReporting } from './guidance'
import { matches, normalize, passageId, type Index, type Entry } from './model'

const modes = [
  'resumen',
  'tema',
  'medicion',
  'anterior',
  'maximo',
  'minimo',
  'promedio',
  'excesos',
  'evolucion',
  'analisis',
  'orientar',
  'contexto',
  'fuente',
  'seguridad',
  'fuera',
] as const
type Mode = (typeof modes)[number]
export type Intent = {
  modo: Mode
  buscar: string
  periodo: string
  serie?: string
  anchor?: string
  citations?: string[]
  scope?: Scope
}
export type Turn = {
  answer?: Plan
  question: string
  topic: string
  title: string
  sources?: string[]
  detail?: string
  href?: string
  mode: Mode
  period?: string
}
export type Plan = {
  query: string
  options: Entry[]
  mode: Mode
  note: string
  focus?: string
  scope?: Scope
  comparison?: 'change' | 'period' | 'sites'
  digest?: boolean
  approximate?: boolean
  period?: string
  citations?: string[]
}

const filler = new Set(
  (
    'que cual cuales cuando cuanto cuanta cuantos cuantas como quien donde ' +
    'se del de la las el los en a hay ha han por para un una unos y al es son sobre ' +
    'fue fueron ultimo ultima ultimas ultimos reciente recientes mas ' +
    'medicion mediciones midio midieron medido detecto detectaron encontraron ' +
    'tiene nivel niveles concentracion cantidad valor valores registro ' +
    'paso pasando ocurrido ocurrio sucedido sucedio dicen dice dijo declaro ' +
    'cuentame explicame muestra muestrame quiero quisiera saber sabe sabemos respecto acerca ' +
    'limite supero superado superaron supera superan veces excedio excedieron ' +
    'dame dime ponme novedades novedad actualizaciones actualizacion noticias noticia ' +
    'hoy ayer nuevo nuevos dia resumen favor maximo minimo promedio evolucion anterior ' +
    'tanto actualizado recientemente'
  ).split(' '),
)

export const chileDay = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' }).format(
    new Date(),
  )
const offset = (day: string, n: number) =>
  new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10)
const displayDate = (day: string) =>
  new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day))
const words = (s: string) =>
  normalize(s)
    .split(' ')
    .filter((w) => w && !filler.has(w))

const week = /\b(?:esta semana|(?:los )?ultimos (?:7|siete) dias)\b/
const aggregates = ['maximo', 'minimo', 'promedio', 'excesos', 'evolucion']
const previousReading =
  /^(?:y )?(?:cual fue |cuanto dio |muestrame )?(?:la |el )?(?:medicion |toma |lectura |valor )?(?:anterior|previ[oa]|(?:de )?antes)$/
const change =
  /\b(?:subio|aumento|disminuyo|bajo respecto|bajo o)\b|^(?:y )?bajo$|\b(?:cambio|vario) (?:desde|respecto|frente)/
const documentary =
  /\b(?:por que|a que se debe|que (?:explica|implica|significa|dicen?|es(?! lo ultimo))|como se midio|no coinciden?|discrepancias?|difieren|inconsistencias?|contradicciones?|diferencias? (?:entre|hallaron|encontraron|detectaron)|declaro|informo|dijo|anuncio|respondio)\b/

// Miles de tomas repiten los mismos nombres. Prepararlos una vez por edición.
const measurementCatalogs = new WeakMap<
  Index,
  {
    measures: Index
    names: Set<string>
    sites: string[]
    rivers: string[]
  }
>()
function measurementCatalog(index: Index) {
  const cached = measurementCatalogs.get(index)
  if (cached) return cached
  const measures = index.filter((row) => row.entry.measure)
  const rivers = index
    .filter((r) => r.entry.group === 'lugares' && r.title.startsWith('rio '))
    .map((r) => normalize(r.entry.title.split(' · ')[0]))
  const names = new Set(measures.map((row) => row.title.split(' ')[0]))
  const places = new Set(
    measures.map((row) => normalize(row.entry.title.split(' · ')[1] ?? '')),
  )
  const sites = [...places]
    .filter((s) => s && !rivers.includes(s))
    .sort((a, b) => b.length - a.length)
  const catalog = { measures, names, sites, rivers }
  measurementCatalogs.set(index, catalog)
  return catalog
}

// El buscador normaliza «17/12/2026» y «2026-12-17» a tres números.
// Una fecha escrita completa prevalece sobre el día que infiera el modelo.
const months =
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(
    ' ',
  )
const namedDate = new RegExp(
  '\\b(?:(\\d{1,2}) (?:al|y|con|versus|vs|a) (?:el |la del )?)?(\\d{1,2}) (?:de )?(' +
    months.join('|') +
    ')(?: (?:de )?(\\d{4}))?\\b',
  'g',
)
function validPeriod(value: string) {
  if (/^(?:hoy|ayer|semana)?$/.test(value)) return true
  const dates = value.split('/')
  return (
    dates.length <= 2 &&
    dates[0] <= dates.at(-1)! &&
    dates.every(
      (d) =>
        /^\d{4}-\d\d-\d\d$/.test(d) &&
        Number.isFinite(Date.parse(d)) &&
        offset(d, 0) === d,
    )
  )
}
const interval = (period: string) => period === 'semana' || period.includes('/')
function calendarDate(text: string, anchor?: string) {
  const years = anchor?.match(/^\d{4}/)?.[0] ?? chileDay().slice(0, 4)
  const dates: { phrase: string; days: string[]; start: number }[] = []
  function stamp(year: string, month: string, day: string) {
    return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  }
  for (const hit of text.matchAll(namedDate)) {
    const [phrase, from, day, name, explicit] = hit
    const month = String(months.indexOf(name) + 1)
    dates.push({
      phrase,
      start: hit.index,
      days: [from, day]
        .filter(Boolean)
        .map((d) => stamp(explicit ?? years, month, d)),
    })
  }
  for (const hit of text.matchAll(
    /\b(\d{4}|\d{1,2}) (\d{1,2}) (\d{4}|\d{1,2})\b/g,
  )) {
    const [phrase, a, month, b] = hit
    if ((a.length === 4) === (b.length === 4)) continue
    dates.push({
      phrase,
      start: hit.index,
      days: [a.length === 4 ? stamp(a, month, b) : stamp(b, month, a)],
    })
  }
  if (!dates.length) return
  dates.sort((a, b) => a.start - b.start)
  const last = dates.at(-1)!
  const phrase = text.slice(dates[0].start, last.start + last.phrase.length)
  const days = dates.flatMap((d) => d.days)
  if (
    /\b(?:compara\w*|versus|vs|entre|respecto)\b/.test(text) &&
    !/\b(?:desde|al)\b/.test(text)
  )
    days.sort()
  const iso = days.join('/')
  return { phrase, iso: validPeriod(iso) ? iso : '' }
}

function localIntent(
  text: string,
  date: ReturnType<typeof calendarDate>,
): Intent {
  const periodo = /\bhoy\b/.test(text)
    ? 'hoy'
    : /\bayer\b/.test(text)
      ? 'ayer'
      : week.test(text)
        ? 'semana'
        : (date?.iso ?? '')
  const terms = text
    .replace(date?.phrase ?? '', '')
    .replace(week, ' ')
    .replace(/\bmas alt[oa]\b/, 'maximo')
    .replace(/\bmas baj[oa]\b/, 'minimo')
    .replace(
      /\b(?:evoluciono|evolucionado|ha variado|ha cambiado)\b/,
      'evolucion',
    )
  const buscar = words(terms).join(' ')
  let modo: Mode
  if (
    /\b(beber(?:la|lo)?|tomar (?:el |esta |esa )?agua|(?:puedo|podemos|se puede|debo|conviene) (?:tomar(?:la|lo)?|comer\w*|usar el agua|lavar\w*|nadar|regar|banar\w*|duchar\w*)|segur[oa]|apta|apto|consumir(?:la|lo)?|enferm\w*|intoxic\w*|sintomas?|me hara mal|hace dano|peligros[oa] para|que tan peligros[oa] es|afecta a (?:mi familia|mis hijos|mi salud|mi guagua)|riesgo para la salud)\b/.test(
      text,
    )
  )
    modo = 'seguridad'
  else if (documentary.test(text) || needsReport(text)) modo = 'tema'
  else if (
    /\b(novedad(?:es)?|noticias?|resumen|actualizaci(?:on|ones)|nuevo|ponme al dia)\b/.test(
      text,
    ) ||
    (!buscar &&
      periodo &&
      !/\b(maximo|minimo|promedio|evolucion|anterior|veces)\b/.test(terms))
  )
    modo = 'resumen'
  else if (
    /\b(?:veces|cuantas (?:mediciones|muestras|tomas|lecturas))\b/.test(text) &&
    /\b(?:super\w*|exced\w*|sobre el limite|por encima)\b/.test(text)
  )
    modo = 'excesos'
  else if (change.test(text)) modo = 'evolucion'
  else if (previousReading.test(text)) modo = 'anterior'
  else if (
    /\b(archivos?|documentos?|planillas?|papeles|aportes?|historia|bibliografia|paso|ocurrio|sucedio|dicen|medidas|cronologia)\b/.test(
      text,
    )
  )
    modo = 'tema'
  else
    modo =
      (/\b(maximo|minimo|promedio|evolucion|anterior)\b/.exec(
        terms,
      )?.[1] as Mode) || 'medicion'
  return { modo, buscar, periodo }
}

export function readIntent(value: unknown): Intent | null {
  const v = value as Intent
  if (
    !v ||
    !modes.includes(v.modo) ||
    typeof v.buscar !== 'string' ||
    v.buscar.length > 120 ||
    typeof v.periodo !== 'string' ||
    !validPeriod(v.periodo)
  )
    return null
  return {
    modo: v.modo,
    buscar: normalize(v.buscar),
    periodo: v.periodo,
    ...(typeof v.scope === 'string' &&
      Object.hasOwn(scopes, v.scope) && { scope: v.scope }),
    anchor:
      typeof v.anchor === 'string' &&
      v.anchor.startsWith('/') &&
      v.anchor.length < 500
        ? v.anchor
        : undefined,
    serie:
      typeof v.serie === 'string' && v.serie.length <= 200
        ? v.serie
        : undefined,
  }
}

function preferredSample(rows: Entry[]) {
  return (
    rows.find(
      (e) =>
        e.day === rows[0].day &&
        e.title.includes(' total · ') &&
        e.title.split(' · ')[1] === rows[0].title.split(' · ')[1] &&
        e.title.split(' ')[0] === rows[0].title.split(' ')[0],
    ) ?? rows[0]
  )
}

function summarize(rows: Entry[], mode: Mode, base: Plan): Plan {
  const focus = preferredSample(rows)
  if (!focus?.measure) return base
  const series = rows.filter((e) => e.measure?.series === focus.measure?.series)
  if (mode === 'medicion') return { ...base, options: [focus] }
  if (mode === 'anterior') return prior(series, base)
  if (
    new Set(rows.map((e) => e.title.replace(/ (total|disuelto) · /, ' · ')))
      .size > 1 &&
    mode !== 'excesos'
  )
    return {
      ...base,
      note: 'Encontré varias series. Indica el lugar, el parámetro y, si corresponde, la fracción total o disuelta.',
    }
  const period =
    'del ' + displayDate(series.at(-1)!.day!) + ' al ' + displayDate(focus.day!)
  if (mode === 'excesos') {
    const comparable = rows.filter(
      (e) =>
        e.detail?.includes('límite de ') &&
        ['above', 'within'].includes(e.measure!.tone),
    )
    const sma = comparable.filter((e) => e.measure!.series.startsWith('sma|'))
    const group = sma.length ? sma : comparable
    if (
      !group.length ||
      new Set(group.map((e) => e.measure?.series)).size !== 1
    )
      return base
    const over = group.filter((e) => e.measure!.tone === 'above').length
    const use = group[0].detail!.split('límite de ')[1].split(' (')[0]
    const source = sma.length ? 'En la serie de la SMA, ' : 'En esta serie, '
    return {
      ...base,
      options: [group[0]],
      note:
        source +
        over +
        ' de ' +
        group.length +
        ' mediciones comparables superaron el límite de ' +
        use +
        ' entre el ' +
        displayDate(group.at(-1)!.day!) +
        ' y el ' +
        displayDate(group[0].day!) +
        '.',
    }
  }
  if (series.length < 2 || series.some((e) => e.measure!.value === null))
    return {
      ...base,
      options: [focus],
      note: 'No hay suficientes valores exactos para ese cálculo. Esta es la última toma que encontré.',
    }
  const values = series.map((e) => e.measure!.value!)
  const format = (v: number) =>
    v.toLocaleString('es-CL', { maximumSignificantDigits: 5 }) +
    ' ' +
    focus.measure!.unit
  const scope = 'Para esta serie, ' + period + ', '
  if (mode === 'promedio')
    return {
      ...base,
      options: [focus],
      note:
        scope +
        'el promedio de ' +
        values.length +
        ' tomas fue de ' +
        format(values.reduce((a, b) => a + b, 0) / values.length) +
        '.',
    }
  const max = mode === 'maximo'
  const extreme = (max ? Math.max : Math.min)(...values)
  return {
    ...base,
    options: [series[values.indexOf(extreme)]],
    note:
      scope +
      'el ' +
      (max ? 'máximo' : 'mínimo') +
      ' entre ' +
      values.length +
      ' mediciones fue de ' +
      format(extreme) +
      '.',
  }
}

// La toma anterior corresponde a la misma serie, aunque se hayan publicado
// otras muestras del mismo lugar, parámetro y día en un estudio distinto.
const noPrevious = 'No hay una toma anterior publicada en esta serie.'
function prior(series: Entry[], base: Plan): Plan {
  return series.length > 1
    ? { ...base, options: [series[1]] }
    : { ...base, note: noPrevious }
}

// Recuperación por términos ponderados para el reordenador semántico. Los
// filtros de fecha y las series numéricas nunca se relajan en esta etapa.
function related(index: Index, terms: string[]) {
  const documents = index.filter(({ entry }) => entry.excerpt)
  const frequency = terms.map(
    (t) => documents.filter((r) => r.text.includes(' ' + t)).length,
  )
  return documents
    .map(({ entry, title, text }) => {
      let score = 0
      terms.forEach((term, i) => {
        if (
          text.includes(' ' + term) ||
          normalize(entry.excerpt!).includes(term)
        )
          score +=
            (title.includes(term) ? 2 : 1) *
            Math.log(1 + documents.length / (1 + frequency[i]))
      })
      return { entry, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.entry)
}

// Una consulta general sobre una colección tiene respuesta en su índice.
// Si se especifica otro tema, un nombre o una fecha, buscar el pasaje concreto.
function collection(index: Index, text: string) {
  if (
    !/\b(archivos?|documentos?|papeles|filtrados?|filtracion(?:es)?|zip)\b/.test(
      text,
    ) ||
    /\b(quien|cuando|donde|cuant[oa]s?|hoy|ayer|semana)\b/.test(text)
  )
    return
  const terms = words(text).filter(
    (w) =>
      !/^(?:onda|tal|con|sabes|puedes|hablame|cuenta|contar|contarme|resumeme|resume|revelan|revelaron|hallazgos|principales|encontraron|contienen|publicados|investigacion|investigo|muestran|salio|esos|filtrados?|filtracion(?:es)?|internos?|archivos?|documentos?|zip|papeles)$/.test(
        w,
      ),
  )
  if (!terms.length && !/\b(filtrados?|zip)\b/.test(text)) return
  const collections = index.filter(
    ({ entry, visible }) =>
      entry.sections?.length &&
      terms.every((w) => visible.includes(' ' + w + ' ')),
  )
  return collections.length === 1 ? collections[0].entry : undefined
}

// Dar prioridad a la investigación principal cuando el lugar es lo único
// que se pide. Una mención en otra ficha no sustituye el estudio del caso.
function sectionForPlace(index: Index, text: string) {
  if (!/\b(?:archivos?|documentos?|filtrados?|zip|papeles)\b/.test(text)) return
  const topic = formOfQuestion(text)
  if (!topic || /\d/.test(topic)) return
  const { byHref } = publishedPassages(index)
  for (const { entry } of index) {
    if (!entry.sections) continue
    const targets = entry.sections
      .flatMap((href) => byHref.get(href) ?? [])
      .filter((e) => formOfQuestion(e.meta.split(' · ')[0]) === topic)
    if (targets.length === 1 && targets[0].excerpt) return targets[0]
  }
}

// Respuestas que apuntan a una vista concreta. La evidencia sigue siendo
// el texto de esa vista y su enlace en el índice de la edición.
// Dudas generales sobre la red y el riego se contestan con el último parte
// de cada uso. Una mención de una comuna o una fecha exige otra búsqueda.
function serviceReport(text: string) {
  const topic = text
    .replace(
      /^(?:y |que pasa con |que onda con |que se sabe de |que se sabe del |como esta |como va |como anda |que tal |que hay (?:de|del) )/,
      '',
    )
    .replace(/^(?:el |la |los )/, '')
  if (
    /^(?:agua (?:de (?:la )?llave|potable)|de la llave|llave|red (?:de agua )?potable)$/.test(
      topic,
    )
  )
    return '/mediciones?estudio=red'
  if (/^(?:riego|agua (?:para|de) riego|canales de riego)$/.test(topic))
    return '/mediciones?estudio=anam'
}

function guide(index: Index, question: string, base: Plan): Plan | undefined {
  const text = normalize(question)
  const destination = (path: string) =>
    index.find((row) => row.entry.href === path)?.entry
  if (welcome(text) || wantsHelpReporting(text))
    return { ...base, mode: 'tema', query: '', digest: true }
  const town = townForQuestion(index, text)
  if (town)
    return {
      ...base,
      mode: 'tema',
      digest: true,
      query: normalize(town.title),
      options: [town],
      note: !town.excerpt
        ? 'No hay un prestador identificado para esta comuna en el registro. El mapa permite revisar la cobertura disponible y los sectores cercanos.'
        : 'La comuna sirve para ubicar quién distribuye el agua. Para saber qué llega a tu casa, confirma el sector en el mapa y revisa los controles de esa red. Una medición del río corresponde a otra etapa.',
    }
  const service = serviceReport(text)
  const report = service && destination(service)
  if (report && report.excerpt && report.day && report.document)
    return {
      ...base,
      mode: 'tema',
      query: normalize(report.title),
      options: [report],
      digest: true,
      note:
        service === '/mediciones?estudio=red'
          ? 'Tomé el último reporte sobre agua potable del Mapocho. El estado de las plantas no indica por sí solo la calidad del agua en tu casa.'
          : 'Tomé el último reporte de las bocatomas de riego del Mapocho. Que estén abiertas no indica la calidad del agua de cada canal.',
    }
  const topic = sectionForPlace(index, text)
  if (topic) return { ...base, mode: 'tema', options: [topic], digest: true }
  const overview = collection(index, text)
  if (overview?.sections && overview.excerpt) {
    const options = overview.sections.flatMap((href) => destination(href) ?? [])
    if (options.length && options.every((e) => e.excerpt))
      return {
        ...base,
        mode: 'tema',
        query: overview.title,
        note: overview.excerpt,
        digest: true,
        options,
      }
  }
  if (
    /\b(diferencia|distingue|igual|misma|mismo|comparar)\b/.test(text) &&
    /\b(captacion|bocatoma|cruda|rio)\b/.test(text) &&
    /\b(red|llave|potable)\b/.test(text)
  ) {
    const raw = destination('/mediciones?estudio=peak')
    const tap = destination('/mediciones?estudio=red')
    if (raw && tap)
      return {
        ...base,
        mode: 'tema',
        digest: true,
        options: [raw, tap],
        note: 'En la bocatoma se mide agua cruda, antes del tratamiento. En la red se controla el agua potable distribuida. Los límites corresponden a usos distintos.',
      }
  }
  const path =
    /\b(aportar|enviar|adjuntar|compartir|corregir|mandar|contactar)\b/.test(
      text,
    ) &&
    /\b(articulo|fuente|estudio|documento|informacion|datos?|error|correccion|informe|noticia)\b/.test(
      text,
    )
      ? '/contacto'
      : /\b(certificados?)\b/.test(text) &&
          /\b(como|donde|ver|buscar|descargar|encontrar)\b/.test(text)
        ? '/fuentes?seccion=mediciones-y-certificados'
        : /\b(mi comuna|mi casa|mi direccion|mi sector)\b/.test(text) &&
            /agua|llave|proveedor|sanitaria/.test(text)
          ? '/zona'
          : null
  if (path) {
    const e = destination(path)
    if (e)
      return {
        ...base,
        mode: 'tema',
        query: '',
        options: [
          {
            ...e,
            excerpt:
              e.passages?.find((p) => /cada punto/i.test(p)) ??
              e.excerpt ??
              e.meta,
          },
        ],
      }
  }
  const acronym =
    /^(?:que (?:significa|es)|quien es) (?:la |el )?([a-z]{2,7})$/.exec(
      text,
    )?.[1]
  if (acronym) {
    const label = '(' + acronym.toUpperCase() + ')'
    const e = index.find(
      (row) => row.entry.document && row.entry.excerpt?.includes(label),
    )?.entry
    if (e) {
      const full = e.excerpt
        ?.split(label)[0]
        .match(/(?:[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+ (?:de |del |la |y )?){2,6}$/u)?.[0]
      return {
        ...base,
        mode: 'tema',
        query: acronym,
        options: [e],
        note: full
          ? acronym.toUpperCase() + ' significa ' + full.trim() + '.'
          : '',
      }
    }
  }
}

const isRecord = (entry: Entry) =>
  entry.group === 'aportes' &&
  /^\/aportes-ciudadanos\/los-bronces\?antecedente=[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
    entry.href,
  )

function reference(text: string) {
  return normalize(text)
    .replace(/\b(?:n|nro|numero) (?=\d)/g, '')
    .replace(/\bano (?=\d{4}\b)/g, '')
    .replace(/\b(?:p|pag|pags|paginas)\b/g, 'pagina')
    .replace(/\b(?:diapositivas?|laminas)\b/g, 'lamina')
    .replace(/\b(fila|celda|hoja|columna)s\b/g, '$1')
    .replace(/\b(fila|pagina|lamina) (\d+) (?:a |al )?(\d+)\b/g, '$1 $2 a $3')
}

function recordSource(entry: Entry) {
  // contributions.ts: lugar, fecha, investigación, advertencia y referencias.
  const [place, ...meta] = entry.meta.split(' · ')
  // Una ficha puede citar varios documentos. El código y la ubicación deben
  // coincidir dentro de la misma referencia, nunca en dos campos distintos.
  const sources = meta.flatMap((part) => {
    const [label, ...locations] = part.split(/,\s+/).map(reference)
    const source = /^(pdf|presentacion|planilla(?: adjunta)?) (\d+)$/.exec(
      label,
    )
    return source && locations.length
      ? [{ kind: source[1], code: source[2], locations }]
      : []
  })
  return {
    entry,
    place: ' ' + normalize(place) + ' ',
    collection: meta.includes('Los Bronces') ? ' los bronces ' : '',
    title: ' ' + reference(entry.title) + ' ',
    body: ' ' + reference(entry.excerpt!) + ' ',
    forms: new Set(
      [entry.title, ...(entry.questions ?? [])].map(formOfQuestion),
    ),
    sources,
  }
}

const byEdition = new WeakMap<
  Index,
  {
    documents: Map<string, Entry | null>
    byHref: Map<string, Entry>
    records: ReturnType<typeof recordSource>[]
  }
>()
function publishedPassages(index: Index) {
  const cached = byEdition.get(index)
  if (cached) return cached
  const documents = new Map<string, Entry | null>()
  const byHref = new Map<string, Entry>()
  const records = []
  for (const { entry } of index) {
    if (
      entry.measure ||
      entry.group === 'mediciones' ||
      !/^\/(?![/\\])/.test(entry.href) ||
      entry.href.startsWith('/fuentes?seccion=creditos-de-fotografias')
    )
      continue
    const { passages, ...source } = entry
    if (entry.excerpt && isRecord(entry)) records.push(recordSource(entry))
    for (const text of new Set([entry.excerpt, ...(passages ?? [])])) {
      if (!text?.trim()) continue
      const id = passageId(entry, text)
      byHref.set(entry.href, entry)
      // No asignar una referencia ambigua a un texto distinto.
      documents.set(id, documents.has(id) ? null : { ...source, excerpt: text })
    }
  }
  const result = { documents, byHref, records }
  byEdition.set(index, result)
  return result
}

// Las palabras de una medición, una fecha o una negación no son muletillas
// aquí. Conservarlas evita convertirlas en una pregunta sobre el documento.
const recordConnectors = new Set(
  (
    'que cual cuales como donde se en de del la las el los un una y hay al es son ' +
    'sobre acerca respecto para por favor me puedes podria quiero saber sabe sabes algo detalles ' +
    'dice dicen muestra muestran aparece aparecen figura contiene contienen ' +
    'indica menciona mencionan habla cuenta dame dime cuentame explicame muestrame ' +
    'resume resumeme segun informacion antecedentes antecedente ficha fuentes fuente ' +
    'archivos archivo documentos documento doc codigo filtrado filtrados informes informe papeles ' +
    'cuentan contar contaron hablan queda quedan contiene encuentras tenian tienen existen existe ves dices'
  ).split(' '),
)

// Las variantes editoriales son preguntas, no evidencia. Conservar fechas,
// montos, negaciones, nombres y lugares. No aceptar solo una parte del tema.
function formOfQuestion(value: string) {
  const terms = reference(value)
    .replace(
      /\b(?:de )?(?:los bronces|anglo american|planilla(?: adjunta)?|presentacion|pdf)\b/g,
      ' ',
    )
    .replace(
      /\b(?:hablame|explica|explicame|cuentame|cuentan|respecto|segun|por favor|sobre|cada|filtrad[oa]s?)\b/g,
      ' ',
    )
    .replace(/\b(?:fila|filas|registros?|cabeceras?)\b/g, 'registro')
    .replace(
      /\bdepositos? (?:de )?(?:rocas? )?esteril(?:es)?\b/g,
      'deposito esteriles',
    )
    .replace(
      /\b(?:nombran|mencionad[ao]s?|mencionan?|figuran|aparecen?)\b/g,
      'mencion',
    )
    .replace(/\b(?:sectores|lugares|zonas)\b/g, 'lugares')
    .replace(/\b(?:anual|anuales|anos)\b/g, 'ano')
    .replace(/\baguas\b/g, 'agua')
    .replace(/\binfiltraciones\b/g, 'infiltracion')
    .replace(/\bdrenes\b/g, 'dren')
    .replace(/\b(relave|derrame|riesgo)s\b/g, '$1')
    .replace(/\bcuantas\b/g, 'cuantos')
    .split(' ')
    .filter((t) => t && !recordConnectors.has(t))
  return [...new Set(terms)].sort().join(' ')
}

const recordField =
  /^(?:en |de )?(?:que |cual es |cuales son |donde esta )?(?:la |las |el )?(?:fuentes?|documento|codigo|pagina|fila|lamina|fecha|lugar|ficha|alcance|salvedad)(?: es)?$/
const recordFollowup =
  /^(?:donde (?:sale|aparece|figura)(?: eso)?|que (?:mas )?dice(?: es[ae] (?:ficha|documento))?|de cuando es|que se puede concluir)$/
const explicitReference =
  /\b(?:documento|doc|archivo|codigo|pdf|planilla(?: adjunta)?|presentacion) (\d+)\b/
const recordLocation = /\b(?:pagina|lamina|fila|columna|celda|hoja|adjunto)\b/

function recordTopic(
  rest: string,
  title: string,
  body: string,
  explicit: boolean,
  count: boolean,
) {
  const terms = rest.split(' ').filter((w) => w && !recordConnectors.has(w))
  const inTitle = (w: string) => title.includes(' ' + w + ' ')
  // Una ficha de recuento responde con ambas cifras y sus condiciones.
  // Nunca deducir un total de un rango de filas ni sumar columnas.
  if (count) {
    const year = /\b(?:19|20)\d{2}\b/.exec(title)?.[0]
    return (
      (!year || terms.includes(year)) &&
      terms.length >= 3 &&
      terms.every(inTitle) &&
      /\b(?!(?:19|20)\d{2}\b)\d+\b/.test(body)
    )
  }
  return (
    (explicit || terms.length > 0) &&
    terms.every(
      (w) => !/\d/.test(w) && (inTitle(w) || body.includes(' ' + w + ' ')),
    )
  )
}

function recordMatches(
  index: Index,
  text: string,
  previous?: string,
  cited?: Entry,
) {
  const { records } = publishedPassages(index)
  if (
    !records.length ||
    /\b(?:no|nunca|confirm\w*|cuanto|cuanta|precio|costos?|costaron|cuesta|medicion(?:es)?|midio|valor|limite|hoy|ayer|semana)\b/.test(
      text,
    )
  )
    return []
  const query = reference(text)
  const document = explicitReference.exec(query)
  const code =
    document?.[1] ??
    /\b\d{5,}\b/.exec(
      query.replace(/\b(?:pagina|lamina|fila|hoja|adjunto) \d+/g, ''),
    )?.[0]
  const kind = /\b(?:pdf|planilla(?: adjunta)?|presentacion)\b/.exec(query)?.[0]
  const subject =
    ' ' + normalize(query.replace(code ?? '', '').replace(kind ?? '', '')) + ' '
  const context = previous
    ? records.find((r) => r.entry.href === previous)
    : undefined
  const scoped =
    /\b(?:archivos?|documentos?|papeles|filtrados?|zip|los bronces)\b/.test(
      text,
    )
  const count = /\bcuant[oa]s\b/.test(query)
  const form = formOfQuestion(subject)
  const matched = !!form && records.some((r) => r.forms.has(form))
  const yearOnly = /^y (?:en )?((?:19|20)\d{2})$/.exec(query)
  if (yearOnly && context) {
    const year = yearOnly[1]
    const found = records.filter(
      (r) =>
        r.sources.some((s) => context.sources.some((t) => t.code === s.code)) &&
        r.body.includes(' ' + year + ' ') &&
        r.forms.has(
          formOfQuestion(
            (context.title.includes(' agua ')
              ? 'Cuántos registros mencionan agua en '
              : 'Cuántos registros hay en ') + year,
          ),
        ),
    )
    if (
      found.length === 1 &&
      (!cited || found[0].entry.href === cited.href) &&
      /\b(registros|medio afectado)\b/.test(context.title)
    )
      return found
    return []
  }
  if (!matched && /\b(hubo|ocurrio)\b/.test(query)) return []
  const prompt = query.replace(/^y /, '')
  const follow = recordField.test(prompt) || recordFollowup.test(prompt)
  const location = recordLocation.exec(query)?.[0]
  return records.filter(
    ({ entry, place, collection, title, body, sources, forms }) => {
      if (
        cited &&
        (entry.href !== cited.href || entry.excerpt !== cited.excerpt)
      )
        return false
      if (!sources.length) return false
      if (follow)
        return (
          entry === context?.entry &&
          (!location ||
            sources.some((s) =>
              s.locations.some((at) => at.startsWith(location + ' ')),
            ))
        )
      const named = subject.includes(place)
      const continuation = entry === context?.entry && query.startsWith('y ')
      if (matched && !forms.has(form)) return false
      const area =
        named &&
        (scoped ||
          (previous?.includes('/los-bronces') && query.startsWith('y ')))
      if (
        !matched &&
        !code &&
        !scoped &&
        !named &&
        !location &&
        !count &&
        !cited &&
        !continuation
      )
        return false
      if (
        context &&
        !matched &&
        !code &&
        !named &&
        !count &&
        (location || query.startsWith('y ')) &&
        entry !== context.entry
      )
        return false
      return sources.some((source) => {
        if (code && code !== source.code) return false
        if (
          kind &&
          kind !== source.kind &&
          !(kind === 'planilla' && source.kind === 'planilla adjunta')
        )
          return false
        if (matched) return true
        let rest = subject.replace(place, ' ').replace(collection, ' ')
        const before = rest
        for (const at of source.locations)
          rest = rest.replace(' ' + at + ' ', ' ')
        if (!count && location && recordLocation.test(rest)) {
          if (
            !code ||
            !source.locations.some((at) => at.startsWith(location + ' '))
          )
            return false
          rest = rest.replace(' ' + location + ' ', ' ')
        }
        return recordTopic(
          rest,
          title,
          body,
          !!code || !!area || rest !== before,
          count,
        )
      })
    },
  )
}

function recordIntent(
  index: Index,
  text: string,
  previous?: string,
): Intent | undefined {
  const candidates = recordMatches(index, text, previous)
  if (candidates.length !== 1) {
    // Si hay varias fichas de la referencia, citar las primeras sin
    // confundirlas con un hecho único. Una ubicación errónea no se corrige
    // ofreciendo la página más próxima.
    const code = explicitReference.exec(reference(text))?.[1]
    if (!candidates.length) {
      if (
        code &&
        publishedPassages(index).records.some((r) =>
          r.sources.some((source) => source.code === code),
        )
      )
        return {
          modo: 'tema',
          buscar: text.slice(0, 120),
          periodo: '',
          citations: [],
        }
      return
    }
    if (
      !(code || /\b(archivos|documentos|zip|papeles)\b/.test(text)) ||
      new Set(candidates.map((r) => r.entry.title)).size !== candidates.length
    )
      return
    return {
      modo: 'tema',
      buscar: text.slice(0, 120),
      periodo: '',
      citations: candidates
        .slice(0, 3)
        .map(({ entry }) => passageId(entry, entry.excerpt!)),
    }
  }
  // Ante el mismo lugar y tema, mantener la selección de fuentes originales.
  // La referencia explícita y los seguimientos sí identifican la ficha.
  if (!previous && !/\d/.test(text)) {
    const terms = text.split(' ').filter((w) => !recordConnectors.has(w))
    if (
      terms.length &&
      index.some(
        ({ entry, title }) =>
          entry.excerpt &&
          (entry.document || entry.group === 'noticias') &&
          terms.every((w) => (' ' + title + ' ').includes(' ' + w + ' ')),
      )
    )
      return
  }
  const { entry } = candidates[0]
  return {
    modo: 'tema',
    buscar: normalize(entry.title).slice(0, 120),
    periodo: '',
    citations: [passageId(entry, entry.excerpt!)],
  }
}

// Exigir coincidencia literal de la ficha y su pasaje en esta edición. Tanto
// el texto como las fechas y los enlaces se leen siempre del índice local.
export function readEvidence(index: Index, evidence: unknown): string[] {
  if (!Array.isArray(evidence) || evidence.length > 3) return []
  const { byHref } = publishedPassages(index)
  const ids: string[] = []
  for (const item of evidence) {
    const entry = byHref.get(item?.href)
    if (
      entry &&
      typeof item.text === 'string' &&
      (item.text === entry.excerpt ||
        (!isRecord(entry) && entry.passages?.includes(item.text)))
    )
      ids.push(passageId(entry, item.text))
  }
  return ids
}

export function questionPlan(
  index: Index,
  question: string,
  proposed?: Intent,
  today = chileDay(),
): Plan {
  const text = normalize(question)
  const date = calendarDate(text, proposed?.periodo || today)
  const local = localIntent(text, date)
  const intent =
    proposed ??
    contextIntent(index, question, '', undefined, undefined, date?.iso) ??
    recordIntent(index, text) ??
    orient(index, text, null, '', local.periodo) ??
    analysisIntent(index, text, null, null, '', local.periodo) ??
    local
  const mode = local.modo === 'seguridad' ? 'seguridad' : intent.modo
  const query = words(intent.buscar).join(' ')
  const base: Plan = { query, mode, options: [], note: '' }
  if (intent.scope) base.scope = intent.scope
  if (mode === 'seguridad') return { ...base, query: '' }
  if (date?.iso === '')
    return {
      ...base,
      note: 'Esa fecha no existe o el intervalo está invertido. Revisa el día, el mes y el año.',
    }
  if (mode === 'contexto') return contextPlan(index, question, intent, today)
  const help = guide(index, question, base)
  if (help) return help
  if (mode === 'fuera') return { ...base, query: '' }
  if (mode === 'fuente') {
    const entry = index.find((r) => r.entry.href === intent.anchor)?.entry
    if (
      !entry ||
      (entry.day && entry.day > today) ||
      (!entry.excerpt && !entry.detail)
    )
      return base
    if (isRecord(entry)) {
      if (
        text === 'que no se puede concluir' &&
        entry.limitationAt &&
        entry.excerpt
      )
        return {
          ...base,
          digest: true,
          note: 'La revisión de esta ficha tiene un alcance limitado.',
          options: [
            { ...entry, excerpt: entry.excerpt.slice(entry.limitationAt) },
          ],
        }
      const dateAsked = text === 'se conoce la fecha del documento'
      if (dateAsked && !entry.meta.includes('Documento sin fecha confirmada'))
        return base
      if (
        !dateAsked &&
        text !== 'que documentos respaldan esta respuesta' &&
        text !== 'de donde sale este dato'
      )
        return base
      return {
        ...base,
        digest: true,
        options: [entry],
        note: dateAsked
          ? 'No se pudo confirmar la fecha del documento. Las fechas mencionadas en su contenido pueden corresponder a otros hechos.'
          : 'La referencia indica el documento y la ubicación revisada. El aporte ciudadano no cuenta con certificación independiente de origen.',
      }
    }
    return {
      ...base,
      digest: true,
      options: [entry],
      note: entry.measure
        ? 'La ficha identifica el lugar y la fecha de muestreo. Abre la fuente original para revisar el resultado.'
        : 'Esta es la ficha que respalda la respuesta anterior.',
    }
  }
  if (mode === 'orientar')
    return {
      ...base,
      digest: true,
      note: 'No identifiqué una serie para esa consulta. Puedes ver las últimas novedades o ubicar el servicio de agua de tu comuna.',
    }
  const when =
    mode === 'evolucion' &&
    /\bayer\b/.test(text) &&
    /\b(?:hoy|con ayer|vs ayer|versus ayer|respecto (?:a|de) ayer|desde ayer|que ayer)\b/.test(
      text,
    )
      ? offset(today, -1) + '/' + today
      : local.periodo || intent.periodo
  base.period = when
  const [from, until] = when.split('/')
  const start =
    when === 'hoy'
      ? today
      : when === 'ayer'
        ? offset(today, -1)
        : when === 'semana'
          ? offset(today, -6)
          : from
  const openPeriod =
    mode === 'evolucion' && !!date?.iso && !until && /\bdesde\b/.test(text)
  const end = when === 'semana' || openPeriod ? today : (until ?? start)
  if (mode === 'evolucion' || mode === 'analisis')
    return analysisPlan(
      index,
      text,
      { ...intent, periodo: when },
      base,
      start,
      end,
      today,
    )
  const inRange = (entry: Entry) =>
    !start || !!(entry.day && entry.day >= start && entry.day <= end)
  if (mode === 'tema' && intent.citations !== undefined) {
    const { documents } = publishedPassages(index)
    const citations: string[] = []
    const options: Entry[] = []
    if (intent.citations.length <= 3)
      for (const id of intent.citations) {
        const entry = documents.get(id)
        if (
          !entry ||
          (isRecord(entry) &&
            !recordMatches(index, text, entry.href, entry).length) ||
          (!inRange(entry) &&
            !(isRecord(entry) && !intent.periodo && date?.iso)) ||
          (entry.day && entry.day > today) ||
          options.some(
            (other) =>
              other.href === entry.href ||
              (entry.document && other.document === entry.document),
          )
        )
          continue
        options.push(entry)
        citations.push(id)
      }
    return { ...base, options, citations, digest: true }
  }
  const groups = query ? matches(index, query) : []
  const hits = new Set(groups.flatMap((g) => g.items))
  const pool = index
    .filter((row) => !query || hits.has(row.entry))
    .map((row) => row.entry)
  if (mode === 'resumen') {
    const dated = pool
      .filter(
        (e) =>
          e.day &&
          e.day <= today &&
          e.document &&
          (e.group === 'noticias' ||
            e.group === 'secciones' ||
            e.href.startsWith('/mediciones?estudio=siss&')),
      )
      .sort((a, b) => b.day!.localeCompare(a.day!))
    const exact = dated.filter(inRange)
    const show = exact.length
      ? exact
      : dated.filter((e) => !start || e.day! < start)
    if (!show.length) return base
    const day = show[0].day!
    if (interval(when) && exact.length) {
      // Para un intervalo, evitar que un solo día ocupe las cuatro fichas.
      const highlights = exact.filter((e, i) => e.day !== exact[i - 1]?.day)
      return {
        ...base,
        digest: true,
        note:
          'Novedades del ' +
          displayDate(start) +
          ' al ' +
          displayDate(end) +
          '.',
        options: (highlights.length > 1 ? highlights : exact).slice(0, 4),
      }
    }
    const note =
      (start && !exact.length
        ? 'No encontré novedades para ' +
          (start === end ? 'el ' + displayDate(start) : 'ese período') +
          '. '
        : '') +
      'Lo último registrado corresponde al ' +
      displayDate(day) +
      '.'
    return {
      ...base,
      digest: true,
      note,
      // Una nueva noticia no debe desplazar las lecturas de portada del mismo día.
      options: show
        .filter((e) => e.day === day)
        .sort(
          (a, b) =>
            Number(a.group === 'noticias') - Number(b.group === 'noticias'),
        )
        .slice(0, 4),
    }
  }
  if (!query) return base
  if (mode !== 'tema') {
    const { names, sites } = measurementCatalog(index)
    // «Canal Las Mercedes» y «Bocatoma Las Mercedes» comparten palabras
    // clave. Si se nombra una estación, comprobar el título de la ficha.
    const station = sites.find((site) =>
      (' ' + text + ' ').includes(' ' + site + ' '),
    )
    const readings = pool.filter(
      (e) =>
        e.measure &&
        e.day &&
        e.day <= today &&
        (!station || normalize(e.title.split(' · ')[1] ?? '') === station) &&
        (!intent.serie || e.measure.series === intent.serie),
    )
    const samples = readings.filter(inRange)
    if (samples.length) {
      if (intent.anchor && mode === 'anterior') {
        const startAt = samples.findIndex((e) => e.href === intent.anchor)
        if (startAt < 0) return base
        const pair = samples
          .slice(startAt)
          .filter((e) => e.measure?.series === samples[startAt].measure?.series)
          .slice(0, 2)
        return prior(pair, base)
      }
      return summarize(samples, mode, base)
    }
    if (start && mode === 'medicion') {
      const near = preferredSample(readings.filter((e) => e.day! < start))
      return near
        ? {
            ...base,
            options: [near],
            note:
              'No hay una medición para ' +
              (start === end ? 'el ' + displayDate(start) : 'ese período') +
              '. Esta es la última anterior.',
          }
        : base
    }
    if (
      start ||
      mode !== 'medicion' ||
      /\b(midio|cuanto|medicion)\b/.test(normalize(question)) ||
      query.split(' ').some((term) => names.has(term))
    )
      return base
  }
  const food =
    /\b(verduras?|hortalizas?|cultivos?|lechugas?|alimentos?)\b/.test(
      normalize(question),
    )
  const terms = [...new Set([...words(query), ...words(question)])]
  const documents = index
    .filter(
      (r) =>
        !isRecord(r.entry) &&
        inRange(r.entry) &&
        (r.entry.excerpt || r.entry.passages?.length),
    )
    .map((row) => {
      const entry = row.entry
      if (!entry.passages?.length) return row
      const score = (p: string) =>
        terms.filter((term) => normalize(p).includes(term)).length +
        (food && /hortaliza|lechuga|verdura/i.test(p) ? 3 : 0)
      const excerpts = entry.excerpt
        ? [entry.excerpt, ...entry.passages]
        : entry.passages
      const excerpt = excerpts.toSorted((a, b) => score(b) - score(a))[0]
      return { ...row, entry: { ...entry, excerpt } }
    })
  const excerpts = new Map(
    documents
      .filter(
        (r) =>
          !food || /lechuga|verdura|hortaliza/i.test(r.entry.excerpt ?? ''),
      )
      .map(({ entry }) => [entry.href, entry]),
  )
  const direct = groups
    .flatMap((g) => g.items)
    .flatMap((e) => excerpts.get(e.href) ?? [])
  // Conservar la prioridad de la ficha principal ante una consulta general.
  // Una coincidencia explícita en un subtítulo sigue resolviendo el detalle.
  if (direct.length > 1 && direct.every((e) => e.group === 'aportes')) {
    const main = new Set(documents.flatMap(({ entry }) => entry.sections ?? []))
    const score = (e: Entry) =>
      (main.has(e.href) ? 1 : 0) +
      2 * terms.filter((t) => normalize(e.title).includes(t)).length
    direct.sort((a, b) => score(b) - score(a))
  }
  // Para declaraciones preferir la fuente de la propia institución.
  const statement =
    /\b(dijo|declaro|comunico|informo|respondio|anuncio)\b/.test(
      normalize(question),
    )
  const author = statement
    ? direct.filter(
        (e) =>
          e.group === 'noticias' &&
          words(query).some((term) =>
            normalize(e.meta.split(' · ').slice(2).join(' ')).includes(term),
          ),
      )
    : []
  const sourced = direct.filter((e) => e.document)
  if (food)
    sourced.sort(
      (a, b) =>
        Number(/lechuga|hortaliza/i.test(b.title)) -
          Number(/lechuga|hortaliza/i.test(a.title)) ||
        (b.day ?? '').localeCompare(a.day ?? ''),
    )
  const options = author.length
    ? author
    : sourced.length
      ? sourced
      : direct.length
        ? direct
        : mode === 'tema'
          ? related(
              documents.filter((d) => excerpts.has(d.entry.href)),
              terms,
            )
          : []
  if (
    food &&
    sourced[0]?.group === 'noticias' &&
    !/\b(como|porque|por que|metodo)\b/.test(normalize(question))
  )
    return { ...base, options: [sourced[0]] }
  return {
    ...base,
    options: options.slice(0, 5),
    approximate: !direct.length || documentary.test(normalize(question)),
  }
}

type ResponseData = { plan?: Intent; selection?: number; evidence?: unknown }
const cache = new Map<string, ResponseData>()
async function askService(
  payload: object,
  signal: AbortSignal,
  timeout = 13500,
) {
  const body = JSON.stringify(payload)
  const key = chileDay() + body
  if (cache.has(key)) return cache.get(key)!
  const response = await fetch('/api/preguntar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Alerta-Pregunta': '1' },
    body,
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
  })
  if (!response.ok) return {}
  const data = await response.json()
  if (data.plan || Number.isInteger(data.selection)) {
    if (cache.size >= 30) cache.delete(cache.keys().next().value!)
    cache.set(key, data)
  }
  return data
}

// La pregunta explícita y la última ficha abierta tienen prioridad sobre
// inferencias del modelo. El texto libre nunca se utiliza como respuesta.
export function resolveIntent(
  index: Index,
  question: string,
  proposed: unknown,
  last?: Turn,
  cover = '',
): Intent {
  const model = readIntent(proposed)
  const text = normalize(question)
  const [river, place, metal, day] = cover.split(' · ')
  const previous = last?.href
    ? index.find((row) => row.entry.href === last.href)?.entry
    : undefined
  const sample =
    previous && previous.measure && last?.mode !== 'resumen' ? previous : null
  const date = calendarDate(text, sample?.day ?? model?.periodo)
  const local = localIntent(text, date)
  const intent = model ?? local
  const [parameter, site] = sample?.title.split(' · ') ?? [
    metal,
    place || river,
  ]
  const mentions = (s: string) =>
    (' ' + text + ' ').includes(' ' + normalize(s) + ' ')
  const dataQuestion =
    /\b(medio|midio|midieron|cuanto|medici(?:on|ones)|valor(?:es)?|concentracion|nivel(?:es)?|limite|muestra)\b/.test(
      text,
    )
  const operation = local.modo === 'anterior' || aggregates.includes(local.modo)
  const { measures, names, sites, rivers } = measurementCatalog(index)
  const namedRiver = rivers.find((r) => mentions(r.slice(4)))
  const comparePrevious = change.test(text)
  const implicit =
    comparePrevious ||
    previousReading.test(text) ||
    /^(?:cual es |cual fue )?(?:el )?limite(?: permitido)?$/.test(text) ||
    /^(y |ahi |eso |esa |ese |entonces )/.test(text) ||
    /\b(ahi|alli|esa|ese|esta medicion|grafico|antes|anterior)\b/.test(text)
  const dateOnly =
    local.periodo &&
    /^(?:y )?(?:(?:la )?(?:toma|medicion|lectura) )?(?:para |de |del )?(?:el )?(?:hoy|ayer|semana|fecha)$/.test(
      date ? text.replace(date.phrase, 'fecha') : text.replace(week, 'semana'),
    )
  let modo = operation ? local.modo : intent.modo
  let buscar = intent.buscar
  let periodo =
    local.periodo ||
    (/\b(\d+|semana|lunes|martes|miercoles|jueves|viernes|sabado|domingo|anteayer|anoche)\b/.test(
      text,
    )
      ? intent.periodo
      : '')
  if (local.modo === 'seguridad') return local
  const context = contextIntent(
    index,
    question,
    cover,
    last,
    undefined,
    date?.iso,
  )
  if (context) return context
  if (
    intent.modo === 'fuera' &&
    !(
      namedRiver &&
      /\b(pasando|pasa|paso|ocurre|ocurrio|situacion|estado)\b/.test(text)
    )
  )
    return intent
  if (intent.modo === 'seguridad')
    return { modo: 'seguridad', buscar: '', periodo: '' }
  if (needsReport(text))
    return { modo: 'tema', buscar: buscar || local.buscar, periodo }
  const oriented = orient(index, text, sample, cover, periodo, last, model)
  if (oriented) return oriented
  if (intent.modo === 'orientar') return intent
  const interpretation = analysisIntent(
    index,
    text,
    model,
    sample,
    last ? '' : cover,
    periodo,
    last,
  )
  if (interpretation) return interpretation
  if (
    /\b(empresa|minera)\b/.test(text) &&
    /\b(dijo|declaro|respondio|informo|anuncio)\b/.test(text) &&
    (previous?.meta.includes('Anglo American') ||
      last?.topic.includes('bronces') ||
      (!last && river === 'Río Mapocho'))
  )
    return { modo: 'tema', buscar: 'anglo american', periodo }
  if (
    /\b(anglo american|anglo)\b/.test(text) &&
    !dataQuestion &&
    local.modo === 'tema'
  )
    return { modo: 'tema', buscar: 'anglo american', periodo }
  if (dateOnly && last)
    return sample
      ? {
          modo:
            interval(local.periodo) && aggregates.includes(last.mode)
              ? last.mode
              : 'medicion',
          buscar: normalize(sample.title),
          periodo,
          serie: sample.measure?.series,
        }
      : { modo: last.mode, buscar: last.topic, periodo }
  // Una explicación o una declaración requiere pasajes documentales, aunque
  // la pregunta mencione el valor, la estación o el límite de una medición.
  if (
    documentary.test(text) ||
    /\b(?:quien|quienes|autoridades|culpable|responsable|cuanto (?:costo|pago|gasto)|que significa)\b/.test(
      text,
    )
  )
    return { modo: 'tema', buscar: buscar || local.buscar, periodo }
  if (local.modo === 'resumen' && !local.buscar) return local
  if (
    local.modo === 'tema' &&
    local.buscar &&
    (!buscar || modo === 'resumen')
  ) {
    modo = 'tema'
    buscar = local.buscar
  }
  if (
    namedRiver &&
    !dataQuestion &&
    !operation &&
    /\b(pasando|pasa|paso|ocurre|ocurrio|situacion|estado)\b/.test(text)
  ) {
    modo = 'tema'
    buscar = namedRiver
  }
  if (
    (modo === 'resumen' || modo === 'tema') &&
    namedRiver &&
    !normalize(buscar).includes(namedRiver.slice(4))
  )
    buscar = namedRiver
  if (
    /\b(verduras?|hortalizas?|cultivos?|lechugas?|alimentos?)\b/.test(text) &&
    modo !== 'seguridad'
  ) {
    modo = 'tema'
    buscar =
      mentions('lechugas') || mentions('lechuga') ? 'lechuga' : 'alimentos'
  }
  if (last && namedRiver && text.endsWith(namedRiver.slice(4))) {
    const prefix = text.slice(0, -namedRiver.slice(4).length)
    if (
      /^(?:y )?(?:las )?(?:en |para |sobre |de |del )(?:el |la )?(?:rio )?$/.test(
        prefix,
      )
    ) {
      if (last.mode === 'resumen')
        return {
          modo: 'resumen',
          buscar: namedRiver,
          periodo: last.period ?? '',
        }
      if (sample && parameter)
        return {
          modo: 'medicion',
          buscar: normalize(parameter) + ' ' + namedRiver,
          periodo,
        }
    }
  }
  const requested = words(text).filter((w) => names.has(w) && w.length > 1)
  const nextSite = sites.find(mentions)
  const numeric =
    operation ||
    dataQuestion ||
    /\b(subio|bajo|aumento|disminuyo|grafico)\b/.test(text) ||
    (implicit && (requested.length || nextSite)) ||
    modo === 'medicion'
  const extraLocation =
    /\ben (?!cuantas (?:mediciones|tomas|lecturas|muestras)|el grafico|la portada|ese |esa |la ultima|el mismo|la misma)/.test(
      text,
    ) &&
    !nextSite &&
    !namedRiver
  const continuation =
    operation ||
    requested.length ||
    nextSite ||
    !local.buscar ||
    /\b(ahi|alli|misma|grafico|ultima|anterior|total|disuelto|subio|bajo|antes|limite|evolucion|aumento|disminuyo|esa medicion|ese valor)\b/.test(
      text,
    )
  if (
    numeric &&
    !extraLocation &&
    continuation &&
    (sample || !last) &&
    site &&
    parameter &&
    !namedRiver &&
    (implicit || operation || !local.buscar)
  ) {
    const what = requested[0] || normalize(parameter).split(' ')[0]
    const fraction =
      /\b(total|disuelto)\b/.exec(text)?.[1] ||
      (!nextSite && /\b(total|disuelto)\b/.exec(normalize(parameter))?.[1]) ||
      ''
    const where = nextSite || site
    const samePlace = !nextSite || normalize(site) === normalize(where)
    const sameParameter =
      !requested.length || normalize(parameter).startsWith(what)
    const candidate = [what, fraction, where].filter(Boolean).join(' ')
    buscar =
      /\b(total|disuelto)\b/.test(text) || matches(measures, candidate).length
        ? candidate
        : [what, where].join(' ')
    if (!operation && modo !== 'anterior' && !aggregates.includes(modo))
      modo = 'medicion'
    if (
      !periodo &&
      ((implicit && !operation) ||
        (last?.period &&
          interval(last.period) &&
          operation &&
          modo !== 'anterior')) &&
      !comparePrevious &&
      last?.period &&
      (sameParameter || samePlace)
    )
      periodo = last.period
    if (
      !last &&
      !periodo &&
      /\b(grafico|esta medicion|ese valor)\b/.test(text) &&
      !operation &&
      day
    )
      periodo = day
    if (sample && samePlace && sameParameter && !fraction) buscar = sample.title
    if (
      sample &&
      last?.mode === 'anterior' &&
      !periodo &&
      modo === 'medicion' &&
      implicit &&
      samePlace
    )
      periodo = sample.day ?? ''
    return {
      modo,
      buscar: normalize(buscar),
      periodo,
      anchor:
        (modo === 'anterior' || comparePrevious) &&
        !periodo &&
        samePlace &&
        sameParameter &&
        (!fraction || normalize(parameter).includes(fraction))
          ? sample?.href
          : undefined,
      serie:
        samePlace && sameParameter && !/\b(total|disuelto)\b/.test(text)
          ? sample?.measure?.series
          : undefined,
    }
  }
  if (
    requested.length &&
    (dataQuestion || operation || (nextSite && modo !== 'tema'))
  ) {
    if (!operation && ['tema', 'fuera', 'resumen'].includes(modo))
      modo = 'medicion'
    if (nextSite)
      buscar = [...requested, text.match(/\b(total|disuelto)\b/)?.[1], nextSite]
        .filter(Boolean)
        .join(' ')
    else if (namedRiver) buscar = [...requested, namedRiver.slice(4)].join(' ')
  }
  if (modo === 'tema' && !buscar && local.buscar) buscar = local.buscar
  if (
    modo === 'medicion' &&
    !dataQuestion &&
    !requested.length &&
    !nextSite &&
    local.modo === 'tema'
  )
    modo = 'tema'
  return { modo, buscar: normalize(buscar), periodo }
}

// Mantener un JSON completo incluso si los títulos o las comillas de la
// pregunta ocupan más de lo habitual. La última ficha tiene prioridad.
function chatContext(cover: string, last?: Turn) {
  const portada = cover.slice(0, 140)
  if (last) {
    const ultima = {
      pregunta: last.question,
      tema: last.topic,
      modo: last.mode,
      periodo: last.period,
      ficha: last.title,
    }
    const fuentes = last.sources
    for (const extra of [
      { fuentes, detalle: last.detail?.slice(0, 180) },
      { fuentes },
      {},
    ]) {
      const context = JSON.stringify({
        portada,
        ultima: { ...ultima, ...extra },
      })
      if (context.length <= 1100) return context
    }
  }
  return JSON.stringify({ portada })
}

export async function understand(
  index: Index,
  question: string,
  cover: string,
  past: Turn[],
  signal: AbortSignal,
  page?: string,
) {
  const suggested = suggestedIntent(index, question, past)
  if (suggested) return { ...suggested, offline: false, suggested: true }
  const last =
    past.findLast((t) => t.href || t.mode === 'resumen') ?? past.at(-1)
  const normalized = normalize(question)
  if (
    welcome(normalized) ||
    wantsHelpReporting(normalized) ||
    townForQuestion(index, normalized)
  )
    return { modo: 'tema' as const, buscar: '', periodo: '', offline: false }
  // Una definición intercalada no borra el hito que se estaba leyendo.
  const focus = last?.answer?.options[0]?.terms
    ? (past.findLast((t) => t.href && !t.answer?.options[0]?.terms) ??
      (last.answer.options[0].title === 'Los Bronces' ? last : undefined))
    : last
  const contextual = contextIntent(
    index,
    question,
    cover,
    focus,
    page,
    calendarDate(normalized, focus?.answer?.options[0]?.day)?.iso,
  )
  if (contextual) return { ...contextual, offline: false }
  const overview =
    collection(index, normalized) ?? sectionForPlace(index, normalized)
  // Se puede cambiar de sección sin repetir el nombre de la investigación.
  if (
    last?.href &&
    last.mode === 'tema' &&
    /^(?:y |que paso en )/.test(normalized)
  ) {
    const current = index.find((row) =>
      row.entry.sections?.includes(last.href!),
    )?.entry
    const focus = words(question)
    if (
      current &&
      focus.length &&
      !/\b(hoy|ayer|noticias|medicion|ultimo|ultima)\b/.test(normalized)
    ) {
      const { byHref } = publishedPassages(index)
      const targets = current
        .sections!.map((href) => byHref.get(href))
        .filter(
          (entry) =>
            entry &&
            focus.every((word) =>
              normalize(entry.meta.split(' · ')[0]).split(' ').includes(word),
            ),
        )
      const target = targets[0]
      if (targets.length === 1 && target?.excerpt)
        return {
          modo: 'tema' as const,
          buscar: focus.join(' '),
          periodo: '',
          citations: [passageId(target, target.excerpt)],
          offline: false,
        }
    }
  }
  // La primera ficha de una síntesis no representa a todas sus fuentes.
  // Recuperar una coincidencia literal única, incluida la salvedad de la ficha.
  if (/^(?:y )?(?:cuanto|cuanta|cuando|donde|como) /.test(normalized)) {
    const phrase = normalized.replace(/^y /, '')
    if (phrase.split(' ').length >= 4) {
      const { byHref } = publishedPassages(index)
      const eligible = new Set<string>()
      if (last?.mode === 'tema' && last.href) eligible.add(last.href)
      for (const { entry } of index) {
        for (const href of entry.sections ?? []) {
          const item = byHref.get(href)
          if (!item) continue
          const cited =
            last?.mode === 'tema' &&
            last.href &&
            entry.sections?.includes(last.href) &&
            last.sources?.includes(item.title.slice(0, 110))
          const place = normalize(item.meta.split(' · ')[0])
          if (
            cited ||
            (place && (' ' + phrase + ' ').includes(' ' + place + ' '))
          )
            eligible.add(href)
        }
      }
      const answers = [...eligible].flatMap((href) => {
        const item = byHref.get(href)
        if (!item) return []
        const quote = [item.excerpt, ...(item.passages ?? [])].find(
          (p) => p && (' ' + normalize(p) + ' ').includes(' ' + phrase + ' '),
        )
        return quote ? [{ item, quote }] : []
      })
      if (answers.length === 1) {
        const { item, quote } = answers[0]
        return {
          modo: 'tema' as const,
          buscar: item.title,
          periodo: '',
          citations: [passageId(item, quote)],
          offline: false,
        }
      }
    }
  }
  if (overview)
    return {
      modo: 'tema' as const,
      buscar: normalize(overview.title),
      periodo: '',
      offline: false,
    }
  const previousRecord =
    last?.mode === 'tema' &&
    last === past.at(-1) &&
    (last.sources?.length ?? 0) <= 1
      ? last.href
      : undefined
  const record = recordIntent(index, normalized, previousRecord)
  if (record) return { ...record, offline: false }
  // Una selección inequívoca no requiere otra llamada al proveedor.
  const current =
    last?.href && last.mode !== 'resumen'
      ? index.find((r) => r.entry.href === last.href)?.entry
      : undefined
  const local = localIntent(normalized, calendarDate(normalized, current?.day))
  if (serviceReport(normalized) || local.modo === 'seguridad')
    return { ...local, offline: false }
  const oriented = orient(
    index,
    normalized,
    current?.measure ? current : null,
    cover,
    local.periodo,
    last,
  )
  if (oriented) return { ...oriented, offline: false }
  const analysis = analysisIntent(
    index,
    normalized,
    null,
    current?.measure ? current : null,
    last ? '' : cover,
    local.periodo,
    last,
  )
  if (
    analysis &&
    (analysis.anchor || questionPlan(index, question, analysis).options.length)
  )
    return { ...analysis, offline: false }
  // La ficha identifica la serie y la toma. «Anterior» puede corresponder
  // a días atrás, incluso cuando la pregunta se hace hoy.
  if (last?.href && previousReading.test(normalized)) {
    const previous = resolveIntent(index, question, null, last, cover)
    if (previous.anchor && previous.serie)
      return { ...previous, offline: false }
  }
  const { plan, evidence } = await askService(
    { mode: 'interpret', question, context: chatContext(cover, last) },
    signal,
    22000,
  ).catch(() => ({ plan: null, evidence: undefined }))
  const intent = resolveIntent(index, question, plan, last, cover)
  const offline = !readIntent(plan)
  if (!offline && intent.modo === 'tema' && evidence !== undefined) {
    const { documents } = publishedPassages(index)
    intent.citations = readEvidence(index, evidence).filter((id) => {
      const entry = documents.get(id)
      return (
        entry &&
        (!isRecord(entry) ||
          recordMatches(index, normalized, previousRecord, entry).length)
      )
    })
  }
  return {
    ...intent,
    offline,
  }
}

// El cálculo tiene que ser idéntico con o sin IA. Solo se elige una ayuda
// entre conceptos presentes en esa lectura o en el aporte ya publicado.
function explanations(index: Index, plan: Plan) {
  const titles = new Set<string>()
  if (plan.mode === 'analisis' || plan.mode === 'evolucion') {
    for (const entry of plan.options) {
      const m = entry.measure
      if (!m) continue
      if (entry.detail?.trimStart().startsWith('<'))
        titles.add('Signo menor que «<»')
      if (m.area === 'captacion') titles.add('Captación y agua cruda')
      if (m.area === 'potable') titles.add('Red de agua potable')
      if (m.reference?.use === 'riego') titles.add('Límite de riego')
      if (m.parameter?.match(/ (total|disuelt[oa])$/))
        titles.add('Fracción total y disuelta')
      if (m.unit === 'mg/L') titles.add('mg/L')
      if (m.parameter)
        titles.add(m.parameter.replace(/ (total|disuelt[oa])$/, ''))
    }
  } else if (plan.mode === 'tema' && plan.options[0]?.group === 'aportes') {
    return concepts(index, plan.options).slice(0, 5)
  }
  return [...titles]
    .flatMap((title) => {
      const e = index.find(
        (r) => r.entry.terms && r.entry.title === title,
      )?.entry
      return e?.excerpt ? [e] : []
    })
    .slice(0, 5)
}

export function readExplanation(index: Index, plan: Plan, id: string | null) {
  return id
    ? explanations(index, plan).find((e) => passageId(e, e.excerpt!) === id)
    : undefined
}

export async function selectExplanation(
  index: Index,
  question: string,
  plan: Plan,
  signal: AbortSignal,
) {
  const options = explanations(index, plan)
  if (options.length < 2) return options[0]
  const context = plan.note || plan.options.map((e) => e.excerpt).join(' ')
  if (!context) return
  const { selection } = await askService(
    {
      mode: 'explain',
      question,
      context: context.slice(0, 1100),
      options: options.map((e) => (e.title + ' · ' + e.excerpt).slice(0, 360)),
    },
    signal,
  )
  if (Number.isInteger(selection)) return options[selection - 1]
}

export async function selectPassage(
  question: string,
  options: Entry[],
  signal: AbortSignal,
) {
  const content = options.map((e) =>
    [e.title, e.meta, e.excerpt].join(' · ').slice(0, 360),
  )
  const { selection } = await askService({ question, options: content }, signal)
  if (
    !Number.isInteger(selection) ||
    selection < 0 ||
    selection > options.length
  )
    return null
  return selection as number
}
