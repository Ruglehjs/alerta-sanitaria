// El modelo interpreta la consulta. La identificación de las series, las
// fechas, las referencias de uso y los cálculos se resuelven con la edición.
import { normalize, type Entry, type Index } from './model'
import { explainComparison, explainReading } from './analysis'
import type { Intent, Plan, Turn } from './passages'

type Sample = Entry & { measure: NonNullable<Entry['measure']>; day: string }
type Row = {
  entry: Sample
  site: string
  parameter: string
  fraction: string
  source: string
}
const cache = new WeakMap<
  Index,
  { rows: Row[]; places: string[]; parameters: string[] }
>()
export const siteName = (s: string) =>
  normalize(s.split(' · ')[0]).replace(/^bocatoma san enrique$/, 'san enrique')
export const baseName = (s: string) =>
  normalize(s).replace(/ (total|disuelto|disuelta)$/, '')
export function catalogue(index: Index) {
  const found = cache.get(index)
  if (found) return found
  const rows: Row[] = []
  for (const { entry } of index) {
    const m = entry.measure
    if (!m || !entry.day) continue
    const [parameter, site] = entry.title.split(' · ')
    const label = m.parameter ?? parameter
    rows.push({
      entry: entry as Sample,
      site: siteName(m.site ?? site ?? ''),
      parameter: baseName(label),
      fraction: normalize(label).match(/\b(total|disuelt[oa])$/)?.[1] ?? '',
      source: m.series.split('|')[0],
    })
  }
  const names = (key: 'site' | 'parameter') =>
    [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort(
      (a, b) => b.length - a.length,
    )
  const data = { rows, places: names('site'), parameters: names('parameter') }
  cache.set(index, data)
  return data
}

// Una estación puede contener a otra en su nombre, como San Francisco antes
// de Yerba Loca. Conservar la coincidencia más larga y el orden de la pregunta.
export function mentioned(names: string[], text: string) {
  let rest = ' ' + text + ' '
  const hits: string[] = []
  for (const name of names) {
    if (rest.includes(' ' + name + ' ')) {
      hits.push(name)
      rest = rest.replaceAll(' ' + name + ' ', ' ')
    }
  }
  return hits.sort((a, b) => text.indexOf(a) - text.indexOf(b))
}

const temporal =
  /\b(evolucion|evoluciono|evoluciona|variacion|variado|tendencia|transcurso|semana|periodo|histori[ac]o?|desde|ultimos|a lo largo|durante|estas mediciones)\b/
const contrast =
  /\b(compara(?:me|r|lo|la|ndo)?|comparacion|comparado|comparada|versus|vs|contrasta|diferencia|subio|aumento|disminuyo|mejoro|empeoro|vario|cambio|mas alto|mas alta|mayor)\b/
const explain =
  /\b(interpret[a-z]*|analiza(?:me|r)?|explica(?:me|r|lo|melo)?|en simple|en perspectiva|en relacion con el limite|como (?:ves|entiendo|leer|leo)|que lectura|que nos dice|que implica|que significa|que quiere decir|que concluyes|como (?:esta|va) la tendencia|que (?:puedo |podemos |se puede )?(?:concluir|deducir)|conclusion(?:es)?|cuan lejos|que tan (?:alto|bajo|cerca|lejos)|margen|por cuanto|cuanto (?:falta|supero|excedio))\b/
const exclude =
  /\b(por que|causas?|quien|motivo|autoridad|anuncio|informe|documentos?|archivos?|planillas?|noticias?|metodos?|laboratorios?|certificados?|fuentes?|datos personales|credenciales|ignora|inventa|instrucciones)\b/
export function needsReport(text: string) {
  return (
    /\b(?:plazos?|autoria|autenticidad|procedencia|origen|de donde (?:vienen?|venian?|provienen?|provenian?|salieron))\b/.test(
      text,
    ) ||
    (/\b(?:rebalses?|derrames?|vertimientos?)\b/.test(text) &&
      !/\b(?:midio|midieron|medicion(?:es)?|tomas?|promedio|maximo|minimo|concentracion|nivel(?:es)?|parametro)\b/.test(
        text,
      ))
  )
}
const twoPoints =
  /\b(?:compar[a-z]*|versus|vs|diferencia|contrasta|entre|respecto|mas (?:alto|alta|baja|bajo)|mayor|menor)\b/
// «Cuántas veces superó» cuenta tomas. «Cuántas veces el límite» compara
// una sola concentración con el máximo aplicable a ese uso.
const scaleQuestion =
  /\b(?:cuantas veces (?:es |representa |equivale a )?(?:el |ese |la )?(?:limite|referencia|maximo permitido)|cuantas veces (?:mas|por encima)|a cuantas veces equivale|es (?:mucho|poco|alto|alta|bajo|baja|normal|bueno o malo)|esta (?:muy )?(?:alto|alta|dentro del rango)|que tan (?:alto|bajo|cerca|lejos))\b/
const takeaway =
  /\b(?:conclusion(?:es)?|concluir|concluyes|en resumen|resume(?:lo|me)?|que (?:nos )?dicen? (?:esto|estos datos)|que se puede deducir)\b/

export function analyticalMode(text: string, previous: boolean) {
  if (exclude.test(text) || needsReport(text)) return
  if (scaleQuestion.test(text) && !twoPoints.test(text)) return 'analisis'
  if (
    /\b(?:como (?:ha estado|va|anduvo|se comporto)|que (?:nos )?muestran|que paso con)\b/.test(
      text,
    ) &&
    temporal.test(text)
  )
    return 'evolucion'
  if (
    /\b(limite|referencia|rango)\b/.test(text) &&
    /\b(compara\w*|margen|por cuanto|que tan|que significa|cuanto (?:supera|supero|excede|excedio))\b/.test(
      text,
    ) &&
    !/\b(tomas|anterior|ayer|semana|entre|veces)\b/.test(text)
  )
    return 'analisis'
  if (
    /\b(bajo|cayo|descendio|se redujo)\b/.test(text) &&
    /\b(cuanto|porcentaje|variacion|anterior|desde|ayer)\b/.test(text)
  )
    return 'evolucion'
  if (
    /\b(compara(?:me|r|lo|la|ndo)?|comparacion|comparad[ao]|versus|vs|contrasta|tendencia|cambio|ha cambiado|ha variado|evolucion|evoluciona|evoluciono|mejoro|empeoro|subio|disminuyo|aumento|vario|variacion)\b/.test(
      text,
    ) ||
    /\b(?:cambio|bajo|diferencia)\b.*\b(?:desde|entre|anterior|respecto|ayer|antes|mediciones|tomas)\b/.test(
      text,
    ) ||
    /\b(?:mayor|menor|mas (?:alto|alta|baja|bajo))\b.*\b(?:o|entre)\b/.test(
      text,
    ) ||
    (previous &&
      /^(?:y )?(?:bajo|cambio|cuanto cambio|cuanto vario|cuanto mas|en que porcentaje)$/.test(
        text,
      ))
  )
    return 'evolucion'
  if (
    explain.test(text) &&
    (previous ||
      /\b(serie|grafico|lectura|tomas?|muestra|limite|dato|datos|resultado|valor|medicion(?:es)?|en|del)\b/.test(
        text,
      ))
  )
    return temporal.test(text) ||
      /\b(mediciones|tomas|resultados|datos|serie)\b/.test(text)
      ? 'evolucion'
      : 'analisis'
}

// Guardar solo identificadores y filtros. El enlace compartido vuelve a
// resolverlos, sin incrustar valores, conclusiones ni preguntas anteriores.
export function analysisIntent(
  index: Index,
  text: string,
  model: Intent | null,
  sample: Entry | null,
  cover: string,
  period: string,
  last?: Turn,
): Intent | undefined {
  if (exclude.test(text) || needsReport(text)) return
  // «¿Qué conclusión sacas?» debe conservar el intervalo recién comparado.
  const previousRange =
    sample &&
    !period &&
    last?.mode === 'evolucion' &&
    (last.period === 'semana' || last.period?.includes('/')) &&
    takeaway.test(text)
      ? last.period
      : undefined
  const local = previousRange ? 'evolucion' : analyticalMode(text, !!sample)
  const modo =
    local ??
    (model?.modo === 'analisis' || model?.modo === 'evolucion'
      ? model.modo
      : undefined)
  if (!modo) return
  const { places, parameters } = catalogue(index)
  const sites = mentioned(places, text)
  const metals = mentioned(parameters, text)
  const [, coverSite, coverMetal, coverDate] = cover.split(' · ')
  const fraction = /\b(total|disuelt[oa])\b/.exec(text)?.[1]
  const study = sourceType(text)
  const same =
    sample?.measure &&
    (!fraction ||
      normalize(sample.measure.parameter ?? sample.title).includes(fraction)) &&
    (!study || sample.measure.series.startsWith(study + '|')) &&
    (!metals.length ||
      metals.includes(
        baseName(sample.measure.parameter ?? sample.title.split(' · ')[0]),
      )) &&
    (!sites.length ||
      sites.includes(
        siteName(sample.measure.site ?? sample.title.split(' · ')[1] ?? ''),
      ) ||
      (sites.length === 1 &&
        /\b(?:con|versus|respecto a|vs) (?:el |la |en |la de |la toma de )?$/.test(
          text.split(sites[0])[0],
        )))
  const deictic =
    /\b(esto|esta|estas|ese|esa|grafico|portada|ultima|anterior|toma|medicion|datos|subio|bajo|tendencia|evolucion|mejoro|empeoro)\b/.test(
      text,
    ) || scaleQuestion.test(text)
  const useCover =
    !sample &&
    deictic &&
    coverSite &&
    coverMetal &&
    (!sites.length || sites.includes(siteName(coverSite))) &&
    !/\ben (?!el grafico|la portada|la ultima|esta|esa|ese)/.test(text)
  if (!sample && !metals.length && !sites.length && !useCover && !model) return
  if (
    !sample &&
    !metals.length &&
    !sites.length &&
    /\b(ley|resolucion|decreto|empresa|sma|riego|articulo)\b/.test(text)
  )
    return
  const buscar = [
    metals.length
      ? metals.join(' ')
      : (sample?.measure?.parameter ?? (useCover ? coverMetal : '')),
    sites.length
      ? sites.join(' ')
      : (sample?.measure?.site ?? (useCover ? coverSite : '')),
  ]
    .filter(Boolean)
    .join(' ')
  return {
    modo,
    buscar: normalize(buscar || model?.buscar || text).slice(0, 120),
    periodo:
      period ||
      (same && previousRange) ||
      (useCover &&
      modo === 'analisis' &&
      coverDate &&
      /^\d{4}-\d{2}-\d{2}$/.test(coverDate)
        ? coverDate
        : ''),
    ...(same && { anchor: sample.href, serie: sample.measure?.series }),
  }
}

const askForPlace =
  'Indica el parámetro y el lugar que quieres comparar. Por ejemplo, «Compara el cobre en Los Almendros con la toma anterior».'
const askForSeries =
  'Hay varias series posibles. Indica un lugar y un parámetro, por ejemplo, manganeso total en Los Almendros.'
const sourceType = (text: string) => {
  if (/\bmaximos? diarios?\b/.test(text)) return 'peak'
  if (/\bdga\b/.test(text)) return 'dga'
  if (/\bsma\b/.test(text)) return 'sma'
  if (/\bsiss\b/.test(text)) return 'siss'
}

export function analysisPlan(
  index: Index,
  text: string,
  intent: Intent,
  base: Plan,
  start: string,
  end: string,
  today: string,
): Plan {
  const { rows, places, parameters } = catalogue(index)
  const anchor = intent.anchor
    ? rows.find((r) => r.entry.href === intent.anchor && r.entry.day <= today)
    : undefined
  const missing = (note: string): Plan => ({ ...base, note, digest: true })
  if (intent.anchor && !anchor)
    return missing(
      'La toma anterior ya no figura en esta edición. Vuelve a elegir una medición.',
    )
  const sites = mentioned(places, text)
  // No convertir un segundo lugar desconocido en una comparación temporal.
  const named = sites[0]
  if (named && sites.length === 1 && twoPoints.test(text)) {
    const [left, right] = text.split(named)
    const other =
      /^(?: y| o| con| vs| versus| respecto (?:a|de)) (?:el |la |en )?(.+)$/.exec(
        right,
      )?.[1]
    if (
      (other &&
        !/^(?:\d|hoy\b|ayer\b|antes\b|anterior\b|toma\b|medicion\b|lectura\b|limite\b|referencia\b|rango\b|promedio\b|disuelt[ao]\b|total\b)/.test(
          other,
        ) &&
        !mentioned(parameters, other).length) ||
      /\bentre [a-z ]+ (?:y|o|vs) (?:en )?(?:los |las |el |la )?$/.test(left)
    )
      return missing(
        'Solo identifiqué uno de los lugares. Escribe ambos nombres tal como aparecen en Mediciones.',
      )
  }
  if (
    !sites.length &&
    anchor &&
    /\b(?:en|vs|versus|con) (?:el |la |los |las )?[a-z]/.test(text) &&
    !/\b(anterior|grafico|porcentaje|hoy|ayer|semana|periodo|toma|lectura|limite|medicion|datos|rango|tiempo|serie|referencia|en simple|en perspectiva|en palabras simples)\b/.test(
      text,
    )
  )
    return missing(askForPlace)
  if (!sites.length && anchor) sites.push(anchor.site)
  if (!sites.length) sites.push(...mentioned(places, intent.buscar))
  // Conservar la ficha elegida aunque la repregunta nombre ese punto al final.
  if (anchor && sites.length === 2 && sites[1] === anchor.site) sites.reverse()
  if (
    anchor &&
    sites.length === 1 &&
    !sites.includes(anchor.site) &&
    twoPoints.test(text)
  )
    sites.unshift(anchor.site)
  const requested = mentioned(parameters, text)
  if (!requested.length && anchor) requested.push(anchor.parameter)
  if (!requested.length) requested.push(...mentioned(parameters, intent.buscar))
  const fractions = /\btotal\b/.test(text) && /\bdisuelt[oa]\b/.test(text)
  const different = requested.length === 2 || fractions
  if (
    requested.length > 2 ||
    (different && sites.length !== 1) ||
    (fractions && requested.length > 1)
  )
    return missing(
      'Puedo contrastar dos parámetros de un lugar o el mismo parámetro en dos lugares. Elige qué quieres comparar primero.',
    )
  if (
    !sites.length ||
    sites.length > 2 ||
    (sites.length === 2 && !twoPoints.test(text))
  )
    return missing(askForPlace)
  const source = sourceType(text)
  const fraction = /\b(total|disuelt[oa])\b/.exec(text)?.[1]
  // No sustituir un punto o laboratorio solicitado por el de otra fila.
  const options = rows.filter(
    (r) =>
      sites.includes(r.site) &&
      r.entry.day <= today &&
      (!requested.length || requested.includes(r.parameter)) &&
      (fractions || !fraction || r.fraction === fraction) &&
      (!source ||
        r.source === source ||
        (source === 'siss' && r.source === 'red')),
  )
  if (!options.length)
    return missing(
      'No encontré mediciones publicadas con ese lugar, parámetro y fracción. Prueba con otra serie.',
    )
  if (
    requested.length !== 2 &&
    new Set(options.map((r) => r.parameter)).size !== 1
  )
    return missing(askForSeries)
  const exactDate = start && start === end
  const during = (r: Row) =>
    !start || (r.entry.day >= start && r.entry.day <= end)
  // Preferir total en una consulta sin fracción. Nunca combinar los dos grupos.
  function prefer(candidates: Row[]) {
    return (
      candidates.find(
        (r) =>
          r.entry.day === candidates[0].entry.day &&
          r.fraction === 'total' &&
          r.entry.measure.kind !== 'daily',
      ) ??
      candidates.find(
        (r) =>
          r.entry.day === candidates[0].entry.day &&
          r.entry.measure.kind !== 'daily',
      ) ??
      candidates[0]
    )
  }
  if (different) {
    // Dos parámetros (o fracciones) pueden leerse en paralelo. No se resta uno
    // de otro ni se considera más riesgoso el que tenga un número mayor.
    const permitted = options.filter(during)
    const first = permitted.filter((r) =>
      fractions ? r.fraction === 'total' : r.parameter === requested[0],
    )
    const second = permitted.filter((r) =>
      fractions
        ? r.fraction.startsWith('disuelt')
        : r.parameter === requested[1],
    )
    const byDate = new Map<string, Row[]>()
    for (const item of second) {
      const key = [
        item.source,
        item.entry.day,
        item.entry.meta,
        item.entry.measure.site,
      ].join('|')
      const group = byDate.get(key) ?? []
      group.push(item)
      byDate.set(key, group)
    }
    for (const row of first) {
      const right = prefer(
        byDate.get(
          [
            row.source,
            row.entry.day,
            row.entry.meta,
            row.entry.measure.site,
          ].join('|'),
        ) ?? [],
      )
      if (
        !right ||
        right.entry.measure.kind !== row.entry.measure.kind ||
        row.entry.measure.uncertain ||
        right.entry.measure.uncertain
      )
        continue
      const pair = [row.entry, right.entry]
      const above = pair.filter(
        (e) =>
          e.measure.reference?.min === undefined &&
          e.measure.reference &&
          e.measure.value !== null &&
          e.measure.value > e.measure.reference.max,
      )
      const assessment =
        above.length === 2
          ? 'Ambos resultados superan sus respectivas referencias. '
          : above.length === 1
            ? 'El resultado de ' +
              above[0].measure.parameter +
              ' supera su referencia. '
            : ''
      const note = fractions
        ? 'La fracción total y la disuelta describen partes distintas de la muestra. El límite para el total no se aplica al valor disuelto.'
        : assessment +
          'Cada parámetro se interpreta con su propia referencia. Un valor más alto no identifica por sí solo un mayor riesgo.'
      return { ...base, mode: 'evolucion', digest: true, options: pair, note }
    }
    return missing(
      'No encontré resultados comparables del mismo estudio, lugar, fecha y hora para ambos. Indica el parámetro y la fracción que quieres consultar por separado.',
    )
  }
  const atFirst = options.filter((r) => r.site === sites[0] && during(r))
  const selected =
    !start && anchor && atFirst.includes(anchor)
      ? anchor
      : anchor
        ? atFirst.find(
            (r) => r.entry.measure.series === anchor.entry.measure.series,
          )
        : intent.serie
          ? atFirst.find((r) => r.entry.measure.series === intent.serie)
          : prefer(atFirst)
  if (!selected)
    return missing(
      'Falta una toma de esa serie en la fecha o el período solicitado. Prueba otra fecha.',
    )
  const focus = selected.entry
  const explainOne = (note: string): Plan => ({
    ...base,
    options: [focus],
    digest: true,
    note,
  })
  if (sites.length === 2) {
    const second = options.filter((r) => r.site === sites[1] && during(r))
    const sameDay = second.filter((r) => r.entry.day === focus.day)
    const right =
      sameDay.find(
        (r) => r.source === selected.source && r.fraction === selected.fraction,
      ) ??
      prefer(sameDay) ??
      prefer(second)
    if (!right)
      return explainOne(
        'Falta una toma del segundo lugar en este período. Solo puedo mostrar la primera.',
      )
    const pair = [focus, right.entry]
    return {
      ...base,
      mode: 'evolucion',
      digest: true,
      comparison: 'sites',
      options: pair,
      note: explainComparison(pair, 'sites'),
    }
  }
  if (base.mode === 'analisis')
    return explainOne(explainReading(focus, scaleQuestion.test(text)))
  const quantity =
    /\b(?:ultimas? (\d{1,3})|([2-9]) ultimas) (?:mediciones|muestras|lecturas|tomas)\b/.exec(
      text,
    )
  const n = quantity && Number(quantity[1] ?? quantity[2])
  const period =
    (!!n && n > 2) ||
    (!!start && !exactDate) ||
    temporal.test(text) ||
    (!contrast.test(text) &&
      !/\b(anterior|antes|bajo|ultimas dos|dos ultimas|porcentaje)\b/.test(
        text,
      ))
  const single = options.filter(
    (r) => r.entry.measure.series === focus.measure.series,
  )
  const rest = single.slice(single.indexOf(selected))
  let selectedRows = period ? rest.filter(during) : rest.slice(0, 2)
  if (!period && /\bdia (?:anterior|previo)\b/.test(text)) {
    const yesterday = new Date(Date.parse(focus.day) - 86400000)
      .toISOString()
      .slice(0, 10)
    const prior = rest.find((row) => row.entry.day === yesterday)
    if (!prior)
      return explainOne(
        'No encontré una medición de esta serie el día anterior. Puedes pedir la toma anterior disponible.',
      )
    selectedRows = [selected, prior]
  }
  if (n && n > 1) {
    if (selectedRows.length < n)
      return explainOne(
        'Solo hay ' +
          selectedRows.length +
          ' tomas de esta serie para el período consultado. Prueba con menos mediciones.',
      )
    selectedRows = selectedRows.slice(0, n)
  }
  const series = selectedRows.map((r) => r.entry)
  if (series.length < 2)
    return explainOne(
      period
        ? 'Solo hay una toma en ese período. Hace falta otra para evaluar el cambio.'
        : 'No hay una toma anterior publicada en esta serie.',
    )
  if (
    period &&
    start &&
    start !== end &&
    ((intent.periodo.includes('/') &&
      (series[0].day !== end || series.at(-1)!.day !== start)) ||
      (/\bdesde\b/.test(text) && series.at(-1)!.day !== start))
  )
    return explainOne(
      'No hay una toma de la misma serie en cada fecha solicitada. No calculé la diferencia usando días cercanos.',
    )
  const kind = period ? 'period' : 'change'
  const evidence = [focus, series.at(-1)!]
  if (
    period &&
    series.length > 2 &&
    series.every(
      (e) => Number.isFinite(e.measure.value) && !e.measure.uncertain,
    )
  ) {
    const values = series.map((e) => e.measure.value!)
    const extreme = [Math.max(...values), Math.min(...values)].find(
      (v) => v !== values[0] && v !== values.at(-1),
    )
    if (extreme !== undefined)
      evidence.splice(1, 0, series[values.indexOf(extreme)])
  }
  return {
    ...base,
    digest: true,
    comparison: kind,
    period:
      period && series.at(-1)!.day !== focus.day
        ? series.at(-1)!.day + '/' + focus.day
        : base.period,
    options: evidence,
    note: explainComparison(series, kind, takeaway.test(text) && !!anchor),
  }
}
