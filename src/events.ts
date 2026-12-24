import { sma, health } from './data'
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
  miningMeasures,
  cdeComplaint,
  cdeEnvironmentalAction,
  gates,
  gatesResolution,
} from './sources'
export type Event = {
  president: number
  date: string
  title: string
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
      archive: [
        'Retrato de Trahar · Memoria 2001, p. 4',
        'https://www.sharedata.co.za/Data/000238/pdfs/ANGLO_areview_01.pdf#page=6',
      ],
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
      archive: [
        'Foto de Menéndez · Reporte 2007, p. 68',
        'https://chile.angloamerican.com/~/media/Files/A/Anglo-American-Group-v9/Chile/medios/reportes/chile-sd-report-2007-sp.pdf#page=68',
      ],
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
    date: '23 dic 2026',
    title: 'Se toman muestras de agua en tres canales',
    text: 'El reporte identifica tomas en Las Mercedes a las 17:25, Mallarauco a las 18:20 y Lo Aguirre a las 19:40. El canal Esperanza Bajo estaba seco y su última muestra corresponde al 22 a las 17:40.',
    scope:
      'El Reporte Mapocho consultado el 24 de diciembre presenta los resultados de ANAM como preliminares.',
    place: 'Canales de riego',
    refs: [
      ['Gob.cl · Reporte Mapocho', mapocho.url],
      ['Resultados preliminares', '/mediciones?estudio=pre'],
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
      'Las 12:00 corresponden al corte del reporte de la DGA. Falta confirmar la hora efectiva de apertura y el inicio del riego.',
    place: 'Canal Mallarauco',
    refs: [
      ['DGA vía Gob.cl', mapocho.url],
      ['Autorización del Minsal', mapocho.balance],
      ['Ver captaciones', '/alimentos?tab=captaciones'],
    ],
  },
  {
    president: 4,
    date: '24 dic 2026',
    title: 'El Gobierno informa un hallazgo de cobre en una lechuga',
    text: 'Una de las 12 muestras analizadas, una lechuga, presentó más cobre de lo esperado. El Minsal anunció que pedirá suspender la venta de lechugas regadas por surcos con agua de la cuenca del Mapocho.',
    scope:
      'El 24 es la fecha del anuncio. El balance no precisa cuándo se tomaron las muestras ni si el resultado se relaciona con el riego o el suelo.',
    place: 'Cuenca del Mapocho',
    refs: [
      ['Balance oficial', mapocho.balance],
      ['Vocería', studyDocuments.briefing],
      ['Alcance de la medida', '/alimentos?tab=alimentos'],
    ],
  },
]
