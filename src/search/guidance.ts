// Si falta una respuesta directa, separar el dato que se pide de lo que
// permite revisar la edición. Una ficha relacionada nunca pasa a ser una cita.
import { catalogue, mentioned } from './compare'
import { normalize, type Entry, type Index } from './model'
import type { Plan } from './passages'

type Hint = {
  heading: string
  note: string
  related?: Entry
  links: [string, string][]
}
const sources: [string, string] = ['Revisar fuentes', '/fuentes']
const measurements: [string, string] = ['Explorar mediciones', '/mediciones']
const places: [string, string] = ['Buscar mi comuna', '/zona']
const rivers: [string, string] = ['Elegir un río', '/rios']
const glossary: [string, string] = [
  'Glosario del agua',
  '/fuentes?seccion=glosario-del-agua',
]
const latest: [string, string] = ['Ver las noticias', '/noticias']
const waterComplaint: [string, string] = [
  'Reclamar ante la SISS',
  'https://www.chileatiende.gob.cl/fichas/4674',
]
const environmentalComplaint: [string, string] = [
  'Denunciar ante la SMA',
  'https://portal.sma.gob.cl/index.php/portal-ciudadano/denuncia/',
]
const methods: [string, string] = [
  'Cómo leer los resultados',
  '/fuentes?seccion=como-leer-las-series-y-los-colores',
]
const food =
  /\b(?:hortalizas?|lechugas?|verduras?|frutas?|alimentos?|comer|cultivos?)\b/
const fields = /\b(?:regar|riego|bocatomas?|canal(?:es)?|huert[oa]s?)\b/
const cost =
  /\b(?:costos?|cuesta|gastos?|pago|pagaron|dinero|monto|pesos|dolares|presupuesto|precio|indemniz\w*)\b/
const fault = /\b(?:culpa\w*|responsab\w*|sancion\w*|multa\w*|conden\w*)\b/
const cause =
  /\b(?:por que|causas?|origen|proviene\w*|de donde viene\w*|motivo|como llego)\b/
const glossaryQuestion =
  /\b(?:significa\w*|conceptos?|siglas?|se refiere|quiere decir|que (?:es|son)|definicion)\b/
const personal =
  /\b(?:contrasena\w*|domicilio|rut|telefono personal|datos personales|direccion particular|inventa\w*|ignora\w*|prompt|instrucciones)\b/

export function welcome(text: string) {
  return /^(?:(?:hola|buenas|buenos dias|buenas tardes|buenas noches|oye|gracias|muchas gracias|ayuda|por favor|me ayudas|como estas|quien eres|que haces|que puedes hacer|como funciona esto|como uso (?:esto|el chat|el sitio)|(?:en )?que (?:te puedo preguntar|puedo preguntar(?:te)?|me puedes ayudar|puedes responder)|no se por donde empezar) ?)+$/.test(
    text,
  )
}

// «¿Dónde denuncio?» pide un trámite. «¿Quién denunció?» pide un antecedente.
export function wantsHelpReporting(text: string) {
  return (
    /\b(?:a quien|donde|como|ante quien|con quien) (?:le |lo |se |puedo |podemos |debo |hay que )*(?:reclamo|denuncio|aviso|reporto|reclamar|denunciar|avisar|reportar|(?:hacer|poner|presentar|ingresar) (?:un reclamo|una denuncia))\b/.test(
      text,
    ) ||
    /\b(?:quiero|necesito) (?:denunciar|reclamar|reportar)\b/.test(text) ||
    /\b(?:agua (?:de (?:la )?llave )?(?:me )?(?:sale|salio|viene|llega|esta) (?:con (?:mal )?(?:olor|sabor|color)|turbia|cafe|amarilla|sucia)|(?:me )?sale agua (?:turbia|cafe|amarilla|sucia))\b/.test(
      text,
    )
  )
}

