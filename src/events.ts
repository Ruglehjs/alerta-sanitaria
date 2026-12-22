import { sma, health } from './data'
import {
  rca,
  charges,
  review,
  order,
  criticism,
  response,
  caseTwo,
} from './sources'
export type Event = {
  president: number
  date: string
  title: string
  text: string
  scope: string
  place: number
  refs: [string, string][]
}
const sea =
  'https://recursos.sea.gob.cl/storage/documents/2023/11/08/181859_537_2156268657_Acuerdo_Comit_de_Ministros.pdf#page=4'
const norma = 'https://www.bcn.cl/leychile/N?i=182637'
export const events: Event[] = [
  {
    president: 0,
    date: '30 may 2000',
    title: 'Se dicta la norma para las descargas de residuos líquidos',
    text: 'El Decreto Supremo 90 fijó límites de emisión para fuentes que descargan residuos líquidos en aguas superficiales. Se publicó el 7 de marzo de 2001.',
    scope:
      'Es una norma nacional. Los límites de riego que se muestran en los gráficos corresponden a la NCh 1333.',
    place: 0,
    refs: [
      ['Decreto 90 · BCN', norma],
      [
        'Ministerio del Medio Ambiente',
        'https://ecosistemasacuaticos.mma.gob.cl/normas-de-calidad/ds90-aguas-continentales/',
      ],
    ],
  },
  {
    president: 1,
    date: '26 nov 2007',
    title: 'La Conama aprueba Desarrollo Los Bronces',
    text: 'La Dirección Ejecutiva de la Comisión Nacional del Medio Ambiente calificó favorablemente el proyecto de Anglo American mediante la resolución ambiental 3159/2007.',
    scope:
      'Se aprobó una operación ordinaria sin descargas de aguas de proceso a los cauces. Las excepciones estaban sujetas a condiciones que la SMA detalla en las páginas 6 y 7.',
    place: 1,
    refs: [
      ['SMA · Resolución 3291, p. 1', sma + '2070300009338#page=1'],
      ['Condiciones del permiso', rca],
    ],
  },
  {
    president: 2,
    date: '19 jul 2019',
    title: 'Anglo American presenta Los Bronces Integrado',
    text: 'La empresa ingresó el estudio de impacto ambiental del nuevo proyecto al Servicio de Evaluación Ambiental. El SEA lo admitió a trámite el 26 de julio.',
    scope:
      'La admisión abrió la evaluación. La faena existente ya contaba con la resolución de 2007.',
    place: 1,
    refs: [['SEA · Acuerdo del Comité, punto 2.1', sea]],
  },
  {
    president: 3,
    date: '2 may 2022',
    title: 'El SEA rechaza Los Bronces Integrado',
    text: 'La Dirección Ejecutiva del SEA calificó desfavorablemente el proyecto. El informe de evaluación consideró insuficientes los antecedentes para descartar riesgos para la salud de la población.',
    scope:
      'El rechazo correspondía al proyecto integrado. La resolución se revisó tras las reclamaciones.',
    place: 1,
    refs: [
      [
        'RCA 20229900122 · BCN',
        'https://www.bcn.cl/leychile/Navegar?idNorma=1175903',
      ],
      ['Evaluación · SEA', sea],
    ],
  },
  {
    president: 3,
    date: '17 abr 2023',
    title: 'El Comité de Ministros aprueba el proyecto integrado',
    text: 'Tras revisar las reclamaciones, el Comité de Ministros aprobó por unanimidad Los Bronces Integrado con exigencias ambientales adicionales.',
    scope:
      'La autorización de este proyecto y las condiciones para descargar aguas de proceso son asuntos distintos. La SMA invocó el permiso de 2007 en los cargos de 2026.',
    place: 1,
    refs: [
      [
        'Ministerio de Minería · 18 abr',
        'https://www.minmineria.gob.cl/?noticia=ministra-hernando-por-los-bronces-integrado-el-proyecto-cambio-significativamente',
      ],
      ['Cargos de la SMA', charges],
    ],
  },
  {
    president: 4,
    date: '12 mar 2026',
    title: 'El Ministerio retira la actualización de la norma de descargas',
    text: 'Mediante el oficio 1707, el Ministerio del Medio Ambiente retiró de la Contraloría instrumentos pendientes de toma de razón. Entre ellos figuraba el decreto 6 de 2026, que revisaba el DS 90.',
    scope:
      'El retiro dejó pendiente esa actualización. El DS 90 y la resolución de 2007 siguieron vigentes. Los documentos consultados no establecen que el retiro causara el derrame.',
    place: 0,
    refs: [
      [
        'Contraloría · Retiros 2026',
        'https://www.contraloria.cl/web/cgr/tramitacion-de-reglamentos-retirados-2026',
      ],
      [
        'Respuesta del Ministerio a la Cámara',
        'https://www.camara.cl/verdoc.aspx?prmID=180575&prmTIPO=OFICIO_FISCALIZACION_RESPUESTA#page=2',
      ],
      [
        'Expediente DS 90',
        'https://planesynormas.mma.gob.cl/normas/ver.php?id_expediente=924972',
      ],
    ],
  },
  {
    president: 4,
    date: '25 nov 2026',
    title: 'Una falla eléctrica detiene las bombas de recirculación',
    text: 'Según los antecedentes de la SMA, una falla a las 02:24 detuvo las bombas del muro Cut Off 2800. La solución ácida rebalsó hacia el San Francisco, afluente del Mapocho.',
    scope:
      'Desde el 27 de noviembre también se constató una descarga operada de solución procesada. La SMA investigó las condiciones y el aviso de la contingencia.',
    place: 1,
    refs: [
      ['Resolución 3291 · pp. 3 a 7', sma + '2070300009338#page=3'],
      [
        'Fiscalización SMA',
        'https://snifa.sma.gob.cl/Fiscalizacion/Ficha/1079244',
      ],
    ],
  },
  {
    president: 4,
    date: '7 dic 2026',
    title: 'La SMA exige prolongar el monitoreo diario',
    text: 'La autoridad ordenó mantener mediciones en cinco puntos del San Francisco por al menos siete días consecutivos después del cese total de las descargas.',
    scope:
      'Los puntos del tablero incluyen también el Mapocho y Yerba Loca. El seguimiento de una estación no representa toda la cuenca.',
    place: 2,
    refs: [
      ['Medidas urgentes · SMA', order],
      ['Informes de laboratorio', '/'],
    ],
  },
  {
    president: 4,
    date: '17 dic 2026',
    title: 'La SMA formula cargos y los municipios piden una alerta',
    text: 'La Superintendencia formuló cargos por las descargas y por el reporte tardío e incompleto de la contingencia. El Gobierno de Santiago y municipios pidieron declarar una alerta sanitaria.',
    scope:
      'El procedimiento sancionatorio debe resolver si corresponde absolver o sancionar a la empresa.',
    place: 2,
    refs: [
      ['Formulación de cargos', charges],
      [
        'Petición regional',
        'https://www.gobiernosantiago.cl/2026/12/17/gobierno-de-santiago-y-municipios-plantean-decretar-alerta-sanitaria-por-contaminacion-del-rio-mapocho/',
      ],
    ],
  },
  {
    president: 4,
    date: '19 dic 2026',
    title: 'Salud anuncia la alerta y Orrego cuestiona la demora',
    text: 'Tras una nueva descarga, el Ministerio de Salud anunció la alerta sanitaria para la Región Metropolitana. El gobernador Claudio Orrego calificó de tardía la respuesta del Gobierno y pidió revisar el permiso de la faena.',
    scope:
      'La crítica corresponde al gobernador. El comunicado de Salud describe la vigilancia de la red potable y la evaluación de alimentos.',
    place: 3,
    refs: [
      ['Comunicado de Minsal', health],
      ['Declaraciones de Orrego · La Tercera', criticism],
      ['Medidas · MP-018-2026', caseTwo],
    ],
  },
  {
    president: 4,
    date: '21 dic 2026',
    title: 'Kast pide sanciones y los alcaldes exigen revisar el permiso',
    text: 'El presidente pidió a los organismos fiscalizadores actuar con rapidez y rigor. En paralelo, el gobernador y alcaldes de 17 comunas solicitaron al Ejecutivo evaluar la revisión de la resolución de 2007.',
    scope:
      'Quedan abiertas la revisión del permiso y la decisión sancionatoria. Para evaluar la recuperación del río se necesitan mediciones posteriores al cese de las descargas.',
    place: 3,
    refs: [
      ['Gobierno de Santiago', review],
      ['Declaraciones de Kast · AP', response],
      [
        'Expediente sancionatorio',
        'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797',
      ],
    ],
  },
]
