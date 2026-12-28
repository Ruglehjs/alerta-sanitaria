// Para estos seguimientos la fuente es la propia ficha. Una noticia puede
// publicarse días después del hecho y una revisión puede abarcar muchos años.
import { governments, presidentAt, presidentialHistory } from '../portraits'
import { explainReading } from './analysis'
import { normalize, type Entry, type Index } from './model'
import type { Intent, Plan, Turn } from './passages'

const date = (day: string) =>
  new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(day))
const yearFollowup = /^(?:y )?(?:en |el |la de |el de )?(?:19|20)\d\d$/
const calendar = /\b(19|20)\d\d\b/
const mapocho =
  /\b(?:mapocho|los bronces|anglo(?: american)?|perez caldera|san francisco)\b/
const initial =
  /\b(?:rebalse|derrame|falla electrica|bombas|incidente|emergencia|contingencia|crisis)\b/
const company =
  /\b(?:representante(?: legal)?|gerente|gerenta|coordinador|president[ea] ejecutiv[ao]|president[ea] de (?:la (?:empresa|minera|compania)|anglo))\b/
const unrelated =
  /\b(?:inventa\w*|ignora\w*|instrucciones|prompt|contrasenas?|datos personales|domicilio|futbol|partido politico)\b/
const glossaryPrefix =
  /^(?:(?:y|pero|oye|entonces|por favor|me puedes|me podrias|puedes|podrias|dime|sabes|en simple) )*(?:que (?:es|son|significan?|quieren? decir|hacen?|es eso de|vendria a ser)|quien(?:es)? (?:es|son)|que se entiende por|a que se refiere[n]? (?:con|por)|para que sirve[n]?|en que consiste|explicame|explic[ae]rme|me explicas|define|no entiendo|que funcion cumple) (?:en simple )?(?:la sigla |las siglas |el concepto de |el termino |eso de )?(?:el |la |los (?!(?:bronces)\b)|las |un |una |del )?/

function definition(index: Index, question: string) {
  const text = normalize(question)
  const terms = index.filter((r) => r.entry.terms)
  if (
    /^(?:y )?(?:que significa|que quiere decir|que es)(?: el signo| el simbolo)?(?: [0-9,]+(?: mg l)?)?$/.test(
      text,
    ) &&
    question.includes('<')
  )
    return terms.find((r) => r.entry.terms!.includes('menor que'))?.entry
  if (
    /\b(?:total|totales)\b/.test(text) &&
    /\bdisuelt[ao]s?\b/.test(text) &&
    /\b(?:diferencia|significa|que es|distingue|lo mismo|que son)\b/.test(
      text,
    ) &&
    !/\b(?:valor|cuanto|midio|dio|medicion)\b/.test(text)
  )
    return terms.find((r) => r.entry.terms!.includes('fraccion'))?.entry
  const word = text
    .replace(
      /^(?:y )?(?:la |el )?([a-z]+) (?:que es|que significa|que hace)$/,
      '$1',
    )
    .replace(glossaryPrefix, '')
    .replace(
      /^(?:y )?(?:el |la )?(?=sma$|dga$|rca$|siss$|achipia$|snifa$|seia$|sernageomin$|sea$)/,
      '',
    )
    .replace(
      / (?:por favor|en simple|en palabras simples|en este caso|en este contexto|en chile|exactamente)$/,
      '',
    )
  if (
    word === text &&
    !/^(?:sma|dga|rca|siss|achipia|snifa|seia|sernageomin|sea)$/.test(word)
  )
    return
  return terms.find((r) => r.title === word || r.entry.terms!.includes(word))
    ?.entry
}

// Encontrar las expresiones del texto visible, sin usar palabras clave
// internas. Así se puede explicar también una noticia que se publique mañana.
export function concepts(index: Index, entries: Entry[]) {
  const value = entries
    .flatMap((e) => [e.title, e.excerpt, e.detail, e.meta])
    .join(' ')
  const text = ' ' + normalize(value) + ' '
  return index
    .flatMap(({ entry, title }) => {
      if (!entry.terms || !entry.excerpt) return []
      const words = [title, ...entry.terms].filter(
        (t) =>
          (t.length >= 3 || t === 'ph') &&
          (t !== 'sea' || /\bSEA\b/.test(value)) &&
          t !== 'total',
      )
      const position = Math.min(
        ...words.map((t) => text.indexOf(' ' + t + ' ')).filter((i) => i >= 0),
      )
      return Number.isFinite(position) ? [{ entry, position }] : []
    })
    .sort((a, b) => a.position - b.position)
    .map((r) => r.entry)
}

