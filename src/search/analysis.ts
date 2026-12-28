import type { Entry } from './model'

type Kind = 'change' | 'period' | 'sites'
type Reference = NonNullable<NonNullable<Entry['measure']>['reference']>

const calendar = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const number = new Intl.NumberFormat('es-CL', { maximumSignificantDigits: 12 })
const percent = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 })
const date = (day: string) => calendar.format(new Date(day)).replaceAll('.', '')
const hour = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/

// Una réplica de laboratorio o dos informes de la misma toma no marcan
// una evolución. Si falta la hora no se usa el orden de la planilla.
export function orderedTimes(later?: string, earlier?: string) {
  return (
    !!later &&
    !!earlier &&
    hour.test(later) &&
    hour.test(earlier) &&
    later.padEnd(8, ':00') > earlier.padEnd(8, ':00')
  )
}

// La fecha ya corresponde a Chile. El texto original solo sirve para conservar
// un signo «<» o «>». Nunca convertir el umbral publicado en una concentración.
function reading(entry: Entry) {
  const { measure, day } = entry
  if (
    !measure ||
    !day ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return
  const parameter = measure.parameter ?? entry.title.split(' · ')[0]
  const site = measure.site ?? entry.title.split(' · ').slice(1).join(' · ')
  if (!site || !parameter || !measure.series) return
  const raw = entry.detail?.split(' · ')[0].trim()
  const bound = raw && /^[<>≤≥]/.test(raw) ? raw : ''
  const ref = measure.reference
  const reference =
    ref?.use &&
    Number.isFinite(ref.max) &&
    (ref.min === undefined || (Number.isFinite(ref.min) && ref.min <= ref.max))
      ? ref
      : undefined
  return {
    ...measure,
    site,
    parameter,
    day,
    bound,
    reference,
    value: !bound && Number.isFinite(measure.value) ? measure.value : null,
    kind: reference?.preliminary ? 'preliminary' : (measure.kind ?? 'sample'),
    unit: measure.unit === 'sin unidad' ? '' : measure.unit,
    ph: /^ph\b/i.test(parameter),
    // Las fichas regionales pueden incluir el laboratorio entre parámetro y lugar.
    label: entry.title.endsWith(' · ' + site)
      ? entry.title.slice(0, -site.length - 3)
      : parameter,
  }
}

type Reading = NonNullable<ReturnType<typeof reading>>

function quantity(r: Reading, value: number, difference = false) {
  const unit =
    difference && r.ph
      ? value === 1
        ? 'unidad de pH'
        : 'unidades de pH'
      : difference && r.unit === '%'
        ? value === 1
          ? 'punto porcentual'
          : 'puntos porcentuales'
        : r.unit
  return [number.format(value), unit].filter(Boolean).join(' ')
}

function benchmark(r: Reading, ref: Reference) {
  const range = ref.min === undefined ? '' : number.format(ref.min) + ' a '
  return (
    (range ? 'rango' : 'límite') +
    ' de ' +
    ref.use +
    ' (' +
    range +
    quantity(r, ref.max) +
    ')'
  )
}

function position(value: number, ref: Reference) {
  if (value > ref.max) return 'por encima'
  if (value < (ref.min ?? ref.max)) return 'por debajo'
  return ref.min === undefined ? 'en el límite' : 'dentro'
}

function distance(r: Reading, value: number, ref: Reference) {
  const guide = benchmark(r, ref)
  const { min, max } = ref
  if (min !== undefined && value >= min && value <= max) {
    const low = value - min <= max - value
    const gap = low ? value - min : max - value
    const edge = low ? 'mínimo' : 'máximo'
    return !gap
      ? 'justo en el ' + edge + ' del ' + guide
      : 'dentro del ' + guide + ', a ' + quantity(r, gap, true) + ' del ' + edge
  }
  if (value === max) return 'justo en el ' + guide
  const high = value > max
  const gap = high ? value - max : (min ?? max) - value
  return quantity(r, gap, true) + (high ? ' sobre el ' : ' bajo el ') + guide
}

function scope(r: Reading) {
  if (r.area === 'captacion')
    return 'Es agua cruda, antes del tratamiento. Esta medición no describe el agua de la llave.'
  if (r.area === 'potable')
    return 'La medición solo describe ese punto de la red en esa fecha.'
  if (r.reference?.use.startsWith('riego'))
    return 'La referencia de riego no evalúa el consumo humano.'
  return 'Una medición aislada no acredita la seguridad del agua.'
}

const unconfirmed =
  'La fuente no confirma la fracción medida. Se necesita saber si corresponde al total o a la parte disuelta.'

function subject(r: Reading) {
  return r.kind === 'daily'
    ? 'El máximo diario'
    : r.kind === 'preliminary'
      ? 'El resultado preliminar'
      : 'El valor'
}

// Si preguntan «¿es mucho?», indicar la proporción y el uso sin interpretar
// esa proporción como probabilidad de daño. No hay razón de escala para el pH.
function scale(r: Reading, value: number, ref: Reference) {
  if (
    ref.min !== undefined ||
    ref.max <= 0 ||
    value < 0 ||
    r.ph ||
    !r.unit ||
    /%|°/.test(r.unit)
  )
    return ''
  if (value === ref.max) return 'justo en el ' + benchmark(r, ref)
  if (value < ref.max) return distance(r, value, ref)
  const ratio = value / ref.max
  if (!Number.isFinite(ratio) || ratio < 1.01) return ''
  const rounded = Math.round(ratio * 100) / 100
  const approx = Math.abs(rounded - ratio) > 1e-10 ? 'aproximadamente ' : ''
  return approx + percent.format(ratio) + ' veces el ' + benchmark(r, ref)
}

export function explainReading(entry: Entry, magnitude = false): string {
  const r = reading(entry)
  if (!r) return 'Elige una medición con lugar y fecha para ver su referencia.'
  const heading = r.parameter + ' en ' + r.site + ' (' + date(r.day) + '). '
  const amount = r.value === null ? r.bound : quantity(r, r.value)
  const result = amount ? subject(r) + ' fue de ' + amount : ''
  if (r.uncertain) return heading + (result && result + '. ') + unconfirmed
  if (r.value === null) {
    const guide = r.reference
      ? ' al ' + benchmark(r, r.reference)
      : ' a la referencia'
    return (
      heading +
      (result && result + '. ') +
      'Falta un valor exacto para calcular la distancia' +
      guide +
      '.'
    )
  }
  const verdict = r.reference
    ? ', ' +
      ((magnitude && scale(r, r.value, r.reference)) ||
        distance(r, r.value, r.reference))
    : '. Esta ficha no incluye un límite comparable'
  return heading + result + verdict + '. ' + scope(r)
}

// Las series del explorador y de los ríos regionales identifican el punto
// en la segunda posición. Conservar el estudio, la fracción y el laboratorio.
function sameSource(a: Reading, b: Reading) {
  const [study, site, ...fields] = a.series.split('|')
  const [other, second, ...rest] = b.series.split('|')
  return (
    study &&
    study === other &&
    site &&
    second &&
    site !== second &&
    fields.length &&
    fields.join('|') === rest.join('|') &&
    a.label === b.label
  )
}

function sameReference(a?: Reference, b?: Reference) {
  return (
    a &&
    b &&
    a.use === b.use &&
    a.max === b.max &&
    a.min === b.min &&
    !!a.preliminary === !!b.preliminary
  )
}

function referenceChange(rows: Reading[], sites: boolean) {
  const a = rows[0],
    b = rows.at(-1)!
  const ref = a.reference
  if (!ref && rows.every((r) => !r.reference))
    return ' No hay un límite comparable en estas fichas.'
  if (!ref || !rows.every((r) => sameReference(ref, r.reference)))
    return ' Las fichas no comparten una misma referencia de uso.'
  const guide = benchmark(a, ref)
  if (rows.length > 2) {
    const outside = rows.filter(
      (r) =>
        r.value! > ref.max || (ref.min !== undefined && r.value! < ref.min),
    ).length
    if (!outside)
      return (
        ' Ninguna de las ' +
        number.format(rows.length) +
        ' mediciones ' +
        (ref.min === undefined ? 'superó el ' : 'quedó fuera del ') +
        guide +
        '.'
      )
    const count =
      number.format(outside) +
      ' de ' +
      number.format(rows.length) +
      ' mediciones'
    if (ref.min !== undefined)
      return (
        ' ' +
        count +
        (outside === 1 ? ' quedó' : ' quedaron') +
        ' fuera del ' +
        guide +
        '.'
      )
    return ' Se superó el ' + guide + ' en ' + count + '.'
  }
  const current = position(a.value!, ref),
    before = position(b.value!, ref)
  const relation =
    {
      'por encima': 'sobre el ',
      'por debajo': 'bajo el ',
      'en el límite': 'justo en el ',
      dentro: 'dentro del ',
    }[before] + guide
  if (current === before) return ' Ambos valores quedaron ' + relation + '.'
  if (sites)
    return (
      ' En ' +
      b.site +
      ' quedó ' +
      relation +
      ' y en ' +
      a.site +
      ', ' +
      current +
      '.'
    )
  return ' La primera quedó ' + relation + ' y la última, ' + current + '.'
}

function relative(r: Reading, first: number, last: number) {
  if (first <= 0 || last < 0 || r.ph || !r.unit || /%|°/.test(r.unit)) return ''
  const ratio = Math.abs((last - first) / first) * 100
  if (!Number.isFinite(ratio)) return ''
  const text =
    ratio < 0.01
      ? 'menos de 0,01'
      : ratio < 100 && ratio >= 99.995
        ? 'casi 100'
        : percent.format(ratio)
  return ' (' + text + ' %)'
}

// Las filas vienen de la más reciente a la más antigua. Comprobar los pasos
// intermedios antes de resumir un período por sus dos extremos.
function trajectory(rows: Reading[], values: number[]) {
  let high = 0,
    low = 0,
    rose = false,
    fell = false
  for (let i = 1; i < values.length; i++) {
    if (values[i] > values[high]) high = i
    if (values[i] < values[low]) low = i
    if (values[i - 1] > values[i]) rose = true
    if (values[i - 1] < values[i]) fell = true
  }
  const mixed = rose && fell
  if (values.length === 2)
    return { mixed, text: ' Dos mediciones no establecen una tendencia.' }
  if (!mixed) return { mixed, text: '' }
  const interior = (i: number) => i !== 0 && values[i] !== values.at(-1)
  const peak = interior(high) ? high : interior(low) ? low : undefined
  let text = ' Hubo subidas y bajadas.'
  if (peak !== undefined) {
    text +=
      (peak === high ? ' El máximo' : ' El mínimo') +
      ' fue de ' +
      quantity(rows[peak], values[peak]) +
      ' el ' +
      date(rows[peak].day) +
      '.'
  }
  return { mixed, text }
}

export function explainComparison(
  rows: Entry[],
  kind: Kind,
  brief = false,
): string {
  const sites = kind === 'sites'
  if (kind === 'change' && rows.length === 1)
    return 'No hay una toma anterior publicada en esta serie.'
  if (rows.length < 2 || (kind !== 'period' && rows.length !== 2))
    return sites
      ? 'Elige dos lugares con datos del mismo día.'
      : 'Se necesitan al menos dos mediciones de la misma serie.'
  const points = rows.map(reading)
  if (!points.every((p) => p !== undefined))
    return 'Faltan mediciones con fecha para comparar.'
  const a = points[0],
    b = points.at(-1)!
  if (sites && a.day !== b.day)
    return 'Las fechas son distintas. Elige un día con registros en ambos lugares.'
  if (points.some((p) => p.uncertain)) return unconfirmed
  if (points.some((p) => p.parameter !== a.parameter || p.unit !== a.unit))
    return 'Elige el mismo parámetro, fracción y unidad para comparar.'
  if (points.some((p) => p.kind !== a.kind || p.area !== a.area))
    return 'Elige el mismo tipo de agua y medición. Las tomas puntuales, los máximos diarios y los resultados preliminares se comparan por separado.'
  if (sites) {
    if (a.site === b.site)
      return 'Elige dos lugares distintos del mismo estudio.'
    if (!sameSource(a, b))
      return 'Elige dos lugares del mismo estudio, con la misma fracción y laboratorio.'
  } else if (
    points.some(
      (p, i) =>
        p.series !== a.series ||
        p.label !== a.label ||
        p.site !== a.site ||
        (i > 0 && p.day > points[i - 1].day),
    )
  ) {
    return 'Elige una sola serie del mismo lugar y ordénala desde la fecha más reciente.'
  }
  if (
    !sites &&
    points.some(
      (p, i) =>
        i > 0 &&
        p.day === points[i - 1].day &&
        !orderedTimes(points[i - 1].time, p.time),
    )
  )
    return 'Hay resultados del mismo día sin horas distintas y confirmadas. No puedo establecer cuál fue primero para calcular un cambio.'
  const values = points.map((p) => p.value)
  if (!values.every((v) => v !== null)) {
    const missing = values.filter((v) => v === null).length
    const bound = points.find((p) => p.bound)?.bound
    return (
      'Falta un valor exacto para comparar.' +
      (kind === 'period'
        ? ' Hay datos incompletos en ' +
          number.format(missing) +
          ' de ' +
          number.format(values.length) +
          ' mediciones.'
        : '') +
      (bound
        ? ' «' + bound + '» solo indica un límite para ese resultado.'
        : '')
    )
  }
  const latest = values[0],
    first = values.at(-1)!
  const gap = quantity(a, Math.abs(latest - first), true)
  const guide = referenceChange(points, sites)
  if (sites) {
    const high = latest > first ? a : b,
      low = high === a ? b : a
    const item = subject(a)
    const lead = a.parameter + ' (' + date(a.day) + '). '
    const result =
      latest === first
        ? item +
          ' fue de ' +
          quantity(a, first) +
          ' en ' +
          a.site +
          ' y ' +
          b.site +
          '.'
        : 'En ' +
          high.site +
          ' ' +
          item.toLowerCase() +
          ' fue ' +
          gap +
          ' mayor que en ' +
          low.site +
          ' (' +
          number.format(high.value!) +
          ' frente a ' +
          quantity(a, low.value!) +
          ').'
    const timing =
      a.time && b.time && a.time !== b.time
        ? ' Las tomas se hicieron a horas distintas.'
        : ' La comparación solo describe ese día.'
    return lead + result + guide + timing
  }
  const start =
    values.length > 2 && a.day.slice(0, 7) === b.day.slice(0, 7)
      ? Number(b.day.slice(-2))
      : date(b.day)
  const period =
    a.day === b.day
      ? date(a.day) + ', de ' + b.time + ' a ' + a.time
      : 'del ' + start + ' al ' + date(a.day)
  const heading = a.parameter + ' en ' + a.site + ' (' + period + '). '
  const { mixed, text } = trajectory(points, values)
  if (brief && values.length > 2) {
    const end =
      latest === first
        ? 'igual que'
        : latest > first
          ? 'más alto que'
          : 'más bajo que'
    const summary = subject(a) + ' terminó ' + end + ' al inicio.'
    const caution = mixed
      ? ' No fue una ' + (latest > first ? 'subida' : 'baja') + ' sostenida.'
      : ''
    return (
      heading +
      summary +
      (mixed && latest !== first ? caution : text) +
      guide +
      ' Estos datos por sí solos no explican la causa.'
    )
  }
  const lead =
    values.length > 2
      ? 'Entre la primera y la última medición, ' + subject(a).toLowerCase()
      : subject(a)
  const change =
    first === latest
      ? (mixed
          ? 'La primera y la última medición coincidieron en '
          : subject(a) + ' se mantuvo en ') + quantity(a, first)
      : lead +
        (latest > first ? ' subió ' : ' bajó ') +
        gap +
        relative(a, first, latest) +
        ', de ' +
        number.format(first) +
        ' a ' +
        quantity(a, latest)
  return heading + change + '.' + text + guide
}
