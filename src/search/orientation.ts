import {
  baseName,
  catalogue,
  mentioned,
  needsReport,
  siteName,
} from './compare'
import { normalize, type Index, type Entry } from './model'
import type { Intent, Turn } from './passages'

// La IA puede pedir orientación cuando falta un dato. El sitio elige la
// referencia entre fichas existentes. Estos son los únicos motivos compartibles.
export const scopes = {
  inicio: 'Usé la serie del gráfico de Inicio.',
  anterior: 'Seguí con la serie de la conversación.',
  lugar: 'Usé el lugar que estabas mirando.',
  parametro: 'Conservé el parámetro que estabas mirando.',
  reciente: 'Tomé la serie más reciente disponible para esta consulta.',
  general: 'Partí por las últimas novedades del sitio.',
  destacado:
    'Revisé los valores de la serie. El máximo por sí solo no mide el riesgo sanitario.',
} as const
export type Scope = keyof typeof scopes

const general =
  /^(?:(?:hola|oye|ya|y|bueno|entonces|porfa|por favor|me|puedes|podrias) )*(?:(?:dame|dime|cuentame|resumeme|resume|muestrame|explicame|quiero|quiero saber) )?(?:lo (?:ultimo|mas importante|mas relevante|principal|nuevo)|(?:un |el )?(?:resumen|panorama|balance)(?: general)?|que (?:ha pasado|esta pasando|paso|hay de nuevo|novedades hay|se sabe|hay|tenemos)|que (?:me )?recomiendas (?:mirar|ver|revisar)|por donde (?:parto|empiezo))(?: (?:hoy|ayer|esta semana|con el agua|del agua|del sitio|hasta ahora|porfa|por favor))*$/
const conversational =
  /\b(?:como (?:va|vamos|estan?|andamos|anda|viene|sigue|siguen|han? (?:estado|ido|evolucionado))|que (?:onda|tal|tan mal|me puedes decir|puedes decirme|vemos|estamos viendo)|que deberia mirar|mejor(?:ando|o)?|peor|empeorando|ha (?:subido|bajado)|han (?:subido|bajado)|ha ido|ayudame a (?:leer|entender|interpretar)|entiendo|entender esto|como lo ves|vamos bien|preocupante|mas grave|llama la atencion|lo mas llamativo)\b/
const outside =
  /\b(?:por que|causa|autoridad|anuncio|empresa|minera|anglo|bronces|filtra\w*|papeles|actas?|documentos?|planillas?|archivos?|informe|laboratorio|dga|sma|siss|fecha|hasta|desde|entre|anterior|promedio|veces|maximo|minimo|noticias?|futbol|riesgo de|instrucciones|ignora|inventa|prompt|salud|enferm\w*|potable|llave|tratamiento|riego|alimentos?|verduras?|consumo|tomar\w*|beber\w*|banar\w*|apta?|segur[oa]|peligros[oa]|domicilio|comuna)\b/
// En ausencia de IA solo se completan frases de lectura del sitio. Una palabra
// ajena puede ser un lugar o un compuesto que todavía no figura en la edición.
const familiar = new Set(
  (
    'a aca agua ahi ahora al alli anda andamos andan anduvo antes aqui asunto ' +
    'atencion ayer ayudame bajado bajo bien bueno cambio cifra cifras como compara comparacion comparalas ' +
    'comparalos comparame comparar con concluir conclusion conclusiones cosa cosas cual cuanto dar darme dato ' +
    'datos de deberia debo decir decirme del desde destaca destacado dias disuelta disuelto donde ' +
    'el empeorado empeorando en entender entiendo entonces es esa ese eso esos esta estado ' +
    'estamos estan estas este esto estos explicame explicar explicas favor final fue grafico grave ' +
    'ha han hay hola hoy ido inicio interpretar la las leo limite llama llamativo ' +
    'lo los mal mas me medicion mediciones mejor mejorado mejorando menos mirar mismo mostrar ' +
    'mucho muestra muestras nivel niveles no nos o onda opinas oye panorama para parece ' +
    'pasado pasando paso peor poco podemos podrias por porfa portada preocupacion preocupante puedes que ' +
    'quiero respecto resultado resultados resumen revisa revisamos rio saber sacar sacas se semana serie ' +
    'sigue siguen situacion subido subio tal tan te tema tendencia tenido toma tomas total ' +
    'tu ultimamente un una va valor valores vamos van vemos ver ves viendo viene ' +
    'y ya '
  )
    .trim()
    .split(' '),
)