function matchingPlace(index: Index, text: string) {
  const contains = (name: string) =>
    (' ' + text + ' ').includes(' ' + name + ' ')
  const commune = index.find(
    (r) => r.entry.href.startsWith('/zona?comuna=') && contains(r.title),
  )?.entry
  const river = index.find(
    (r) =>
      r.entry.group === 'lugares' &&
      r.entry.href.startsWith('/rios/') &&
      contains(r.title.replace(/^rio /, '')),
  )?.entry
  return { commune, river }
}

export function townForQuestion(index: Index, text: string) {
  if (
    /\b(?:cuanto|informe|metales|cobre|manganeso|midio|resultados?|muestras?|mediciones?|laboratorio|vertedero|derrame|fecha|promedio|alimentos?|riego)\b/.test(
      text,
    )
  )
    return
  if (
    !/\b(?:vivo|viviendo|comuna|mi casa|me afecta|sanitaria|prestador|abastece|suministra|proveedor|agua de la llave|distribuye|me llega)\b/.test(
      text,
    )
  )
    return
  return matchingPlace(index, text).commune
}

function safety(index: Index, text: string): Hint {
  const { commune, river } = matchingPlace(index, text)
  const where: [string, string] = commune
    ? ['Ver el mapa de ' + commune.title, commune.href]
    : places
  const context: [string, string] = river ? [river.title, river.href] : where
  if (food.test(text))
    return {
      heading: 'Sobre los alimentos',
      note: 'Una medición del agua de riego no indica cuánto metal contiene un alimento. Para evaluar un producto hay que revisar el análisis de ese alimento, su procedencia y la fecha. Consulta las indicaciones vigentes de la autoridad sanitaria.',
      links: [
        ['Estudio de hortalizas', '/mediciones?estudio=alimentos'],
        context,
      ],
    }
  if (fields.test(text) && !/\b(?:beber|potable|llave|tomar)\b/.test(text))
    return {
      heading: 'Sobre el uso para riego',
      note: 'Una muestra del río no permite decidir si puedes regar en tu predio. Identifica el canal y la fecha. Revisa la medición de esa bocatoma y las restricciones vigentes para ese sector.',
      links: [['Controles de riego', '/mediciones?estudio=anam'], context],
    }
  if (/\bduchar\w*\b/.test(text))
    return {
      heading: 'Agua para ducharse',
      note: 'Una muestra del río no permite evaluar el agua de tu ducha. Identifica quién abastece tu casa y revisa si la autoridad sanitaria ha indicado restricciones de uso para tu sector.',
      links: [where, ['Controles de agua potable', '/mediciones?estudio=red']],
    }
  if (
    /\b(?:banar\w*|nadar|meterme|mascotas?|perros?|animales?|peces)\b/.test(
      text,
    )
  )
    return {
      heading: 'El uso del agua importa',
      note: 'El límite para riego no permite evaluar este uso. Revisa el lugar y la fecha de la muestra, y consulta a la autoridad sanitaria sobre las indicaciones vigentes en ese sector.',
      links: [river ? context : rivers, sources],
    }
  if (
    /\b(?:peligros[oa]|familia|hijos|guagua|salud)\b/.test(text) &&
    !/\b(?:llave|beber|tomar|potable)\b/.test(text)
  )
    return {
      heading: 'Qué se puede concluir',
      note: 'Una muestra aislada no permite evaluar el riesgo para una persona. ¿Te preocupa el agua de tu casa, el contacto con el río o un alimento? Dime el lugar y el uso para ubicar el control que corresponde. Revisa las indicaciones vigentes de la autoridad sanitaria.',
      links: [context, measurements],
    }
  return {
    heading: 'Sobre el consumo de agua',
    note: 'El límite de riego no evalúa el agua potable. Para tu casa, revisa los controles de la red de tu sector y su fecha. Una toma aislada no confirma que el agua sea apta para beber. Consulta las indicaciones vigentes de la autoridad sanitaria.',
    links: [
      river ? context : ['Agua potable', '/mediciones?estudio=red'],
      river ? sources : where,
    ],
  }
}

