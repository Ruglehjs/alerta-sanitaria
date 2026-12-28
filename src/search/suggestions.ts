// Cada pregunta se prepara con su ficha o serie verificable. El texto que se
// envía al pulsar es el mismo que ve quien usa el chat.
import { normalize, passageId, type Entry, type Index } from './model'
import { followContext } from './context'
import { orderedTimes } from './analysis'
import { catalogue, mentioned } from './compare'
import type { Intent, Plan, Turn } from './passages'

type Pick = { text: string; intent: Intent }
const topic = (buscar: string): Intent => ({
  modo: 'tema',
  buscar,
  periodo: '',
})
const archive = '/aportes-ciudadanos/los-bronces?'
const record = archive + 'antecedente='
const exact = (e: Entry) =>
  !e.measure?.uncertain &&
  Number.isFinite(e.measure?.value) &&
  !/^\s*[<>≤≥]/.test(e.detail ?? '')
const words = (s: string) =>
  new Set(
    normalize(s)
      .split(' ')
      .filter(
        (t) =>
          t.length > 3 &&
          !/^\d+$/.test(t) &&
          !/^(?:como|para|sobre|esta|este|cual|donde|agua|datos|entre|tiene|desde|hace|puede|todas|todos|puedo|fueron|mediciones)$/.test(
            t,
          ),
      ),
  )
const dayLabel = (day: string) =>
  new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day))
const parameterLabel = (name: string) =>
  name === 'pH' ? name : name.toLowerCase()

export function sameSample(base: Entry, entry: Entry) {
  const a = base.measure
  const b = entry.measure
  return (
    !!a &&
    !!b &&
    !b.uncertain &&
    a.area === b.area &&
    a.site === b.site &&
    a.kind === b.kind &&
    base.meta === entry.meta &&
    base.day === entry.day &&
    a.time === b.time &&
    a.series.split('|')[0] === b.series.split('|')[0]
  )
}