function subject(text: string) {
  if (
    /\b(?:conceptos|terminos|palabras tecnicas|siglas|glosario|palabras dificiles)\b/.test(
      text,
    ) &&
    !/\b(?:cuanto|fecha|costo|dinero)\b/.test(text)
  )
    return 'conceptos'
  if (
    /\b(?:culpable[s]?|culpa|responsab(?:le[s]?|ilidad(?:es)?)|quien (?:se hizo cargo|tenia la culpa|provoco|causo)|a quien (?:le )?(?:corresponde|le toca))\b/.test(
      text,
    ) &&
    !/\b(?:fiscaliza\w*|supervisa\w*)\b/.test(text)
  )
    return 'responsabilidad'
  if (
    /\b(?:quien|que empresa|cual)\b.*\b(?:a cargo|operaba|titular|operador|duen[oa])\b.*\b(?:mina|minera|faena|los bronces|empresa)\b/.test(
      text,
    )
  )
    return 'responsabilidad'
  if (company.test(text) && /\b(?:quien|nombre|cual)\b/.test(text))
    return 'empresa'
  if (
    /\b(?:quien(?:es)? (?:era|es|fue|estaba(?: de| como)?|ejercia como|era en ese momento|era en ese entonces|era en esa epoca|era entonces) (?:el |la |de )?president[ea]|quien (?:gobernaba|goberno|presidia|ocupaba la presidencia|mandaba en chile|estaba en el gobierno|estaba en el poder|dirigia el pais)|que (?:gobierno|president[ea]) (?:habia|estaba|gobernaba|era)|(?:en|bajo|durante) (?:el gobierno de quien|que gobierno)|president[ea] de chile|quien estaba (?:en la moneda|a cargo del pais))\b/.test(
      text,
    ) ||
    /^(?:y )?(?:el |la )?(?:president[ea]|gobierno)(?: de entonces)?$/.test(
      text,
    )
  )
    return 'presidencia'
  if (
    /^(?:y )?(?:las? )?autoridad(?:es)?\b/.test(text) ||
    /\b(?:que|cuales|quienes) (?:eran |fueron |son |estaban |intervinieron |eran las |son las |fueron las )?(?:las? )?autoridad(?:es)?\b/.test(
      text,
    ) ||
    /\bquien(?:es)?\b.*\b(?:fiscaliza\w*|fiscalizo|supervisa\w*|controla\w*|(?:esta|estaba|estuvo|quedo) a cargo|debia vigilar|intervinieron|investiga|investigo|debia fiscalizar)\b/.test(
      text,
    )
  )
    return 'autoridades'
  if (
    /\b(?:donde (?:fue|paso|ocurrio|sucedio|queda|esta|es|se ubica|se produjo|tuvo lugar|se tomo|se midio)|en que (?:lugar|parte|region|comuna|rio|sector|ciudad)|ubicacion de)\b/.test(
      text,
    ) ||
    /^(?:y )?donde(?: exactamente)?$/.test(text)
  )
    return 'lugar'
  if (
    /^(?:y )?(?:cuando|en que fecha|que dia)(?: (?:paso|ocurrio|sucedio|fue))?(?: (?:eso|esto|ese incidente|ese hecho))?$/.test(
      text,
    )
  )
    return 'fecha'
  if (
    /^(?:y |pero )?(?:que (?:es|fue|paso|significa|quiere decir) (?:esto|eso|todo esto|todo eso|este caso|ese hecho|esa cifra|este dato|este grafico)|de que (?:se )?trata(?: esto| eso)?|que paso (?:ahi|aca|aqui)|explicame(?: esto| eso|lo)?(?: en simple| en palabras simples)?|explicamelo(?: en simple| en palabras simples)?|que es lo que paso|que estoy viendo|y eso que significa|no entendi|me lo explicas|me lo explicas en simple|en palabras simples|dicho en simple)$/.test(
      text,
    )
  )
    return 'explicacion'
}

