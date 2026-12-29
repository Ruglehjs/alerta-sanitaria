import { sma, health } from './data'
import morning22 from '../public/data/riego-2026-12-22-c24.json'
import morning23 from '../public/data/riego-2026-12-23-c26.json'
import { studyDocuments } from './components/StudyNotes'
import { mapocho } from './components/MapochoReport'
import {
  acquisition,
  announcement,
  interim,
  representative,
  type CompanyRecord,
} from './company'
import {
  rca,
  smaCase2024,
  smaCharges2024,
  dgaReport2025,
  charges,
  review,
  order,
  criticism,
  response,
  caseTwo,
  order3562,
  notice3562,
  order3563,
  renewalCourt,
  renewalRequest,
  renewalScope,
  miningMeasures,
  cdeComplaint,
  cdeEnvironmentalAction,
  alertDecree,
  miningClosure,
  courtOrder,
  universitySurvey,
  emergencyCommittee,
  environmentalAdvisers,
  environmentalCooperation,
  governmentUpdate25,
  governmentUpdate26,
  healthUpdate,
  healthUpdate26,
  gates,
  gatesResolution,
  waterReport,
  waterSheet,
  waterCharts,
} from './sources'
export type Event = {
  president: number
  date: string
  title: string
  previousTitle?: string
  text: string
  scope: string
  place: 0 | 1 | 2 | 3 | string
  company?: CompanyRecord
  anchor?: 'spill' | 'charges'
  charges?: { severity: 'Grave' | 'Gravísimo' | 'Leve'; detail: string }[]
  refs: [string, string][]
}
const sea =
  'https://recursos.sea.gob.cl/storage/documents/2023/11/08/181859_537_2156268657_Acuerdo_Comit_de_Ministros.pdf#page=4'