export function choices(
  index: Index,
  question: string,
  result: Plan,
  past: Turn[],
) {
  const current = normalize(question)
  const recent = new Set(past.slice(-2).map((t) => normalize(t.question)))
  const items = new Map<string, Pick>()
  const add = (text: string, intent: Intent) => {
    const key = normalize(text)
    if (!key || key === current || items.has(key) || text.length > 140) return
    items.set(key, { text, intent })
  }
  const document = (text: string, entry?: Entry) => {
    if (!entry?.excerpt || entry.measure) return
    add(text, {
      ...topic(normalize(entry.title).slice(0, 120)),
      citations: [passageId(entry, entry.excerpt)],
    })
  }
  const find = (href: string) => index.find((r) => r.entry.href === href)?.entry
  const report = (text: string, path: string) =>
    document(text, find('/mediciones?estudio=' + path))
  const summary = (text: string, periodo = '', buscar = '') =>
    add(text, { modo: 'resumen', buscar, periodo })
  const [first, second] = result.options
  const publicWater = () => {
    if (first?.href !== '/mediciones?estudio=red')
      report('¿Qué se sabe del agua potable?', 'red')
    if (first?.href !== '/zona')
      add('¿Cómo veo el agua de mi comuna?', topic('mi comuna'))
    if (!result.options.some((e) => e.href === '/mediciones?estudio=peak'))
      add(
        '¿Es lo mismo captación y agua potable?',
        topic('captacion agua potable'),
      )
    if (first?.href === '/mediciones?estudio=red' || first?.href === '/zona')
      add('¿Dónde encuentro los certificados?', topic('certificados'))
  }

  const measurement = (
    e: Entry,
    mode: Intent['modo'],
    periodo = '',
  ): Intent => ({
    modo: mode,
    buscar: normalize(e.measure?.parameter ?? e.title.split(' · ')[0]).slice(
      0,
      120,
    ),
    anchor: e.href,
    serie: e.measure?.series,
    periodo,
  })
  const explain = (e: Entry, text: string) =>
    add(text, measurement(e, 'analisis'))
  const origin = (e: Entry, text = '¿De dónde sale este dato?') => {
    const source = find(e.href)
    if (!source?.measure && !source?.excerpt) return
    add(text, {
      ...topic(normalize(source.title).slice(0, 120)),
      modo: 'fuente',
      anchor: e.href,
    })
  }
  const otherMeasurements = (base: Entry, source: Entry[]) => {
    const names = new Set<string>()
    for (const e of source) {
      const m = e.measure
      if (
        !m ||
        !m.parameter ||
        names.has(m.parameter) ||
        m.series === base.measure?.series ||
        !sameSample(base, e)
      )
        continue
      names.add(m.parameter)
      add(
        '¿Cuánto dio el ' + parameterLabel(m.parameter) + '?',
        measurement(e, 'analisis'),
      )
      if (names.size === 3) break
    }
  }
  const food =
    /\b(?:lechugas?|hortalizas?|alimentos?|verduras?|cultivos?)\b/.test(
      current + ' ' + normalize(first?.title ?? ''),
    )
  if (food && !first?.measure) {
    const days = new Set<string>()
    if (first?.day) days.add(first.day)
    for (const { entry } of index) {
      if (
        !entry.excerpt ||
        !entry.day ||
        days.has(entry.day) ||
        !/\b(?:lechugas?|hortalizas?|cultivos?|verduras?)\b/i.test(entry.title)
      )
        continue
      days.add(entry.day)
      const subject = /lechugas?/i.test(entry.title)
        ? 'las lechugas'
        : 'los cultivos'
      document(
        '¿Qué se informó sobre ' + subject + ' el ' + dayLabel(entry.day) + '?',
        entry,
      )
      if (items.size === 3) break
    }
  }
  if (result.mode === 'seguridad') {
    if (/\b(?:riego|regar|huert[oa]|canales?)\b/.test(current))
      report('¿Qué se informó sobre las bocatomas?', 'anam')
    publicWater()
  } else if (result.mode === 'resumen') {
    for (const e of result.options) {
      if (e.measure)
        add(
          '¿Cómo cambió el ' +
            e.measure.parameter?.toLowerCase() +
            ' en ' +
            e.measure.site?.replace(/^Bocatoma /, '') +
            '?',
          measurement(e, 'evolucion'),
        )
      else if (e.title === 'Agua potable')
        document('¿Qué se sabe del agua potable?', e)
      else if (e.title === 'Riego') document('¿Cómo está el riego?', e)
      else if (e.day) document('¿Qué se publicó el ' + dayLabel(e.day) + '?', e)
    }
    summary('¿Qué pasó esta semana?', 'semana', result.query)
    summary('¿Qué se informó ayer?', 'ayer', result.query)
    publicWater()
  } else if (first?.measure) {
    const series = index
      .filter((r) => r.entry.measure?.series === first.measure?.series)
      .map((r) => r.entry)
    const position = series.findIndex((e) => e.href === first.href)
    const prior = position >= 0 ? series[position + 1] : undefined
    const canCompare =
      prior?.day &&
      first.day &&
      prior.title === first.title &&
      (prior.day < first.day ||
        (prior.day === first.day &&
          orderedTimes(first.measure.time, prior.measure?.time))) &&
      exact(first) &&
      exact(prior)
    const span = result.period?.includes('/') ? result.period : ''
    const interpretation = () => explain(first, '¿Qué significa?')
    const contrast = () => {
      if (canCompare)
        add('Comparar con la anterior', measurement(first, 'evolucion'))
    }
    const trend = () => {
      if (canCompare && series[position + 2])
        add('Ver evolución', measurement(first, 'evolucion'))
    }
    if (second?.measure && first.measure.series !== second.measure.series) {
      const label = (e: Entry) =>
        result.comparison === 'sites'
          ? 'en ' + e.measure?.site?.split(' · ')[0]
          : 'de ' + e.measure?.parameter?.toLowerCase()
      for (const e of [first, second])
        explain(e, '¿Qué significa el resultado ' + label(e) + '?')
      for (const e of [first, second])
        if (
          index.some(
            (r) =>
              r.entry.measure?.series === e.measure?.series &&
              r.entry.day! < e.day!,
          )
        )
          add(
            '¿Cómo cambió el valor ' + label(e) + '?',
            measurement(e, 'evolucion'),
          )
    } else if (result.comparison === 'period') {
      if (span)
        add('¿Qué conclusión sacas?', measurement(first, 'evolucion', span))
      if (series.length > 1 && series.every(exact)) {
        add('¿Cuál fue el máximo?', measurement(first, 'maximo', span))
        add('¿Cuál fue el mínimo?', measurement(first, 'minimo', span))
      }
      explain(first, '¿Qué significa la última toma?')
      contrast()
    } else if (result.comparison === 'change') {
      trend()
      interpretation()
      origin(first)
    } else {
      if (prior) add('¿Y la anterior?', measurement(first, 'anterior'))
      contrast()
      if (result.mode !== 'analisis') interpretation()
    }
    trend()
    origin(first)
    if (
      first.measure.reference &&
      first.measure.reference.min === undefined &&
      (first.measure.value ?? 0) > first.measure.reference.max
    )
      explain(first, '¿Es mucho?')
    else if (first.measure.reference && result.mode !== 'analisis')
      explain(first, '¿Cómo se compara con el límite?')
    otherMeasurements(
      first,
      index.filter((r) => r.entry.day === first.day).map((r) => r.entry),
    )
    if (first.measure.area === 'captacion' || first.measure.area === 'potable')
      publicWater()
    if (first.day) summary('¿Qué se informó ese día?', first.day)
  } else {
    const context = [
      question,
      result.query,
      ...result.options.map((e) => e.title + ' ' + e.meta),
    ].join(' ')
    const terms = words(context)
    const used = new Set(result.options.map((e) => e.href))
    const focus = result.focus ? find(result.focus) : first
    if (
      focus?.group === 'cronologia' &&
      focus.day &&
      (result.focus || !second)
    ) {
      if (focus.milestone) {
        add('¿Dónde fue esto?', followContext(focus))
        add('¿Qué autoridades intervinieron?', followContext(focus))
      }
      add('¿Quién era presidente cuando pasó esto?', followContext(focus))
      if (focus.milestone) add('¿Quién era responsable?', followContext(focus))
    }
    if (first?.terms) {
      const regulatory =
        /^(SMA|DGA|RCA|SNIFA|SEA y SEIA|Sernageomin|Formulación de cargos|Los Bronces|Alerta sanitaria)$/.test(
          first.title,
        )
      for (const title of regulatory
        ? ['SMA', 'DGA', 'RCA', 'SNIFA']
        : ['Bocatoma', 'Captación y agua cruda', 'Límite de riego', 'mg/L']) {
        const term = index.find(
          (r) => r.entry.terms && r.entry.title === title,
        )?.entry
        if (term && !used.has(term.href))
          add('¿Qué significa ' + title + '?', followContext(term))
      }
    }
    if (first?.href.startsWith('/zona?')) publicWater()
    const incident = !first && current.match(/\b(quilapilun|colina)\b/)?.[1]
    const inArchive =
      first?.href.startsWith(archive.slice(0, -1)) ||
      (!first &&
        (incident || /\b(?:filtrados|papeles|archivos|zip)\b/.test(current)))
    // Si falta la combinación pedida, ofrecer alternativas explícitas. No
    // atribuir al lugar consultado una toma registrada en otra estación.
    if (!first && !inArchive && !food && result.mode !== 'fuera') {
      const { rows, places, parameters } = catalogue(index)
      const sites = mentioned(places, current)
      const metals = mentioned(parameters, current)
      if (sites.length || metals.length) {
        const related = rows.filter((r) =>
          sites.length ? sites.includes(r.site) : metals.includes(r.parameter),
        )
        const priority = (r: (typeof related)[number]) =>
          Number(metals.includes(r.parameter))
        for (const { entry } of related.sort(
          (a, b) => priority(b) - priority(a),
        )) {
          const { site, parameter, uncertain, kind } = entry.measure
          if (!site || !parameter || uncertain || kind !== 'sample') continue
          explain(
            entry,
            '¿Cuánto dio el ' + parameterLabel(parameter) + ' en ' + site + '?',
          )
          if (items.size >= 3) break
        }
      } else if (/\b(?:agua|comuna|sector|llave)\b/.test(current)) {
        add('¿Cómo veo el agua de mi comuna?', topic('mi comuna'))
        publicWater()
      }
    }
    if (inArchive) {
      if (first?.href.startsWith(record) && result.options.length === 1) {
        if (!first.href.startsWith(record + 'registro-')) {
          origin(first, '¿Qué documentos respaldan esta respuesta?')
          if (first.limitationAt) origin(first, '¿Qué no se puede concluir?')
          if (first.meta.includes('Documento sin fecha confirmada'))
            origin(first, '¿Se conoce la fecha del documento?')
          document(
            '¿Qué más se investigó en los archivos de Los Bronces?',
            find(archive.slice(0, -1)),
          )
        }
      }
      const indexOfCase = incident
        ? archive + 'ficha=' + incident
        : first?.href.split('&')[0]
      const section = indexOfCase?.split('ficha=')[1]
      const place =
        section === 'colina'
          ? 'Colina'
          : section === 'quilapilun'
            ? 'Quilapilún'
            : 'el Mapocho'
      if (result.options.length <= 1 && section) {
        const related = (name: string, text: string) => {
          const href = indexOfCase + '&vista=' + name
          if (!used.has(href)) document(text, find(href))
        }
        const deadlines = /\bplazos?\b/.test(current)
          ? 'otros plazos'
          : 'plazos'
        related('plazos', '¿Qué ' + deadlines + ' difieren en ' + place + '?')
        related('cierres', '¿Cómo se registraron los cierres en ' + place + '?')
        related('terreno', '¿Qué diferencias hay en el pH?')
        related('plan', '¿Qué exigía el plan de monitoreo?')
        related('fuentes', '¿Qué fuentes se cotejaron?')
        related('analisis', '¿Qué diferencias se encontraron en ' + place + '?')
        related('unidad', '¿Qué unidad cambia entre documentos?')
      }
      const records = index
        .map((r) => r.entry)
        .filter((e) => e.href.startsWith(record) && !used.has(e.href))
      const score = (e: Entry) =>
        [...words(e.title + ' ' + e.meta)].filter((t) => terms.has(t)).length
      if (first?.href.startsWith(record))
        for (const e of records.toSorted((a, b) => score(b) - score(a)))
          document(e.title, e)
      for (const id of [
        'registro-agua',
        'drenaje-acido',
        'drenes-las-tortolas',
        'pozos-monitoreo',
      ]) {
        const e = find(record + id)
        if (e && !used.has(e.href)) document(e.title, e)
      }
    }
    if (
      first?.href === '/mediciones?estudio=red' ||
      first?.href === '/zona' ||
      /\b(?:llave|potable|beber|comuna)\b/.test(normalize(context))
    )
      publicWater()
    if (first?.href === '/mediciones?estudio=anam') {
      const e = find(record + 'riego-sulfatos')
      if (e) document(e.title, e)
      const gate = index.find(
        (r) => r.entry.measure?.area === 'riego' && !!r.entry.measure.reference,
      )?.entry
      if (gate?.measure)
        explain(gate, '¿Qué se midió en ' + gate.measure.site + '?')
    }
    if (first?.excerpt) origin(first)
    const river = first?.meta.split(' · ').find((x) => x.startsWith('Río '))
    if (items.size < 4 && result.mode !== 'fuera') {
      const documents = index.filter(
        (r) =>
          !used.has(r.entry.href) &&
          (!river || r.entry.meta.split(' · ').includes(river)) &&
          (!first?.document || r.entry.document !== first.document) &&
          r.entry.excerpt &&
          r.entry.day &&
          !r.entry.measure &&
          (r.entry.group === 'noticias' || r.entry.group === 'cronologia'),
      )
      const matches = documents
        .map((r) => ({
          e: r.entry,
          n: [...terms].filter((t) => r.visible.includes(' ' + t + ' ')).length,
        }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n)
      // Una noticia sobre la faena no equivale a los archivos de trabajo.
      // Nombrar el tema solo si también aparece en el titular de destino.
      const shared =
        ' ' +
        normalize(
          [question, result.query, ...result.options.map((e) => e.title)].join(
            ' ',
          ),
        ) +
        ' '
      for (const { e } of matches) {
        if (!e.day || e.day === first?.day) continue
        const names = e.title.match(
          /(?:[A-ZÁÉÍÓÚÑ][\p{L}-]+ ){1,3}[A-ZÁÉÍÓÚÑ][\p{L}-]+/gu,
        )
        const name = names?.find((s) =>
          shared.includes(' ' + normalize(s) + ' '),
        )
        if (name) {
          const subject = name.replace(/^(La|El) /, (word) =>
            word.toLowerCase(),
          )
          document(
            '¿Qué se informó sobre ' + subject + ' el ' + dayLabel(e.day) + '?',
            e,
          )
        }
        if (items.size >= 3) break
      }
      if (river)
        summary('¿Qué hay de nuevo en el ' + river + '?', '', normalize(river))
      if (first?.day) summary('¿Qué más se informó ese día?', first.day)
      for (const { e } of matches.slice(0, 6))
        if (e.day) document('¿Qué pasó el ' + dayLabel(e.day) + '?', e)
    }
  }
  if (items.size < 4) {
    const prior = past.at(-1)?.answer?.options[0]
    if (
      !first &&
      prior?.measure &&
      result.mode !== 'seguridad' &&
      result.mode !== 'fuera'
    ) {
      explain(prior, '¿Qué significa la última medición que vimos?')
      origin(prior)
    }
    summary('¿Qué es lo último que se sabe?')
    add('¿Dónde encuentro los certificados?', topic('certificados'))
    add('¿Cómo veo el agua de mi comuna?', topic('mi comuna'))
    add('¿Cómo puedo aportar un estudio?', topic('aportar estudio'))
  }
  return [...items.values()]
    .sort(
      (a, b) =>
        Number(recent.has(normalize(a.text))) -
        Number(recent.has(normalize(b.text))),
    )
    .slice(0, 3)
}

export function suggestions(
  index: Index,
  question: string,
  result: Plan,
  past: Turn[],
): string[] {
  return choices(index, question, result, past).map((s) => s.text)
}

export function suggestedIntent(index: Index, question: string, past: Turn[]) {
  const last = past.at(-1)
  if (!last?.answer) return
  return choices(index, last.question, last.answer, past.slice(0, -1)).find(
    (item) => item.text === question,
  )?.intent
}