export function orient(
  index: Index,
  text: string,
  current: Entry | null,
  cover: string,
  period: string,
  last?: Turn,
  model?: Intent | null,
): Intent | undefined {
  const panorama: Intent = {
    modo: 'resumen',
    buscar: '',
    periodo: period,
    scope: 'general',
  }
  if (general.test(text)) return panorama
  if (outside.test(text) || needsReport(text) || /\d/.test(text)) return
  const inferred =
    model?.modo === 'orientar' ||
    (model?.modo === 'evolucion' && !period && !model.buscar)
  const sameRange =
    last?.mode === 'evolucion' &&
    last.period?.includes('/') &&
    /^y (?:el |la )?[a-z]+(?: total| disuelt[oa])?$/.test(text)
  const loose =
    conversational.test(text) ||
    /\b(?:comparame|compara|comparar|comparalas|comparalos|conclusion(?:es)?)\b/.test(
      text,
    )
  if (!loose && !inferred && !sameRange) return
  if (
    last?.mode === 'tema' &&
    !current &&
    !/\b(?:grafico|portada|mediciones)\b/.test(text)
  )
    return
  if (
    last?.mode === 'evolucion' &&
    /\b(?:conclusion(?:es)?|sacas|concluir)\b/.test(text)
  )
    return
  const { rows, places, parameters } = catalogue(index)
  const sites = mentioned(places, text)
  const metals = mentioned(parameters, text)
  if (sameRange && metals.length !== 1) return
  if (sites.length > 1 || metals.length > 2) return
  const [river, place, parameter, day] = cover.split(' · ')
  const displayed = place && parameter && day
  let rest = ' ' + text + ' '
  for (const word of [
    ...sites,
    ...metals,
    ...(displayed ? [normalize(river)] : []),
  ])
    rest = rest.replaceAll(' ' + word + ' ', ' ')
  const unknown = rest
    .trim()
    .split(' ')
    .filter((w) => w && !familiar.has(w))
  if (
    unknown.length &&
    (!inferred ||
      model?.buscar ||
      /\b(?:en|de(?! (?:mal|bien|alto|bajo)\b)|del|para|con|rio|estero|canal)\b/.test(
        rest,
      ))
  )
    return
  // La pregunta escrita siempre gana. Un tema del modelo no autoriza a
  // sustituir una estación desconocida ni a cambiar la matriz de agua.
  const point = current?.measure
  const from = point
    ? siteName(point.site ?? '')
    : displayed
      ? siteName(place)
      : ''
  const what = point
    ? normalize(point.parameter ?? '')
    : displayed
      ? normalize(parameter)
      : ''
  const site = sites[0] || from
  const target = metals[0] || baseName(what)
  const changeSite = !!sites.length && site !== from
  const changeMetal = !!metals.length && metals[0] !== baseName(what)
  const emphasis =
    /\b(?:preocupante|mas grave|llama la atencion|mas llamativo|destaca)\b/.test(
      text,
    )
  if (
    !sites.length &&
    !metals.length &&
    period &&
    !point &&
    !/\bgrafico\b/.test(text)
  )
    return panorama
  if (
    !site &&
    !target &&
    !emphasis &&
    !/\b(?:compar\w*|mejor|peor|bajado|subido)\b/.test(text)
  )
    return panorama
  if (metals.length === 2)
    return site
      ? {
          modo: 'evolucion',
          buscar: [...metals, site].join(' '),
          periodo: period,
          scope: 'lugar',
        }
      : undefined
  if (sites.length && metals.length && /\bcompar\w*\b/.test(text)) return
  if (current && !changeSite && !changeMetal && /\bcompar\w*\b/.test(text))
    return
  if (current && changeSite && /\b(?:con|vs|versus)\b/.test(text)) return
  const fraction = text.match(/\b(total|disuelt[oa])\b/)?.[1]
  const anchor = !changeSite && !changeMetal && !fraction ? current : undefined
  const possible = rows.filter(
    (r) =>
      (!anchor?.measure || anchor.measure.series === r.entry.measure.series) &&
      (!site || r.site === site) &&
      (!fraction || r.fraction === fraction) &&
      (!metals.length || r.parameter === target) &&
      (!displayed || point || changeSite || r.entry.day <= day) &&
      !r.entry.measure.uncertain &&
      (anchor || r.entry.measure.kind !== 'daily'),
  )
  const matching = possible.filter((r) => r.parameter === target)
  const candidates = matching.length ? matching : possible
  if (!candidates.length) return
  // Evitar elegir el primer metal por orden alfabético si faltan el lugar
  // y el indicador. Cuando hay varias posibilidades, ofrecer alternativas.
  const latest = candidates[0].entry.day
  const recent = candidates.filter((r) => r.entry.day === latest)
  if (
    !anchor &&
    (!site || !matching.length) &&
    new Set(recent.map((r) => r.site + '|' + r.parameter)).size > 1
  )
    return !sites.length && !metals.length ? panorama : undefined
  const chosen =
    (anchor && candidates.find((r) => r.entry === anchor)) ||
    recent.find(
      (r) =>
        !changeMetal && normalize(r.entry.measure.parameter ?? '') === what,
    ) ||
    recent.find((r) => r.fraction === 'total') ||
    recent[0]
  const sample = chosen.entry
  const scope: Scope = emphasis
    ? 'destacado'
    : !from || !matching.length || (sites.length && metals.length)
      ? 'reciente'
      : changeSite
        ? 'parametro'
        : changeMetal
          ? 'lugar'
          : current
            ? 'anterior'
            : 'inicio'
  const window = candidates.filter(
    (r) =>
      r.entry.measure.series === sample.measure.series &&
      r.entry.day <= sample.day &&
      Date.parse(sample.day) - Date.parse(r.entry.day) <= 6 * 86400000,
  )
  const first = window.at(-1)?.entry.day
  const previousRange =
    !changeSite &&
    last?.mode === 'evolucion' &&
    last.period?.includes('/') &&
    !/\b(?:ahora|ultimamente|hoy|ayer)\b/.test(text)
      ? last.period
      : undefined
  const range =
    previousRange ??
    (first && first < sample.day ? first + '/' + sample.day : '')
  return {
    modo: period || range ? 'evolucion' : 'analisis',
    buscar: [chosen.parameter, chosen.site].join(' ').slice(0, 120),
    periodo: period || range,
    anchor: sample.href,
    serie: sample.measure.series,
    scope,
  }
}