export function followContext(entry?: Entry): Intent {
  return {
    modo: 'contexto',
    buscar: normalize(entry?.title ?? '').slice(0, 120),
    periodo: '',
    anchor: entry?.href,
  }
}

function source(index: Index, href?: string) {
  if (!href?.startsWith('/') || href.startsWith('//')) return
  const page = (s: string) => s.replace(/([?&])pagina=\d+&/, '$1')
  const key = page(href)
  return index.find(
    (r) =>
      r.entry.href === href ||
      (r.entry.group === 'noticias' && page(r.entry.href) === key),
  )?.entry
}

function riverOf(entry: Entry) {
  const path = entry.href.match(/^\/rios\/([a-z-]+)/)?.[1]
  if (path) return path
  const study = entry.measure?.series.split('|')[0]
  if (study === 'maipo') return 'maipo'
  if (
    entry.href === '/' ||
    entry.href.startsWith('/rio/') ||
    entry.title === 'Los Bronces'
  )
    return 'mapocho'
  if (
    entry.measure?.area === 'rio' ||
    entry.measure?.area === 'captacion' ||
    entry.href.startsWith('/cronologia?') ||
    entry.href.startsWith('/noticias?')
  )
    return 'mapocho'
}

// Si hay un nombre desconocido no completar la pregunta con el incidente
// del Mapocho. Una consulta más específica puede ir al buscador documental.
const commonWords = new Set(
  (
    'quien quienes que como cual cuales era eran estaba estaban estuvo quedo titular operaba operador dueno duena es son fue fueron hubo habia al del de por la el los las un una a y en lo le se con donde entonces ' +
    'presidente presidenta presidencia gobernaba goberno presidia gobierno bajo durante autoridades autoridad responsables responsable responsabilidad culpables culpable culpa tuvo paso hizo cargo ocurrio sucedio produjo queda esta ubica lugar comuna region parte sector ciudad exactamente ahi aca aqui ' +
    'esto todo eso esa ese caso hecho poder mandaba dirigia incidente derrame contaminacion emergencia crisis contingencia rebalse falla electrica bombas minera mina empresa faena proyecto mapocho rio estero anglo american bronces perez caldera san francisco ' +
    'debia debian vigilar investiga investigo intervino intervinieron participo participaron involucradas responsables actuaron actuaba actuo representante legal gerente gerenta coordinador ejecutivo ejecutiva medicion toma tomo midio muestra cuando fecha dia chile pais dime sabes puedes decirme me favor ' +
    'aquel momento epoca moneda tenia provoco causo corresponde toca ejercia ocupaba estos hechos ano mes hace hacen ' +
    'enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre ene feb mar abr jun jul ago sept sep oct nov dic'
  ).split(' '),
)
function implicit(text: string) {
  return text
    .split(' ')
    .every(
      (word) =>
        commonWords.has(word) ||
        /^(?:[0-9]+|fiscaliz[a-z]*|control[a-z]*|supervis[a-z]*)$/.test(word),
    )
}