const sanctions = 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797'
const norma = 'https://www.bcn.cl/leychile/N?i=182637'
const perezCaldera2025: CompanyRecord = {
  name: 'Anglo American Sur S.A.',
  role: 'Titular del tranque Pérez Caldera',
  context:
    'El informe de la DGA sitúa el tranque de la empresa en el San Francisco, aguas arriba del punto denunciado y a 18 km de este en línea recta.',
  source: ['DGA · Informe 61, p. 13', dgaReport2025 + '#page=13'],
}
export const events: Event[] = [
  {
    president: 0,
    date: '30 may 2000',
    company: {
      name: 'Disputada de Las Condes',
      role: 'Propietaria de Los Bronces en 2000',
      context:
        'Filiales de Anglo American adquirieron la compañía en noviembre de 2002, dos años después de que se dictara la norma.',
      source: ['Cierre de la compra · 13 nov 2002', acquisition],
    },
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
    president: 0,
    date: '13 nov 2002',
    title: 'Anglo American adquiere Los Bronces',
    text: 'Filiales de Anglo American compraron a filiales de ExxonMobil el 100 % de Disputada de Las Condes. La operación incluyó las minas Los Bronces y El Soldado y la fundición Chagres.',
    scope:
      'El cambio de propiedad ocurrió cinco años antes de la aprobación ambiental del proyecto Desarrollo Los Bronces.',
    place: 1,
    company: {
      name: 'Tony Trahar',
      role: 'Presidente ejecutivo del grupo Anglo American',
      context:
        'En el anuncio de mayo, Trahar explicó el interés del grupo en ampliar su negocio del cobre en Chile. La compra se cerró en noviembre.',
      source: [
        'Anglo American · 2 may 2002',
        'https://www.angloamerican.com/media/press-releases/archive/2002/2002-05-02a',
      ],
    },
    refs: [['Anglo American · Cierre de la compra', acquisition]],
  },
  {
    president: 1,
    date: '26 nov 2007',
    company: {
      name: 'Ignacio Quiñones Sotomayor',
      role: 'Representante en la evaluación ambiental',
      context:
        'Según la resolución, Quiñones y Lorenzo Menéndez Pagliotti representaron a Anglo American Sur S.A. al presentar el estudio de impacto ambiental.',
      source: [
        'Conama · RCA 3159/2007, p. 1',
        'https://www.ciperchile.cl/wp-content/uploads/6481_2007_11_26_RE.pdf#page=1',
      ],
      photo: 'quinones',
    },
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
    company: {
      name: 'Juan Carlos Román Yáñez',
      role: 'Representante legal de Anglo American Sur S.A.',
      context:
        'El aviso radial que el SEA aprobó el 26 de julio lo identifica al informar del ingreso del estudio de Los Bronces Integrado.',
      source: [
        'SEA · Carta 190826, aviso radial',
        'https://infofirma.sea.gob.cl/DocumentosSEA/MostrarDocumento?docId=6c%2F3a%2Fcce63059afb139ec8f7dab6657460c2caa19',
      ],
      photo: 'roman',
    },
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
    company: {
      name: 'Rodrigo Benjamín Subiabre Valdés',
      role: 'Representante legal de Anglo American Sur S.A.',
      context:
        'Su nombre figura en la identificación del titular de la resolución que rechazó Los Bronces Integrado.',
      source: [
        'SEA · RCA 20229900122, p. 1',
        'https://firma.sea.gob.cl/publicaciones/a2/56/2155784408#page=1',
      ],
      photo: 'subiabre',
    },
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
    company: {
      name: 'Patricio Hidalgo',
      role: 'Presidente ejecutivo de Anglo American en Chile',
      context:
        'Al día siguiente, Hidalgo valoró la decisión del Comité y presentó la postura de la compañía sobre la continuidad de la mina.',
      source: ['Anglo American · 18 abr 2023', announcement('2023-04-18')],
      photo: 'hidalgo',
    },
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
    president: 3,
    date: '20 dic 2024',
    title: 'La SMA formula cuatro cargos por el manejo de aguas en Los Bronces',
    text: 'La Superintendencia del Medio Ambiente abrió el expediente D-305-2024 contra Anglo American Sur por incumplimientos de sus permisos ambientales.',
    charges: [
      {
        severity: 'Gravísimo',
        detail:
          'Falta de una solución definitiva para los drenajes ácidos del depósito de estériles Donoso.',
      },
      {
        severity: 'Grave',
        detail:
          'Falta del sistema para restituir las aguas ácidas captadas aguas abajo de Donoso.',
      },
      {
        severity: 'Grave',
        detail:
          'Falta de medidas adicionales para controlar las infiltraciones del tranque Las Tórtolas.',
      },
      {
        severity: 'Leve',
        detail:
          'Incumplimiento del plazo para iniciar la transmisión de datos y entrega incompleta de los registros de monitoreo.',
      },
    ],
    scope:
      'El procedimiento seguía en curso el 22 de diciembre de 2026. Los cargos por las descargas de noviembre de 2026 se tramitan en otro expediente, D-310-2026.',
    place: 'Donoso y Las Tórtolas',
    company: {
      name: 'Rodrigo Subiabre Valdés',
      role: 'Representante legal de Anglo American Sur S.A.',
      context:
        'En el punto XIII de la resolución, la SMA ordenó notificar a Subiabre en representación de la empresa.',
      source: ['SMA · Resolución 1, p. 48', smaCharges2024 + '#page=48'],
      photo: 'subiabre',
    },
    refs: [
      ['SMA · Expediente D-305-2024', smaCase2024],
      [
        'Resolución 1 · Clasificación, pp. 45 y 46',
        smaCharges2024 + '#page=45',
      ],
    ],
  },
  {
    president: 3,
    date: '2 jun 2025',
    title: 'La DGA toma muestras en el Mapocho y tres afluentes',
    text: 'Tras una denuncia del 20 de mayo por un cambio de color del agua en Lo Barnechea, la Dirección General de Aguas inspeccionó los ríos Mapocho, San Francisco y Molina y el estero Yerba Loca.',
    scope:
      'El equipo observó una tonalidad calipso fluorescente en los cuatro puntos y tomó muestras para el laboratorio. Durante la visita no identificó una fuente visible de contaminación.',
    place: 2,
    company: perezCaldera2025,
    refs: [
      ['DGA · Informe 61, antecedentes', dgaReport2025 + '#page=1'],
      ['Inspección y puntos de muestreo · p. 2', dgaReport2025 + '#page=2'],
    ],
  },
  {
    president: 3,
    date: '26 sep 2025',
    title:
      'La DGA advierte un deterioro del agua y recomienda que la SMA investigue',
    text: 'Según la DGA, el cobre y el manganeso superaron las referencias de riego en las muestras de junio del Mapocho y del San Francisco. En el agua del San Francisco, el arsénico también superó la referencia usada para evaluar su aptitud para la potabilización.',
    scope:
      'La DGA recomendó remitir los antecedentes a la SMA para investigar la posible influencia minera y mantener el monitoreo. Al no identificar a un infractor, propuso cerrar su propio procedimiento.',
    place: 2,
    company: perezCaldera2025,
    refs: [
      ['DGA · Informe 61, resultados, pp. 9 a 11', dgaReport2025 + '#page=9'],
      ['Análisis · p. 17', dgaReport2025 + '#page=17'],
      ['Conclusiones y propuestas · p. 18', dgaReport2025 + '#page=18'],
    ],
  },
  {
    president: 4,
    date: '12 mar 2026',
    company: {
      name: 'Patricio Hidalgo',
      role: 'Presidente ejecutivo de Anglo American en Chile',
      context:
        'Hidalgo dirigía la compañía en Chile en marzo. El retiro de la norma fue una decisión del Ministerio del Medio Ambiente.',
      source: [
        'Anglo American · Cambio de dirección',
        announcement('2026-06-03'),
      ],
      photo: 'hidalgo',
    },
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
    anchor: 'spill',
    company: representative,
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
    company: {
      name: 'Carla Carreño Ramos',
      role: 'Gerenta de Seguridad, Salud Ocupacional y Medio Ambiente de Los Bronces',
      context:
        'Firmó en representación de Anglo American Sur S.A. la carta del 6 de diciembre que la SMA registró el día 7.',
      source: ['Carta a la SMA · 6 dic 2026', sma + '2072200009372'],
    },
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
    date: '11 dic 2026',
    title: 'Salud RM toma muestras de agua en canales de riego',
    text: 'La Minuta 12 de ACHIPIA documenta la campaña de la Seremi de Salud. El 24 de diciembre, Tu Día difundió una tabla atribuida a la toma del 11 en Mallarauco.',
    scope:
      'La fecha de toma no indica cuándo se emitieron los resultados ni cuándo los recibió cada autoridad. Falta cotejar la tabla con el informe original.',
    place: 'Canales de riego',
    refs: [
      ['ACHIPIA · Campaña, p. 8', studyDocuments.campaign],
      ['Entender las tres cifras del 11', '/fuentes#once'],
    ],
  },
  {
    president: 4,
    date: '11 dic 2026',
    title: 'Salud toma muestras de suelo y hortalizas',
    text: 'El Minsal informó el 24 de diciembre que una de las 12 muestras de esta campaña, una lechuga, tenía más cobre de lo esperado.',
    scope:
      'El Minsal no precisó cuántas muestras eran de lechuga. Se desconoce el origen del cobre y qué parte de la cosecha resultó afectada.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Minsal · Consumo de hortalizas', healthUpdate],
      ['Resultados y alcance de la medida', '/alimentos?tab=alimentos'],
    ],
  },
  {
    president: 4,
    date: '12 dic 2026',
    title: 'Anglo American designa un coordinador para la emergencia',
    text: 'La compañía anunció un plan para estabilizar el manejo de aguas de Los Bronces y la formación de un grupo asesor externo.',
    scope:
      'El comunicado describe las medidas anunciadas por la empresa. La SMA mantenía la fiscalización de las descargas.',
    place: 1,
    company: {
      name: 'Benjamín Martinich',
      role: 'Vicepresidente de Anglo American',
      context:
        'La compañía le encargó coordinar a los equipos técnicos y operativos que trabajaban en la emergencia.',
      source: [
        'Anglo American · Plan del 12 dic, punto 1',
        announcement('2026-12-12'),
      ],
      photo: 'martinich',
    },
    refs: [
      ['Medidas vigentes · SMA', order],
      ['Plan de la empresa', announcement('2026-12-12')],
    ],
  },
  {
    president: 4,
    date: '14 dic 2026',
    title: 'El gerente de Los Bronces comparece ante el Senado',
    text: 'Felipe Rau expuso ante la Comisión de Medio Ambiente del Senado. Atribuyó la emergencia a la acumulación de nieve y a la rapidez del deshielo.',
    scope:
      'Esa fue la explicación de la empresa. Tres días después, la SMA cuestionó las medidas de prevención adoptadas ante los deshielos.',
    place: 1,
    company: {
      name: 'Felipe Rau',
      role: 'Gerente general de Los Bronces',
      context:
        'Anglo American anunció en junio que Rau asumiría la gerencia el 15 de julio. El Senado lo registra como representante de la empresa en esta sesión.',
      source: ['Anglo American · Nombramiento', announcement('2026-06-19')],
      photo: 'rau',
    },
    refs: [
      [
        'Senado · Sesión del 14 dic',
        'https://www.senado.cl/actividad-legislativa/comisiones/193/23279',
      ],
      ['Versión de la empresa', announcement('2026-12-14')],
      ['Cargos de la SMA', charges],
    ],
  },
  {
    president: 4,
    date: '15 dic 2026',
    title: 'La DGA toma siete muestras en afluentes del Mapocho',
    text: 'La Dirección General de Aguas tomó muestras en los esteros y ríos de la cuenca para el seguimiento del derrame de Los Bronces.',
    scope:
      'El Laboratorio Ambiental de la DGA emitió el informe 418/26 el 22 de diciembre. Cada muestra conserva su hora de toma del día 15.',
    place: 'Afluentes del Mapocho',
    refs: [
      ['DGA · Informe 418/26', studyDocuments.spill],
      [
        'Ver la campaña del 15',
        '/mediciones?estudio=dga&punto=Estero+Plomito&fecha=2026-12-15',
      ],
    ],
  },
  {
    president: 4,
    date: '17 dic 2026',
    anchor: 'charges',
    company: representative,
    title: 'La SMA formula tres cargos contra Anglo American Sur',
    text: 'La Superintendencia del Medio Ambiente atribuyó a la empresa tres incumplimientos del permiso ambiental de 2007.',
    charges: [
      {
        severity: 'Grave',
        detail:
          'Medidas insuficientes ante los deshielos y descargas que habrían dañado la calidad del agua del San Francisco.',
      },
      {
        severity: 'Gravísimo',
        detail:
          'Entrega tardía e incompleta del reporte de la contingencia del 27 de noviembre.',
      },
      {
        severity: 'Leve',
        detail:
          'Falta de activación de la transmisión en línea de los datos de monitoreo del tranque Pérez Caldera.',
      },
    ],
    scope:
      'Anglo American sostuvo que entregó información completa y a tiempo. Al 22 de diciembre, el expediente D-310-2026 seguía abierto, sin sanción definitiva.',
    place: 2,
    refs: [
      ['Formulación de cargos', charges],
      ['Respuesta de la empresa', announcement('2026-12-17')],
      ['Expediente D-310-2026', sanctions],
    ],
  },
  {
    president: 4,
    date: '17 dic 2026',
    title: 'Dos equipos toman muestras en Los Almendros',
    text: 'El certificado que la empresa entregó a la SMA registra una toma a las 10:48. La DGA tomó otra muestra a las 11:05 para el seguimiento de la norma secundaria del Maipo.',
    scope:
      'La DGA emitió el informe 423/26 el 22 de diciembre. Corresponde al programa NSCA Maipo y se consulta por separado del seguimiento del derrame.',
    place: 3,
    refs: [
      ['SMA · Anexo del 17', sma + '2071200009393'],
      ['DGA · Informe 423/26', studyDocuments.maipo],
      [
        'Comparar las dos tomas',
        '/mediciones?vista=comparar&con=nsca&otro=RM-LA&fecha=2026-12-17',
      ],
    ],
  },
  {
    president: 4,
    date: '19 dic 2026',
    company: interim,
    title: 'Salud anuncia la alerta y se paralizan operaciones en Los Bronces',
    text: 'Tras una nueva descarga al estero San Francisco, Salud anunció la alerta sanitaria en la Región Metropolitana. El Segundo Tribunal Ambiental autorizó por diez días corridos la paralización temporal solicitada por la SMA. Anglo American informó que suspendió las operaciones el 19 de diciembre.',
    scope:
      'El Gobierno de Santiago y los municipios habían pedido la alerta el día 17. El gobernador Claudio Orrego cuestionó la demora y pidió revisar el permiso ambiental. Salud anunció vigilancia de la red potable y evaluación de alimentos.',
    place: 3,
    refs: [
      ['Comunicado de Minsal', health],
      [
        'Petición regional del 17 dic',
        'https://www.gobiernosantiago.cl/2026/12/17/gobierno-de-santiago-y-municipios-plantean-decretar-alerta-sanitaria-por-contaminacion-del-rio-mapocho/',
      ],
      ['Declaraciones de Orrego · La Tercera', criticism],
      ['Medidas · MP-018-2026', caseTwo],
      [
        'Certificado del Segundo Tribunal Ambiental · Rol S-87-2026',
        'https://snifa.sma.gob.cl/General/Descargar/2072600009404',
      ],
      [
        'Segundo Tribunal Ambiental · Resolución del 21 dic, p. 6',
        'https://tribunalambiental.cl/wp-content/uploads/2026/12/Admisible-y-sentencia.pdf#page=6',
      ],
      ['Paralización y medidas · Sernageomin', miningMeasures],
      [
        'Confirmación de la suspensión · Anglo American',
        'https://www.angloamerican.com/media/press-releases/2026/21-12-2026',
      ],
      ['Declaración de la empresa', announcement('2026-12-19')],
    ],
  },
  {
    president: 4,
    date: '19 dic 2026',
    title: 'La DGA ordena el cierre de bocatomas',
    text: 'La resolución 2425 ordenó cerrar las bocatomas del río San Francisco y de los cauces, canales y sistemas que reciben sus aguas. La DGA difundió la medida el día 20.',
    scope:
      'El 19, Aguas Andinas registró un máximo diario de manganeso de 47,7 mg/L en San Enrique. La cifra corresponde a agua cruda del río antes del tratamiento.',
    place: 'Bocatomas de la cuenca',
    refs: [
      ['Resolución de la DGA', gatesResolution],
      ['Comunicado del 20 dic', gates],
      ['Aguas Andinas', mapocho.chart],
      ['Ver máximos diarios', '/mediciones?estudio=peak'],
    ],
  },
  {
    president: 4,
    date: '20 dic 2026',
    title: 'Los Bronces remite su reporte diario a la SMA',
    text: 'Anglo American Sur entregó una carta y anexos sobre el manejo de aguas y los controles en el San Francisco. El reporte corresponde al 20 de diciembre y se publicó en el expediente el día 21.',
    scope:
      'Las cifras del tablero provienen de la planilla y los certificados del anexo de calidad de agua. La carta identifica a la persona que presentó el reporte.',
    place: 2,
    company: {
      name: 'Carla Carreño Ramos',
      role: 'Gerenta de Seguridad, Salud Ocupacional y Medio Ambiente de Los Bronces',
      context:
        'Carreño firmó la entrega del reporte diario en representación de Anglo American Sur S.A. ante la Superintendencia del Medio Ambiente.',
      source: ['Carta a la SMA · 20 dic 2026', sma + '2071300009399'],
    },
    refs: [
      [
        'SMA · Medidas y anexos',
        'https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536',
      ],
      ['Mediciones del río', '/'],
    ],
  },
  {
    president: 4,
    date: '21 dic 2026',
    company: interim,
    title: 'Kast pide sanciones y los alcaldes exigen revisar el permiso',
    text: 'El presidente pidió a los organismos fiscalizadores actuar con rapidez y rigor. En paralelo, el gobernador y alcaldes de 17 comunas solicitaron al Ejecutivo evaluar la revisión de la resolución de 2007.',
    scope:
      'Anglo American informó que detuvo las descargas a las 23:51 del día 20. Para evaluar la recuperación del río se necesitan mediciones posteriores.',
    place: 3,
    refs: [
      ['Gobierno de Santiago', review],
      [
        'Ministerio del Medio Ambiente · Medida 3 del 21 dic',
        'https://mma.gob.cl/emergencia-ambiental-en-los-bronces-presidente-kast-anuncia-nueve-medidas-para-enfrentar-sus-consecuencias/',
      ],
      ['Declaraciones de Kast · AP', response],
      ['Comunicado de la empresa', announcement('2026-12-21')],
      ['Expediente sancionatorio', sanctions],
    ],
  },
  {
    president: 4,
    date: '21 dic 2026',
    title: 'Dos campañas estudian el agua de riego y los cultivos',
    text: 'La Seremi de Agricultura RM encargó a ANAM el análisis de dos tomas de agua de cada uno de cuatro canales. En Curacaví y alrededores, el INTA y la Seremi de Salud RM empezaron a tomar muestras de hortalizas y suelos.',
    scope:
      'Las ocho tomas de agua aparecen en la Minuta 12 del día 22. El anuncio del INTA describe el muestreo y deja pendientes los resultados.',
    place: 'Riego y cultivos',
    refs: [
      ['ACHIPIA · Agua de riego', studyDocuments.channels],
      ['Estudio del INTA', studyDocuments.inta],
      ['Ver las ocho tomas', '/mediciones?estudio=anam'],
    ],
  },
  {
    president: 4,
    date: '22 dic 2026',
    title: 'El CDE anuncia una querella penal por las descargas de Los Bronces',
    text: 'El Consejo de Defensa del Estado informó que el 21 de diciembre presentó una querella contra dos gerentes ante el Cuarto Juzgado de Garantía de Santiago.',
    scope:
      'La querella busca establecer eventuales responsabilidades penales. El CDE también informó de una demanda de reparación ante el Segundo Tribunal Ambiental. La SMA sigue su propio procedimiento sancionatorio.',
    place: 2,
    company: {
      name: 'Anglo American Sur S.A.',
      role: 'Titular de la faena Los Bronces',
      context:
        'La acción informada por el CDE se dirige contra el gerente general de Los Bronces, la gerenta de Medio Ambiente y quienes resulten responsables.',
      source: ['Comunicado del CDE · 22 dic 2026', cdeComplaint],
    },
    refs: [
      ['Querella penal · CDE', cdeComplaint],
      ['Acciones penales y ambientales · CDE', cdeEnvironmentalAction],
    ],
  },
  {
    president: 4,
    date: '22 dic 2026',
    title: 'ACHIPIA estima la exposición al cadmio',
    text: 'La Minuta técnica 12 describe cómo ACHIPIA usó datos de agua de riego para estimar con un modelo la concentración de cadmio en lechuga.',
    scope:
      'La estimación es independiente del análisis de cobre en una lechuga que el Gobierno comunicó el 24 de diciembre.',
    place: 'Riego y cultivos',
    refs: [
      ['ACHIPIA · Minuta 12, p. 3', studyDocuments.model],
      ['Resultados y estudios de alimentos', '/alimentos?tab=alimentos'],
    ],
  },
  {
    president: 4,
    date: '22 dic 2026',
    title: 'Se publica el decreto de alerta sanitaria para toda la región',
    text: 'El Decreto 100 de Salud fijó un plazo de 45 días desde su publicación en el Diario Oficial. Abarca toda la Región Metropolitana y permite reforzar la vigilancia y la fiscalización.',
    scope:
      'El Ministerio anunció la alerta el 19 de diciembre. El plazo empezó el 22 y puede acortarse o prorrogarse según las condiciones sanitarias.',
    place: 'Región Metropolitana',
    refs: [
      ['Decreto 100 · Artículos primero y octavo', alertDecree],
      ['Anuncio del 19 dic · Minsal', health],
    ],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'ACHIPIA corrige el resultado de sulfato en dos canales',
    text: 'La mañana del 22, el sulfato superó la referencia de riego de 250 mg/L en Esperanza Bajo (334,6 mg/L) y en Mallarauco (323,95 mg/L). El primer resumen mencionaba un solo canal.',
    scope:
      'La minuta 14 rectifica el resumen de la 13. También entrega los resultados de la tarde del 22 y la mañana del 23. A las 05:43 del 23, Esperanza Bajo estaba seco.',
    place: 'Canales de riego',
    refs: [
      ['ACHIPIA · Minuta 13, pp. 9 y 10', morning22.source.pdf + '#page=9'],
      ['ACHIPIA · Minuta 14, p. 8', morning23.source.pdf + '#page=8'],
      ['Rectificación · p. 19', morning23.source.pdf + '#page=19'],
      ['Resultados por canal', '/mediciones?estudio=anam'],
    ],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'Se toman muestras de agua en tres canales por la tarde',
    text: 'El reporte identifica tomas en Las Mercedes a las 17:25, Mallarauco a las 18:20 y Lo Aguirre a las 19:40. El canal Esperanza Bajo estaba seco y su última muestra corresponde al 22 a las 17:40.',
    scope:
      'Gob.cl informó estas cifras como preliminares. Las de Esperanza Bajo corresponden a la misma toma que publicó ACHIPIA para el 22 por la tarde.',
    place: 'Canales de riego',
    refs: [
      ['Gob.cl · Reporte Mapocho', mapocho.url],
      ['Resultados preliminares', '/mediciones?estudio=pre'],
    ],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'Medio Ambiente reúne a un equipo asesor',
    text: 'El ministerio convocó a investigadores y representantes de la sociedad civil para evaluar los efectos de las descargas en el agua, los sedimentos y la vida acuática.',
    scope:
      'El ministerio prevé al menos dos meses de trabajo inicial y dos informes con riesgos y recomendaciones.',
    place: 'Cuenca del Mapocho',
    refs: [['Ministerio del Medio Ambiente', environmentalAdvisers]],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'La UC anuncia dos estudios sobre la vida en el Mapocho',
    text: 'Un equipo estudiará el bagrecito, un pez nativo, con muestras y registros anteriores a las descargas. Otro comparará los microorganismos del agua en zonas con y sin influencia directa de los vertimientos.',
    scope:
      'La Facultad de Ciencias Biológicas informó cómo investigará los cambios. Aún no entregó resultados de estos estudios.',
    place: 'Cuenca del Mapocho',
    refs: [['Facultad de Ciencias Biológicas UC', universitySurvey]],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'El Tribunal Ambiental inspecciona Los Bronces',
    text: 'El Segundo Tribunal Ambiental acudió a la faena para revisar las descargas al estero San Francisco y las obras de contención. El Consejo de Defensa del Estado había pedido medidas urgentes.',
    scope:
      'La visita permitió reunir antecedentes. El tribunal resolvió las medidas al día siguiente.',
    place: 'Los Bronces, Lo Barnechea',
    refs: [
      [
        'Inspección · Segundo Tribunal Ambiental',
        'https://tribunalambiental.cl/tribunal-realizo-visita-inspectiva-a-los-bronces-para-resolver-solicitud-de-medidas-cautelares-del-cde/',
      ],
      ['Resolución del 24 dic · Causa D-100-2026', courtOrder],
    ],
  },
  {
    president: 4,
    date: '23 dic 2026',
    title: 'Sernageomin ordena detener la producción en Los Bronces',
    text: 'El servicio constató que la empresa había detenido el ingreso de soluciones al tranque Pérez Caldera, pero aún tenía exigencias pendientes. La clausura temporal de la actividad productiva permite mantener el manejo del agua, el control de la emergencia y las labores de estabilidad del tranque.',
    scope:
      'El comunicado está fechado el 23 y se publicó el 24. Esta medida se suma a la paralización que la SMA solicitó el 19 de diciembre.',
    place: 'Los Bronces, Lo Barnechea',
    refs: [
      ['Sernageomin · Alcance de la medida provisional', miningClosure],
      ['Balance del 24 dic · Gobierno de Chile', mapocho.balance],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'Kast encabeza el Comité de Emergencia Ambiental',
    text: 'El presidente se reunió en La Moneda con ministros y subsecretarios para revisar las exigencias a Anglo American y la fiscalización de las descargas al estero San Francisco.',
    scope:
      'La reunión abordó el seguimiento de la emergencia. La autorización para reabrir una bocatoma corresponde a la autoridad sanitaria.',
    place: 'La Moneda, Santiago',
    refs: [
      ['Comité de Emergencia · Radio Pauta', emergencyCommittee],
      [
        'Reunión en La Moneda · 24 Horas',
        'https://www.24horas.cl/actualidad/nacional/kast-encabeza-comite-de-emergencia-ambiental',
      ],
      ['Balance del Gobierno', mapocho.balance],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'Tu Día difunde una tabla de Mallarauco en televisión',
    text: 'El programa mostró cifras atribuidas a la campaña del 11 de diciembre. La tabla indica 1,06 mg/L de manganeso en el canal Mallarauco.',
    scope:
      'El 24 corresponde a la difusión en televisión. Falta el informe original para verificar esa medición e incorporarla al gráfico de riego.',
    place: 'Canal Mallarauco',
    refs: [
      ['Canal 13 · Tu Día', studyDocuments.video],
      ['Revisar la tabla y el cálculo del 530 %', '/fuentes#once'],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'El Minsal autoriza reabrir Mallarauco',
    text: 'La bocatoma registró cuatro días consecutivos con niveles de metales bajo los límites de riego. La DGA informó que 18 de 19 bocatomas seguían cerradas.',
    scope:
      'El balance del 25 confirmó que la bocatoma reabrió el 24. Las 12:00 corresponden al reporte de la DGA. Se desconoce la hora efectiva de apertura y cuándo comenzó el riego.',
    place: 'Canal Mallarauco',
    refs: [
      ['DGA vía Gob.cl', mapocho.url],
      ['Autorización del Minsal', healthUpdate],
      ['Balance del 24', mapocho.balance],
      ['Confirmación de la reapertura · 25 dic', governmentUpdate25],
      ['Ver captaciones', '/alimentos?tab=captaciones'],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'El Gobierno informa un hallazgo de cobre en una lechuga',
    text: 'De las 12 muestras de suelo y hortalizas del 11 de diciembre, una de lechuga presentó más cobre de lo esperado. El Minsal pidió suspender la venta de lechugas regadas por surcos con agua del Mapocho.',
    scope:
      'El resultado no permite estimar qué porcentaje de las verduras resultó afectado. El Minsal aclaró que aún no se sabe si el cobre proviene del agua de riego o del suelo.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Balance oficial', mapocho.balance],
      ['Minsal · Fecha de la toma y medida preventiva', healthUpdate],
      ['Vocería', studyDocuments.briefing],
      ['Alcance de la medida', '/alimentos?tab=alimentos'],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'La SMA no observa nuevas descargas durante su visita',
    text: 'Según el balance del Gobierno, el 23 los fiscalizadores vieron descargas menores de líquido remanente. El 24 constataron en terreno que no había descargas al estero San Francisco en ese momento.',
    scope:
      'La inspección describe lo observado ese día. Para evaluar la recuperación del río se necesitan mediciones posteriores.',
    place: 'Estero San Francisco',
    refs: [
      ['Balance oficial · Estado de la emergencia', mapocho.balance],
      ['Seguimiento ordenado por el tribunal', courtOrder],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'Medio Ambiente y la ONU evalúan apoyo técnico',
    text: 'El ministerio y representantes de Naciones Unidas revisaron cómo reforzar el monitoreo del Mapocho y estudiar contaminantes en el agua, los suelos y los sedimentos.',
    scope:
      'La reunión exploró opciones de colaboración para recuperar los ecosistemas afectados.',
    place: 'Cuenca del Mapocho',
    refs: [['Ministerio del Medio Ambiente', environmentalCooperation]],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'La SISS actualiza los controles de la red de Aguas Cordillera',
    text: 'La edición del 24 registró manganeso total inferior a 0,016 mg/L en ocho tomas diarias del 20 y 21 y en siete de cada día del 22 y 23. La referencia para agua potable es 0,1 mg/L.',
    scope:
      'El 25, la SISS agregó dos resultados del 22 y tres del 23. La serie corresponde a la red de distribución de Las Condes, Lo Barnechea y Vitacura. No describe el agua cruda de San Enrique.',
    place: 'Red de agua potable',
    refs: [
      ['SISS · Comunicado actualizado', waterReport],
      ['Aguas Cordillera · Hoja1', waterSheet],
      ['SISS · Gráfico de manganeso, p. 1', waterCharts + '#page=1'],
      ['Resultados por comuna', '/mediciones?estudio=red'],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'El tribunal ordena monitorear el agua, los sedimentos y la fauna',
    text: 'El Segundo Tribunal Ambiental exigió a Anglo American Sur vigilar los esteros San Francisco y Yerba Loca y el Mapocho antes de la captación San Enrique. Ordenó una primera campaña en cinco días hábiles en los puntos accesibles con seguridad.',
    scope:
      'El tribunal dispuso medidas por iniciativa propia y acogió parte de lo solicitado por el Consejo de Defensa del Estado. Queda por resolver si hubo daño ambiental y quién sería responsable.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Segundo Tribunal Ambiental · Medidas de oficio', courtOrder],
      ['Expediente D-100-2026', 'https://causas.tribunalambiental.cl/causas/401146/ver'],
    ],
  },
  {
    president: 4,
    date: '25 dic 2026',
    title: 'El Gobierno anuncia que pedirá extender la paralización de Los Bronces',
    text: 'El Gobierno informó que la SMA pediría al Tribunal Ambiental renovar la medida el 26 de diciembre. La empresa había entregado cuatro de los 16 proyectos exigidos para reforzar la seguridad de la faena.',
    scope:
      'La solicitud se anunció el 25. La decisión del tribunal seguía pendiente. La clausura temporal dictada por Sernageomin es una medida distinta.',
    place: 'Los Bronces',
    refs: [
      ['Gobierno · Paralización y proyectos exigidos', governmentUpdate25],
      ['Clausura de la actividad productiva · Sernageomin', miningClosure],
    ],
  },
  {
    president: 4,
    date: '25 dic 2026',
    title: 'El Gobierno confirma la reapertura de Mallarauco en su primer balance del día',
    text: 'La bocatoma de Mallarauco reabrió el 24. El balance del 25 señaló que los análisis aún no permitían autorizar otras aperturas y que la alerta sanitaria seguía vigente en la Región Metropolitana.',
    scope:
      'Agricultura identificó a 36 productores de lechugas en 18 hectáreas. Trabajaba con ellos para certificar la eliminación de las lechugas regadas por surcos con agua del Mapocho.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Gobierno · Agua de riego y medidas preventivas', governmentUpdate25],
      ['Reporte Mapocho · Estado del día', mapocho.url],
      ['Decreto 100 · Plazo y condiciones', alertDecree],
    ],
  },
  {
    president: 4,
    date: '26 dic 2026',
    title:
      'La SMA presenta la solicitud para extender la paralización de Los Bronces',
    text: 'La Superintendencia del Medio Ambiente pidió al Segundo Tribunal Ambiental autorización para renovar la paralización por hasta 30 días corridos. La medida inicial llegaba hasta el 28 de diciembre.',
    scope:
      'El ingreso de la solicitud se confirmó el 26. A las 17:00 de ese día se comunicó la autorización del tribunal por 18 días, del 29 de diciembre al 15 de enero de 2027 inclusive. El Gobierno la informó el 27. La clausura de Sernageomin responde a motivos de seguridad minera y se tramita por separado.',
    place: 'Los Bronces',
    refs: [
      ['SMA · Ingreso y plazo solicitado', renewalRequest],
      [
        'Segundo Tribunal Ambiental · Autorización del 26',
        sma + '2072600009435',
      ],
      ['Gobierno · Prórroga informada el 27', mapocho.balance27],
      ['SMA · Diferencia con la medida de Sernageomin', renewalScope],
      ['Clausura temporal · Sernageomin', miningClosure],
    ],
  },
  {
    president: 4,
    date: '26 dic 2026',
    title: 'El Minsal acota la restricción de venta de lechugas a un predio',
    text: 'La medida sigue solo en el predio de María Pinto donde se detectó una lechuga con más cobre de lo esperado. Salud suspendió la restricción para los demás predios.',
    scope:
      'La muestra se tomó el 11 de diciembre y el resultado se informó el 24. Al 26 se esperaba el resultado de la contramuestra. El 27, Agricultura precisó que las cerca de 800 plantas eran para autoconsumo familiar y no se vendían. Ese dato no indica cuántas estaban afectadas. Se desconoce si el cobre provenía del agua de riego o del suelo.',
    place: 'María Pinto',
    refs: [
      ['Minsal · Alcance de la restricción', healthUpdate26],
      ['Gobierno · Ubicación del predio', governmentUpdate26],
      ['Gobierno · Autoconsumo familiar, 27 dic', mapocho.balance27],
      ['Resultado del estudio', '/alimentos?tab=alimentos'],
    ],
  },
  {
    president: 4,
    date: '26 dic 2026',
    title: 'La DGA confirma la reapertura de las 19 bocatomas de riego',
    text: 'Según el Gobierno, la apertura comenzó el 25 a las 21:50. La DGA confirmó su ejecución la mañana del 26. Mallarauco ya había reabierto el 24.',
    scope:
      'La decisión se basó en la comparación con registros históricos. La hora de inicio del riego en cada predio no está informada.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Gobierno · Reapertura de las 19 bocatomas', governmentUpdate26],
      ['Minsal · Antecedentes de la DGA', healthUpdate26],
      ['Riego y captaciones', '/alimentos?tab=captaciones'],
    ],
  },
  {
    president: 4,
    date: '28 dic 2026',
    title: 'La SMA renueva la paralización de Los Bronces y amplía el monitoreo',
    text: 'La SMA ordenó mantener detenida la producción del 29 de diciembre al 15 de enero de 2027 inclusive. El tribunal autorizó la prórroga el 26. Se permiten las tareas de control de la emergencia, seguimiento ambiental y seguridad minera.',
    scope:
      'La Resolución 3562 fija 30 días corridos para otras medidas de control y monitoreo. La SMA registró al menos 17 episodios de derrames o aportes al estero San Francisco desde el 25 de noviembre. Persistían aportes de solución con cobre (PLS) que quedó en los diques tras el derrame del 19 de diciembre. La Resolución 3563 cerró las medidas anteriores de MP-016 porque las de MP-018 cubren los mismos objetivos. Según la SMA, el riesgo persistía.',
    place: 'Los Bronces',
    refs: [
      ['SMA · Resolución 3562, plazos y excepciones, p. 13', order3562 + '#page=13'],
      ['SMA · Recuento acumulado y aportes residuales, p. 11', order3562 + '#page=11'],
      ['SMA · Estaciones de monitoreo, p. 17', order3562 + '#page=17'],
      ['SMA · Frecuencias y reportes, pp. 21 y 22', order3562 + '#page=21'],
      ['Tribunal · Autorización del 26', sma + '2072600009435'],
      ['Tribunal · Comunicado del 28', renewalCourt],
      ['SMA · Despacho de la notificación del 28 a las 22:31', notice3562],
      ['SMA · Resolución 3563, continuidad de los controles, pp. 3 a 5', order3563 + '#page=3'],
      ['Qué se debe medir y cuándo se informa', '/fuentes?seccion=los-bronces-y-la-fiscalizacion'],
    ],
  },
  {
    president: 4,
    date: '29 dic 2026',
    title: 'El Gobierno informa que persisten aportes al estero San Francisco',
    text: 'A las 07:00, el Gobierno informó que no había nuevas descargas. Según Sernageomin, seguían las filtraciones desde los diques y el contacto de agua del estero con líquido acumulado en la trampa de piedras.',
    scope:
      'En las inspecciones del 26 y 27, Anglo American estimó que por la trampa circulaban 10 litros de agua por segundo. Esa cifra no mide el caudal de solución minera pura. La SMA describió el contacto del agua con sedimentos y restos de la solución.',
    place: 'Estero San Francisco',
    refs: [
      ['Gobierno · Reporte Mapocho del 29, apartado 2', mapocho.url],
      ['SMA · Resolución 3562, considerandos 46 a 49, p. 11', order3562 + '#page=11'],
    ],
  },
]