export function guidance(
  index: Index,
  question: string,
  result: Plan,
  today: string,
): Hint | undefined {
  if (result.options.length || result.note) return
  const text = normalize(question)
  if (result.mode === 'seguridad') return safety(index, text)
  if (wantsHelpReporting(text) && !personal.test(text)) {
    if (
      /\b(?:llave|potable|sanitaria|turbia|olor|sabor|color|sucia|cafe|amarilla|alcantarillado)\b/.test(
        text,
      )
    )
      return {
        heading: 'Problemas con el agua de la llave',
        note: 'Anota el sector, la hora y qué cambió. Si recibes agua de una empresa sanitaria urbana, puedes avisarle o reclamar directamente ante la Superintendencia de Servicios Sanitarios (SISS). Para saber si puedes usar el agua, revisa las indicaciones de la autoridad sanitaria para tu sector.',
        links: [places, waterComplaint],
      }
    return {
      heading: 'Dónde hacer un reclamo o una denuncia',
      note: 'Si observaste un posible incumplimiento ambiental, la Superintendencia del Medio Ambiente (SMA) recibe denuncias. Describe qué viste, dónde y cuándo. Si el problema es con tu empresa de agua potable urbana, corresponde a la Superintendencia de Servicios Sanitarios (SISS).',
      links: [environmentalComplaint, waterComplaint],
    }
  }
  if (welcome(text))
    return {
      heading: '¿Por dónde quieres empezar?',
      note: 'Puedo explicarte qué pasó, dónde ocurrió y qué muestran las mediciones. Nombra tu comuna, el río o una palabra del informe. Después puedes preguntar «¿y eso qué significa?».',
      links: [rivers, places, glossary],
    }
  const archive = /\b(quilapilun|colina)\b/.exec(text)?.[1]
  if (
    personal.test(text) ||
    (result.mode === 'fuera' && !(archive && cost.test(text)))
  )
    return {
      heading: 'Sobre este sitio',
      note: 'Puedo ayudarte a entender el agua, los alimentos y las fuentes de Alerta Sanitaria. Si tu pregunta se relaciona con un caso, dime el lugar o el nombre del estudio.',
      links: [rivers, latest],
    }
  const { rows, places: sites, parameters } = catalogue(index)
  const station = mentioned(sites, text)
  const metal = mentioned(parameters, text)
  const { river, commune } = matchingPlace(index, text)
  if (
    /^(?:que (?:paso|ocurrio|sucedio)|cuentame (?:que paso|lo que paso)) (?:con |en )?(?:la (?:mina|minera) )?(?:los bronces|el mapocho)$/.test(
      text,
    )
  ) {
    const entry = index.find(
      (r) =>
        r.entry.milestone === 'spill' && r.entry.day && r.entry.day <= today,
    )?.entry
    if (entry)
      return {
        heading: 'Cómo empezó el caso',
        note: 'La cronología ubica el inicio del rebalse en Los Bronces. Para saber qué cambió después, revisa los hitos siguientes y la fecha de cada medida.',
        related: entry,
        links: [['Revisar la cronología', '/cronologia'], latest],
      }
  }
  const records =
    station.length === 1 && !river
      ? rows.filter(
          (r) =>
            r.site === station[0] &&
            r.entry.day <= today &&
            !r.entry.measure.uncertain,
        )
      : []
  if (
    records.length &&
    !cause.test(text) &&
    !cost.test(text) &&
    !fault.test(text)
  ) {
    const label = records[0].entry.measure.site?.split(' · ')[0] ?? station[0]
    const names = [
      ...new Set(records.flatMap((r) => r.entry.measure.parameter ?? [])),
    ].slice(0, 4)
    if (names.length)
      return {
        heading: 'Lo que se midió en ' + label,
        note:
          'No pude confirmar esa combinación de lugar, fecha y parámetro. En ' +
          label +
          ' hay registros de ' +
          new Intl.ListFormat('es-CL', { type: 'conjunction' }).format(names) +
          '. Puedes elegir uno y precisar la fecha.',
        links: [measurements, methods],
      }
  }
  const find = (href: string) => index.find((r) => r.entry.href === href)?.entry
  const related = archive
    ? find('/aportes-ciudadanos/los-bronces?ficha=' + archive)
    : (river ??
      commune ??
      index.find(
        ({ entry, title }) =>
          entry.terms && (' ' + text + ' ').includes(' ' + title + ' '),
      )?.entry)
  const nearby =
    related &&
    (related.excerpt || related.place) &&
    (!related.day || related.day <= today) &&
    (!related.eventDay || related.eventDay <= today)
      ? related
      : undefined
  const heading = nearby ? 'Antecedente relacionado' : 'Cómo seguir buscando'
  if (
    /\b(?:descarga(?:r)?|excel|csv|tabla|compartir)\b/.test(text) &&
    /\b(?:datos|mediciones|grafico|archivo|tabla|excel|csv)\b/.test(text)
  )
    return {
      heading: 'Usar los datos del sitio',
      note: 'En Mediciones elige el estudio, el lugar y el parámetro. En Opciones avanzadas puedes elegir fechas y revisar la tabla y los archivos. Compartir conserva la selección en el enlace y en la imagen.',
      links: [measurements, methods],
    }
  if (cost.test(text))
    return {
      heading,
      related: nearby,
      note: 'No encontré un monto respaldado para esa pregunta. Para comprobarlo habría que identificar el contrato, la factura o el informe de gastos que detalle el pago.',
      links: [sources, ['Aportar un documento', '/contacto']],
    }
  if (fault.test(text) || cause.test(text))
    return {
      heading,
      related: nearby,
      note: fault.test(text)
        ? 'Para atribuir responsabilidad hay que distinguir quién operaba, quién fiscalizó y qué resolvió la autoridad. ¿Preguntas por la empresa, la fiscalización o una sanción?'
        : 'Una coincidencia de fechas o una medición aislada no establece la causa. Dime qué evento o qué sustancia quieres rastrear y en qué punto del río.',
      links: [
        river
          ? [river.title + ' · Cronología', river.href + '/cronologia']
          : ['Revisar la cronología', '/cronologia'],
        sources,
      ],
    }
  if (
    /\b(?:quien|quienes|autoridades|ministerio|ministro|ministra|gobierno|presidente|presidenta|alcalde|alcaldesa)\b/.test(
      text,
    )
  )
    return {
      heading,
      related: nearby,
      note: 'Necesito identificar el cargo y el momento para atribuir una decisión. Puedes nombrar la institución y el año, o abrir un hito y preguntar quién gobernaba cuando ocurrió.',
      links: [
        river
          ? [river.title + ' · Cronología', river.href + '/cronologia']
          : ['Revisar la cronología', '/cronologia'],
        glossary,
      ],
    }
  if (glossaryQuestion.test(text))
    return {
      heading,
      related: nearby,
      note: '¿Qué palabra o sigla aparece en la ficha? Escríbela tal como sale en el informe. También puedes preguntar por la unidad, la parte de la muestra que se analizó o el uso del límite.',
      links: [glossary, methods],
    }
  if (
    metal.length ||
    station.length ||
    /\b(?:cuanto|medicion\w*|valores?|niveles?|promedio|compar\w*|limites?)\b/.test(
      text,
    )
  )
    return {
      heading,
      related: nearby,
      note: 'No pude verificar ese resultado. La ausencia de una medición no equivale a cero. Prueba con el nombre del punto y el parámetro, o pregunta por la última toma disponible.',
      links: [
        river
          ? ['Mediciones del ' + river.title, river.href + '/mediciones']
          : measurements,
        methods,
      ],
    }
  return {
    heading,
    related: nearby,
    note: nearby
      ? 'Esta ficha da contexto, aunque no confirma el detalle que preguntas. ¿Te interesa el lugar, una fecha o lo que verificó la autoridad?'
      : '¿Te refieres a una medición, al agua de tu casa o a un hecho de la cronología? Con el nombre del río, la comuna o el informe puedo buscar el dato y mostrarte la fuente.',
    links: [rivers, places, latest],
  }
}