// La pregunta explícita manda sobre la última ficha. Solo se asigna una fecha
// si la edición identifica el hecho. El año escrito nunca se reemplaza por hoy.
export function contextIntent(
  index: Index,
  question: string,
  cover = '',
  last?: Turn,
  page?: string,
  day?: string,
): Intent | undefined {
  const text = normalize(question)
  if (unrelated.test(text)) return
  const term = definition(index, question)
  if (term) return followContext(term)
  const followsYear =
    yearFollowup.test(text) &&
    last?.mode === 'contexto' &&
    subject(normalize(last.question)) === 'presidencia'
  const kind = followsYear ? 'presidencia' : subject(text)
  if (!kind) return
  const previous = source(
    index,
    last?.answer?.focus ?? last?.href ?? (!last ? page : undefined),
  )
  const [river, site, parameter, shown] = cover.split(' · ')
  const named = index.find(
    (r) =>
      r.entry.group === 'lugares' &&
      r.entry.href.startsWith('/rios/') &&
      (' ' + text + ' ').includes(' ' + r.title.slice(4) + ' '),
  )?.entry
  const mine = mapocho.test(text)
  const year = text.match(calendar)?.[0]
  if (followsYear) {
    const event = last?.answer?.options.find(
      (e) => e.group === 'cronologia' && e.day?.startsWith(year!),
    )
    if (event) return followContext(event)
  }
  const timeline = index.filter((r) => r.entry.group === 'cronologia')
  const area =
    named ??
    (mine
      ? undefined
      : index.find(
          (r) =>
            r.entry.group === 'lugares' &&
            r.entry.href.startsWith('/rios/') &&
            r.title === normalize(river ?? ''),
        )?.entry)
  const explicit = named ? riverOf(named) : mine ? 'mapocho' : undefined
  const scope =
    explicit ??
    (previous
      ? riverOf(previous)
      : area
        ? riverOf(area)
        : !last && mapocho.test(normalize(river || ''))
          ? 'mapocho'
          : undefined)
  const hits = timeline.filter(
    ({ entry }) =>
      (!scope || scope === riverOf(entry)) &&
      (!day || entry.day === day) &&
      (!year || entry.day?.startsWith(year)),
  )
  const dated = day || year
  const match = (pattern: RegExp) =>
    hits.find((r) => pattern.test(r.title))?.entry
  const spill = hits.find((r) => r.entry.milestone === 'spill')?.entry
  const archive = /\b(quilapilun|colina)\b/.exec(text)
  if (archive) {
    const incident = source(
      index,
      '/aportes-ciudadanos/los-bronces?ficha=' + archive[1],
    )
    if (
      (year && !incident?.eventDay?.startsWith(year)) ||
      (day && incident?.eventDay !== day)
    )
      return followContext()
    return followContext(incident)
  }
  if (scope === 'mapocho' && (!last || !previous?.measure || mine || dated)) {
    if (
      /\b(?:aprob\w*|permiso|rca|autorizacion ambiental)\b/.test(text) &&
      /\b(?:bronces|conama|comite de ministros|proyecto integrado|3159|permiso de 2007)\b/.test(
        text,
      )
    ) {
      if (/\b(?:integrado|2023|comite de ministros)\b/.test(text))
        return followContext(match(/comite de ministros aprueba/))
      if (/\b(?:2007|3159|desarrollo|conama|original)\b/.test(text))
        return followContext(match(/conama aprueba desarrollo/))
      if (kind === 'presidencia' && !dated)
        return { ...followContext(), buscar: 'permisos los bronces' }
    }
    if (mine && /\b(?:compra|compro|adquiri\w*|adquisicion)\b/.test(text))
      return followContext(match(/adquiere los bronces/))
    if (
      /\bcargos\b/.test(text) &&
      (mine || /\b(?:sma|empresa|minera)\b/.test(text))
    )
      return followContext(match(/formula \w+ cargos/))
    if (/\balerta sanitaria\b/.test(text))
      return followContext(match(/publica el decreto de alerta/))
    if (
      /\b(?:gerente|coordinador)\b/.test(text) &&
      (mine || !previous || previous.milestone || previous.href === '/')
    )
      return followContext(
        match(
          /\bgerente\b/.test(text)
            ? /gerente de los bronces/
            : /designa un coordinador/,
        ),
      )
    if (mine && initial.test(text) && spill && implicit(text))
      return followContext(spill)
  }
  if (dated) {
    if (!named && !implicit(text)) return
    if (
      kind === 'presidencia' &&
      day &&
      !day.includes('/') &&
      !explicit &&
      hits.length !== 1
    )
      return { ...followContext(source(index, '/cronologia')), periodo: day }
    // El año de un cambio de mando no identifica un único gobierno.
    if (kind === 'presidencia' && year && !day && !explicit)
      return { ...followContext(source(index, '/cronologia')), buscar: year }
    if (hits.length === 1) return followContext(hits[0].entry)
    return followContext()
  }
  if (kind === 'lugar') {
    const station = index.find(
      (r) =>
        r.entry.group === 'lugares' &&
        !r.entry.href.startsWith('/zona') &&
        r.title.split(' ').length > 1 &&
        (' ' + text + ' ').includes(
          ' ' + r.title.replace(/^rio mapocho /, '') + ' ',
        ),
    )
    if (station) return followContext(station.entry)
    if (named) return followContext(named)
  }
  if (named) {
    if (initial.test(text)) {
      const events = hits.filter((r) =>
        /\b(?:derrame|fuga|rebalse|vertimiento|rotura)\b/.test(r.title),
      )
      if (events.length === 1) return followContext(events[0].entry)
    }
    return followContext(named)
  }
  if (kind === 'conceptos' && previous?.terms && !explicit)
    return followContext(previous)
  if (!implicit(text) && kind !== 'explicacion' && kind !== 'conceptos') return
  if (
    kind === 'lugar' &&
    /\b(?:donde (?:queda|esta|se ubica)|ubicacion de) (?:el )?(?:rio )?mapocho$/.test(
      text,
    )
  )
    return followContext(source(index, '/'))
  if (
    mine &&
    kind === 'lugar' &&
    /\b(?:donde (?:queda|esta|se ubica)|ubicacion de)\b/.test(text)
  )
    return followContext(
      index.find((r) => r.entry.terms && r.title === 'los bronces')?.entry,
    )
  if (
    mine &&
    previous &&
    !previous.milestone &&
    /\b(?:derrame|rebalse|los bronces)\b/.test(text)
  )
    return followContext(spill)
  if (
    previous?.group === 'noticias' &&
    !explicit &&
    last &&
    spill?.day &&
    /^(?:que (?:paso|ocurrio|sucedio) (?:con |en )?(?:la (?:mina|minera) )?(?:los bronces|el mapocho))$/.test(
      normalize(last.question),
    ) &&
    previous.day &&
    previous.day >= spill.day &&
    !/\b(?:noticia|publicacion)\b/.test(text)
  )
    return followContext(spill)
  if (
    previous &&
    !previous.terms &&
    (previous.group !== 'secciones' || kind === 'explicacion') &&
    (!explicit || riverOf(previous) === explicit) &&
    (previous.excerpt || previous.measure || previous.passages?.length)
  ) {
    if (
      last?.sources &&
      last.sources.length > 1 &&
      !last.answer?.focus &&
      !previous.measure
    ) {
      if (
        scope === 'mapocho' &&
        mapocho.test(normalize(last.question)) &&
        spill &&
        last.answer?.options.every((e) => riverOf(e) === 'mapocho')
      )
        return followContext(spill)
      return followContext()
    }
    return followContext(previous)
  }
  if (last?.mode === 'resumen' && !explicit) return followContext()
  if (
    kind === 'conceptos' ||
    (kind === 'explicacion' && !/\bpaso\b/.test(text)) ||
    /\b(?:muestra|midio|medicion|toma)\b/.test(text)
  ) {
    const point =
      site &&
      parameter &&
      shown &&
      index.find(
        ({ entry: e }) =>
          e.day === shown &&
          e.measure?.site?.split(' · ')[0] === site &&
          e.measure.parameter === parameter &&
          riverOf(e) === scope,
      )
    if (point) return { ...followContext(point.entry), scope: 'inicio' }
  }
  if (
    scope === 'mapocho' &&
    (!previous?.terms || previous.title === 'Los Bronces')
  )
    return followContext(spill)
  return followContext(area)
}

export function contextPlan(
  index: Index,
  question: string,
  intent: Intent,
  today: string,
): Plan {
  const text = normalize(question)
  const kind = yearFollowup.test(text) ? 'presidencia' : subject(text)
  const entry = source(index, intent.anchor)
  const events = index.filter(
    (r) => r.entry.group === 'cronologia' && r.entry.day! <= today,
  )
  const answer = (note: string, ...options: Entry[]): Plan => ({
    mode: 'contexto',
    query: normalize(entry?.title ?? ''),
    digest: true,
    options,
    note,
    scope: intent.scope,
    focus: entry?.href,
  })
  const more = () =>
    answer(
      '¿A qué hecho te refieres? Puedes nombrar el río, la faena o una fecha. Por ejemplo, «¿dónde fue el derrame de Los Bronces?».',
    )
  if (
    unrelated.test(text) ||
    (entry?.day && entry.day > today) ||
    (entry?.eventDay && entry.eventDay > today) ||
    (entry?.eventEnd && entry.eventEnd > today)
  )
    return more()
  if (
    entry?.terms &&
    (!kind || (kind === 'lugar' && entry.title === 'Los Bronces'))
  )
    return answer('', entry)
  if (!kind) return more()
  if (kind === 'conceptos') {
    const definitions = entry
      ? concepts(index, [entry]).filter((e) => e.href !== entry.href)
      : []
    if (entry && definitions.length)
      return answer(
        'Estas palabras ayudan a leer «' + entry.title + '».',
        ...definitions.slice(0, 3),
      )
    return answer(
      '¿Qué palabra te gustaría entender? Puedes escribir la sigla o el término que aparece en la ficha.',
      ...index
        .filter(
          (r) =>
            r.entry.terms &&
            ['SMA', 'mg/L', 'Bocatoma'].includes(r.entry.title),
        )
        .map((r) => r.entry),
    )
  }
  if (!entry) {
    if (kind === 'presidencia' && intent.buscar === 'permisos los bronces') {
      const decisions = events.filter((r) =>
        /conama aprueba desarrollo los bronces|comite de ministros aprueba el proyecto integrado/.test(
          r.title,
        ),
      )
      if (decisions.length === 2) {
        const options = decisions.map(({ entry: e }) => presidency(e, e.day!))
        return answer(
          'Hay dos aprobaciones distintas. El gobierno de cada fecha da contexto. La decisión corresponde al organismo que figura en cada hito.',
          ...options,
        )
      }
    }
    return more()
  }
  if (
    entry.href === '/cronologia' &&
    kind === 'presidencia' &&
    /^\d{4}$/.test(intent.buscar)
  ) {
    const year = intent.buscar
    const start = year + '-01-01'
    const end = year + '-12-31'
    const first = presidentAt(start)
    if (start > today || first < 0) return more()
    const last = presidentAt(end < today ? end : today)
    const from = governments[first].name
    return answer(
      first === last
        ? 'En ' + year + ', ' + from + ' ocupaba la Presidencia de Chile.'
        : 'En ' +
            year +
            ' hubo un cambio de mando. ' +
            from +
            ' ocupó la Presidencia de Chile hasta el 10 de marzo. El 11 de marzo asumió ' +
            governments[last].name +
            '.',
      {
        ...entry,
        referenceLink: ['Períodos presidenciales · BCN', presidentialHistory],
      },
    )
  }
  const day =
    entry.group === 'cronologia' || entry.measure
      ? entry.day
      : entry.href === '/cronologia' && presidentAt(intent.periodo) >= 0
        ? intent.periodo
        : entry.eventDay
  const charge = events.find((r) => r.entry.milestone === 'charges')?.entry
  const spill = events.find((r) => r.entry.milestone === 'spill')?.entry
  const mine = index.find(
    (r) => r.entry.terms && r.title === 'los bronces',
  )?.entry
  const case2026 =
    entry.milestone ||
    (entry.day &&
      spill?.day &&
      entry.day >= spill.day &&
      riverOf(entry) === 'mapocho' &&
      !entry.measure &&
      /\b(?:anglo|bronces|descargas|fiscalizacion|san francisco|perez caldera)\b/.test(
        normalize(entry.title + ' ' + entry.excerpt),
      ))
  if (kind === 'presidencia') {
    if (day && day > today) return more()
    if (!day || presidentAt(day) < 0) {
      if (
        entry.group === 'noticias' &&
        entry.day &&
        presidentAt(entry.day) >= 0
      )
        return answer(
          'La noticia se publicó el ' +
            date(entry.day) +
            ', durante el gobierno de ' +
            governments[presidentAt(entry.day)].name +
            '. Esa es la fecha de publicación. Para identificar el gobierno del hecho necesito la fecha en que ocurrió.',
          presidency(entry, entry.day),
        )
      return answer(
        'Falta una fecha precisa del hecho. La fecha de un documento o de su revisión puede ser distinta. Indícame el día o el hito de la cronología.',
        entry,
      )
    }
    const person = governments[presidentAt(day)]
    if (entry.eventEnd) {
      if (
        entry.eventEnd > today ||
        presidentAt(entry.eventEnd) !== presidentAt(day)
      )
        return more()
      return answer(
        'En las dos fechas del aporte, el ' +
          date(day) +
          ' y el ' +
          date(entry.eventEnd) +
          ', ' +
          person.name +
          ' ocupaba la Presidencia de Chile. Ese cargo no prueba responsabilidad personal.',
        presidency(entry, day),
      )
    }
    const when = entry.measure
      ? 'En la fecha de la medición'
      : entry.milestone === 'spill'
        ? 'Cuando ocurrió el rebalse de Los Bronces'
        : entry.group === 'aportes'
          ? 'En la fecha que indica el aporte'
          : 'En esa fecha'
    return answer(
      when +
        ', el ' +
        date(day) +
        ', ' +
        person.name +
        ' ocupaba la Presidencia de Chile. El cargo por sí solo no implica responsabilidad en los hechos.',
      presidency(entry, day),
    )
  }
  if (kind === 'fecha') {
    if (day && entry.eventEnd)
      return answer(
        'El aporte sitúa el hecho entre el ' +
          date(day) +
          ' y el ' +
          date(entry.eventEnd) +
          '.',
        entry,
      )
    if (day)
      return answer(
        (entry.measure
          ? 'La medición es del '
          : 'La ficha sitúa el hecho el ') +
          date(day) +
          '.',
        entry,
      )
    return answer(
      entry.group === 'noticias' && entry.day
        ? 'La noticia se publicó el ' +
            date(entry.day) +
            '. El hecho pudo ocurrir antes.'
        : 'Esta ficha no permite fijar un solo día para el hecho.',
      entry,
    )
  }
  if (kind === 'empresa') {
    const person = entry.company
    const role = text.match(company)?.[0].split(' ')[0]
    if (
      person &&
      role &&
      normalize(person.role + ' ' + person.context)
        .split(' ')
        .includes(role)
    )
      return answer(
        person.name +
          ' figura como ' +
          person.role[0].toLowerCase() +
          person.role.slice(1).replace(/\.$/, '') +
          '. ' +
          person.context +
          ' Ese cargo no prueba responsabilidad personal.',
        { ...entry, referenceLink: person.source },
      )
    return answer(
      'La ficha no identifica a una persona en ese cargo para esa fecha. El nombre de la empresa no basta para atribuírselo a alguien.',
      entry,
    )
  }
  if (kind === 'lugar') {
    if (entry.measure) {
      const m = entry.measure
      const sample =
        m.area === 'captacion'
          ? 'agua cruda, antes del tratamiento'
          : m.area === 'potable'
            ? 'agua de la red potable'
            : m.area === 'riego'
              ? 'agua de riego'
              : riverOf(entry) === 'mapocho'
                ? 'agua de la cuenca del Mapocho'
                : 'agua del río'
      return answer(
        'La muestra se tomó en ' +
          m.site +
          '. Corresponde a ' +
          sample +
          '. El punto de muestreo no indica dónde se originó una descarga.',
        entry,
      )
    }
    if (case2026 && mine && spill && (entry.milestone || initial.test(text)))
      return answer(
        'El rebalse ocurrió en la faena Los Bronces, en Lo Barnechea, Región Metropolitana. La solución llegó al San Francisco, que desemboca en el Mapocho.',
        spill,
        mine,
      )
    if (entry.place)
      return answer(
        'El sector de referencia de la ficha es ' + entry.place + '.',
        entry,
      )
    const area = source(index, '/rios/' + riverOf(entry))
    if (area?.place)
      return answer(
        'La ficha corresponde al ' +
          area.title +
          '. El sitio cubre este sector de la cuenca. ' +
          area.place +
          '.',
        entry,
        area,
      )
    if (entry.href.startsWith('/zona?'))
      return answer(
        'Esta comuna está en la Región Metropolitana. El mapa muestra los sectores de servicio de agua potable.',
        entry,
      )
    if (entry.group === 'lugares')
      return answer(
        'El sitio muestra esta estación de la cuenca del Mapocho, en la Región Metropolitana. Los resultados describen ese punto.',
        entry,
      )
    if (entry.group === 'noticias' && case2026 && mine)
      return answer(
        'La faena mencionada queda en Lo Barnechea. La noticia puede referirse a una medida de alcance más amplio.',
        entry,
        mine,
      )
    return answer(
      'No encontré una ubicación más precisa en esta ficha. Puedes preguntar por el río o la estación.',
      entry,
    )
  }
  if (kind === 'autoridades' || kind === 'responsabilidad') {
    if (entry.href.startsWith('/zona?'))
      return answer(
        'Estos son los prestadores registrados en esa comuna. Revisa tu sector en el mapa para identificar el que te corresponde.',
        entry,
      )
    if (entry.measure) {
      if (entry.measure.series.startsWith('sma|')) {
        const info = source(index, '/fuentes?seccion=mediciones-y-certificados')
        if (info?.passages?.[0])
          return answer(
            'Anglo American entregó los resultados y la SMA publicó el expediente. La muestra por sí sola no identifica al responsable de una contaminación.',
            entry,
            { ...info, excerpt: info.passages[0] },
          )
      }
      return answer(
        'Esta ficha indica la fuente de la medición. Una muestra por sí sola no permite identificar quién causó una contaminación.',
        entry,
      )
    }
    if (case2026 && charge && mine) {
      if (kind === 'autoridades') {
        const gates = events.find(
          (r) => r.title === 'la dga ordena el cierre de bocatomas',
        )?.entry
        const health = events.find((r) =>
          r.title.startsWith('salud anuncia la alerta'),
        )?.entry
        if (gates && health)
          return answer(
            'La Superintendencia del Medio Ambiente (SMA) fiscalizó a la minera. La Dirección General de Aguas (DGA) ordenó cerrar bocatomas y Salud anunció la alerta sanitaria. Cada medida tiene su propia fecha y alcance.',
            health,
            gates,
            charge,
          )
      }
      return answer(
        'Anglo American Sur S.A. figura como titular de Los Bronces. La SMA le formuló cargos por las descargas y otras obligaciones. Los cargos son imputaciones. Para afirmar que existe una sanción hace falta la resolución final. Estos antecedentes tampoco prueban culpa personal.',
        charge,
        mine,
      )
    }
    if (entry.group === 'cronologia' && /aprueba/.test(normalize(entry.title)))
      return answer(
        entry.title.split(' aprueba ')[0] +
          ' aprobó el proyecto. Aprobar un proyecto y determinar quién causó un daño son decisiones distintas.',
        entry,
      )
    return answer(
      kind === 'autoridades'
        ? 'La ficha permite revisar quién intervino y qué hizo. Una entidad que informa un hecho puede ser distinta de la que lo fiscaliza.'
        : 'Este antecedente describe lo ocurrido. No basta para atribuir una responsabilidad personal ni para concluir que hubo una sanción.',
      entry,
    )
  }
  if (entry.measure)
    return answer(
      'Estás viendo una medición de la calidad del agua. ' +
        explainReading(entry),
      entry,
    )
  if (entry.milestone === 'spill')
    return answer(
      'En Los Bronces se detuvieron unas bombas que devolvían el líquido al proceso. La solución ácida se desbordó hacia el San Francisco. Ese curso de agua llega al Mapocho.',
      entry,
    )
  return answer(
    entry.group === 'aportes'
      ? 'Es un aporte ciudadano. La ficha explica qué dicen los documentos y hasta dónde permiten llegar.'
      : entry.group === 'noticias'
        ? 'Esta es una noticia. La fecha indica cuándo se publicó.'
        : 'La ficha resume el hecho y el alcance de la evidencia disponible.',
    entry,
  )
}

function presidency(entry: Entry, day: string): Entry {
  const person = governments[presidentAt(day)]
  return {
    ...entry,
    meta: entry.measure
      ? entry.meta
      : entry.meta + ' · Gobierno de ' + person.name,
    referenceLink: ['Períodos presidenciales · BCN', presidentialHistory],
  }
}
