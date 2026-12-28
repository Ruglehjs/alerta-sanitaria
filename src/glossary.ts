// La ficha en Fuentes y la respuesta del chat comparten texto y referencia.
import {
  charges,
  gates,
  waterReport,
  waterCharts,
  alertDecree,
} from './sources'
import { irrigationStandard } from './rios/measurements'
import { ficha } from './data'

export const glossaryTitle = 'Glosario del agua'
const usgs = 'https://water.usgs.gov/nawqa/glos.html'
const snifa = 'https://snifa.sma.gob.cl/v2/Home/PreguntasFrecuentes'

export const glossary: {
  title: string
  terms: string[]
  excerpt: string
  meta: string
  document: string
}[] = [
  {
    title: 'Los Bronces',
    terms: ['mina los bronces', 'minera los bronces', 'faena los bronces'],
    excerpt:
      'Los Bronces es una faena minera en Lo Barnechea, Región Metropolitana. Según la SMA, su titular es Anglo American Sur S.A. El estero San Francisco recibe agua de este sector y es afluente del Mapocho.',
    meta: 'SMA · Formulación de cargos del 17 de diciembre de 2026',
    document: charges,
  },
  {
    title: 'SMA',
    terms: ['superintendencia del medio ambiente'],
    excerpt:
      'La Superintendencia del Medio Ambiente (SMA) fiscaliza el cumplimiento de las condiciones ambientales de los proyectos. Puede exigir medidas y abrir un procedimiento si detecta posibles incumplimientos.',
    meta: 'SMA · Funciones de la institución',
    document: 'https://portal.sma.gob.cl/index.php/que-es-la-sma/',
  },
  {
    title: 'DGA',
    terms: ['direccion general de aguas'],
    excerpt:
      'La Dirección General de Aguas (DGA) estudia y mide el agua en las fuentes naturales. También fiscaliza su uso. En el sitio puedes distinguir sus muestras de las que entrega una empresa.',
    meta: 'Dirección General de Aguas · Funciones',
    document: 'https://dga.mop.gob.cl/que-hacemos/funciones/',
  },
  {
    title: 'SISS',
    terms: ['superintendencia de servicios sanitarios'],
    excerpt:
      'La Superintendencia de Servicios Sanitarios (SISS) fiscaliza a las empresas de agua potable y alcantarillado. Para saber qué se midió en el agua distribuida, busca los controles de la red.',
    meta: 'Biblioteca del Congreso Nacional · Ley 18.902, artículo 2',
    document:
      'https://www.bcn.cl/leychile/Navegar?idNorma=30274&idVersion=2026-04-21',
  },
  {
    title: 'ACHIPIA',
    terms: ['agencia chilena para la inocuidad y calidad alimentaria'],
    excerpt:
      'La Agencia Chilena para la Inocuidad y Calidad Alimentaria (ACHIPIA) coordina el trabajo para prevenir riesgos en los alimentos. Estimar una exposición a partir del riego es distinto de analizar una hortaliza en el laboratorio.',
    meta: 'ACHIPIA · Qué hacemos',
    document: 'https://www.achipia.gob.cl/que-hacemos/',
  },
  {
    title: 'SNIFA',
    terms: ['sistema nacional de informacion de fiscalizacion ambiental'],
    excerpt:
      'El Sistema Nacional de Información de Fiscalización Ambiental (SNIFA) es el portal público de la SMA. Allí puedes revisar expedientes, informes y documentos. Fíjate en quién tomó la muestra y quién publicó el archivo.',
    meta: 'SMA · Preguntas frecuentes sobre el SNIFA',
    document: snifa,
  },
  {
    title: 'Sernageomin',
    terms: ['servicio nacional de geologia y mineria'],
    excerpt:
      'El Servicio Nacional de Geología y Minería fiscaliza la seguridad minera. Si lees que ordenó detener una operación, revisa qué labores cubre la medida. La SMA tiene una función distinta y fiscaliza las condiciones ambientales.',
    meta: 'Sernageomin · Misión y objetivos institucionales',
    document: 'https://www.sernageomin.cl/informacion-institucional/',
  },
  {
    title: 'SEA y SEIA',
    terms: [
      'sea',
      'seia',
      'servicio de evaluacion ambiental',
      'sistema de evaluacion de impacto ambiental',
      'evaluacion de impacto ambiental',
    ],
    excerpt:
      'El Servicio de Evaluación Ambiental (SEA) administra el Sistema de Evaluación de Impacto Ambiental (SEIA). Allí se revisan los posibles impactos de un proyecto antes de ejecutarlo. La fiscalización de las condiciones aprobadas viene después.',
    meta: 'Servicio de Evaluación Ambiental · Qué es el SEIA',
    document: 'https://www.sea.gob.cl/que-es-el-seia',
  },
  {
    title: 'RCA',
    terms: [
      'resolucion de calificacion ambiental',
      'resolucion ambiental',
      'permiso ambiental',
    ],
    excerpt:
      'La Resolución de Calificación Ambiental (RCA) indica si un proyecto se aprueba o se rechaza en la evaluación ambiental. Si se aprueba, fija condiciones. Hay que revisar esas condiciones para saber qué descargas permite.',
    meta: 'Servicio de Evaluación Ambiental · Guía de participación, glosario, p. 62',
    document:
      'https://www.sea.gob.cl/sites/default/files/imce/archivos/2023/09/14/Resolucion_202399101698_Guia_participacion_ciudadana_SEA.pdf#page=64',
  },
  {
    title: 'Formulación de cargos',
    terms: [
      'cargos',
      'formular cargos',
      'formulo cargos',
      'que se formulen cargos',
    ],
    excerpt:
      'La SMA comunica a la empresa qué incumplimientos le atribuye. La empresa puede presentar su defensa. Para saber si hubo sanción hay que consultar la resolución que termina el procedimiento.',
    meta: 'SMA · Cargos y plazo de descargos en Los Bronces',
    document: charges,
  },
  {
    title: 'Alerta sanitaria',
    terms: ['decreto de alerta sanitaria'],
    excerpt:
      'Es una medida que da facultades extraordinarias a la autoridad de salud. El decreto precisa dónde y por cuánto tiempo se aplican. Un anuncio o una solicitud por sí solos no indican que esté vigente.',
    meta: 'Biblioteca del Congreso Nacional · Decreto de alerta para la Región Metropolitana',
    document: alertDecree,
  },
  {
    title: 'Bocatoma',
    terms: ['bocatomas', 'compuerta de captacion'],
    excerpt:
      'Es una obra que permite sacar agua de un río o estero, por ejemplo para llevarla a un canal de riego. Cerrar la bocatoma interrumpe esa entrada de agua.',
    meta: 'Ministerio de Obras Públicas · Decreto 53, definiciones',
    document: 'https://www.bcn.cl/leychile/navegar?idNorma=1150576',
  },
  {
    title: 'Captación y agua cruda',
    terms: [
      'captacion',
      'agua cruda',
      'agua sin tratar',
      'san enrique',
      'bocatoma san enrique',
    ],
    excerpt:
      'La captación es el punto donde se recoge agua para tratarla. En San Enrique se mide agua cruda del Mapocho, antes del tratamiento. Para conocer el agua que se distribuye a los hogares hay que consultar la red de agua potable.',
    meta: 'SISS · Gráficos de captación y red',
    document: waterCharts,
  },
  {
    title: 'Red de agua potable',
    terms: [
      'agua de la llave',
      'red potable',
      'agua potable',
      'red de distribucion',
    ],
    excerpt:
      'Es el sistema que distribuye el agua tratada a los hogares. Una muestra de la red describe un lugar y una fecha. Una medición del río corresponde a otra etapa.',
    meta: 'SISS · Controles de agua potable',
    document: waterReport,
  },
  {
    title: 'Afluente',
    terms: ['afluentes', 'estero san francisco', 'san francisco'],
    excerpt:
      'Un afluente es un curso de agua que desemboca en otro. El San Francisco aporta agua al Mapocho. Por eso una medida aguas arriba puede importar también a quienes toman agua más abajo.',
    meta: 'DGA · Bocatomas del San Francisco y cauces conectados',
    document: gates,
  },
  {
    title: 'Cuenca',
    terms: ['cuenca hidrografica', 'cuencas'],
    excerpt:
      'Es el territorio donde el agua escurre hacia un punto común. Incluye el río y los cursos de agua que lo alimentan. El resultado de una estación describe ese punto y no toda la cuenca.',
    meta: 'Servicio Geológico de Estados Unidos · El ciclo del agua',
    document:
      'https://www.usgs.gov/water-science-school/science/el-ciclo-del-agua-water-cycle-spanish',
  },
  {
    title: 'Relave',
    terms: ['relaves', 'tranque de relaves', 'tranques de relaves'],
    excerpt:
      'El relave es una mezcla de agua y roca molida que queda al separar parte del mineral de interés. Un tranque sirve para depositarla. Para saber qué salió en un derrame hay que revisar el informe del hecho.',
    meta: 'Sernageomin · Preguntas frecuentes sobre relaves, p. 1',
    document:
      'https://www.sernageomin.cl/pdf/mineria/relaves/Preguntas-frecuentes-sobre-relaves.pdf#page=1',
  },
  {
    title: 'Vertimiento',
    terms: ['vertimientos', 'descarga', 'descargas', 'rebalse', 'derrame'],
    excerpt:
      'Un vertimiento es la descarga de un líquido al entorno. En un rebalse, el líquido supera la capacidad de la obra que lo contiene. En Los Bronces, la SMA distinguió el rebalse de las descargas posteriores.',
    meta: 'SMA · Fiscalización de Los Bronces, expediente MP-016-2026',
    document: ficha,
  },
  {
    title: 'Manganeso',
    terms: ['mn', 'manganeso total', 'manganeso disuelto'],
    excerpt:
      'El manganeso (Mn) es un metal que se encuentra en rocas y suelos. Puede pasar al agua. Una medición indica cuánto se encontró en la muestra. Por sí sola no identifica de dónde vino.',
    meta: 'ATSDR · Manganeso, qué es y cómo llega al ambiente',
    document: 'https://www.atsdr.cdc.gov/es/toxfaqs/es_tfacts151.html',
  },
  {
    title: 'Cobre',
    terms: ['cu', 'cobre total', 'cobre disuelto'],
    excerpt:
      'El cobre (Cu) es un metal. Puede llegar al agua desde fuentes naturales o por actividades humanas. Para investigar su origen hay que comparar puntos y fechas, además de revisar las posibles fuentes.',
    meta: 'ATSDR · Cobre, fuentes y presencia en el ambiente',
    document: 'https://www.atsdr.cdc.gov/es/toxfaqs/es_tfacts132.html',
  },
  {
    title: 'Arsénico',
    terms: ['arsenico total', 'arsenico disuelto', 'as'],
    excerpt:
      'El arsénico (As) es un elemento presente en las rocas. Puede llegar al agua de forma natural y también por actividades humanas. Para estudiar su origen conviene comparar puntos de la cuenca y registros anteriores al hecho investigado.',
    meta: 'ATSDR · Arsénico en el ambiente',
    document: 'https://atsdr.cdc.gov/es/toxfaqs/es_tfacts2.html',
  },
  {
    title: 'Cadmio',
    terms: ['cadmio total', 'cadmio disuelto', 'cd'],
    excerpt:
      'El cadmio (Cd) es un metal que se encuentra en distintos minerales. Para leer una cifra de cadmio fíjate en qué se analizó. La concentración en el agua de riego y el contenido de un alimento se miden por separado.',
    meta: 'ATSDR · Cadmio en el ambiente',
    document: 'https://atsdr.cdc.gov/es/toxfaqs/es_tfacts5.html',
  },
  {
    title: 'Plomo',
    terms: ['plomo total', 'plomo disuelto', 'pb'],
    excerpt:
      'El plomo (Pb) es un metal presente en rocas y suelos. También puede llegar al agua por actividades humanas. Para interpretar una muestra hay que identificar el punto, la fecha y el uso del agua.',
    meta: 'ATSDR · Plomo en el ambiente',
    document: 'https://atsdr.cdc.gov/es/toxfaqs/es_tfacts13.html',
  },
  {
    title: 'Oxígeno disuelto',
    terms: ['oxigeno en el agua', 'od'],
    excerpt:
      'Es el oxígeno que hay en el agua y que pueden usar los peces y otros organismos. Una concentración en mg/L indica cuánto hay en un litro. Un porcentaje de saturación usa otra escala.',
    meta: 'Servicio Geológico de Estados Unidos · Oxígeno disuelto',
    document:
      'https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water',
  },
  {
    title: 'Conductividad eléctrica',
    terms: ['conductividad', 'conductividad del agua', 'ce'],
    excerpt:
      'Indica qué tan bien conduce la electricidad el agua. Las sales disueltas influyen en el resultado. Si sube, hace falta analizar las sustancias por separado para saber cuál cambió.',
    meta: 'Servicio Geológico de Estados Unidos · Conductividad del agua',
    document:
      'https://www.usgs.gov/water-science-school/science/conductivity-electrical-conductance-and-water',
  },
  {
    title: 'Turbiedad',
    terms: ['turbidez', 'agua turbia', 'turbiedad del agua', 'ntu'],
    excerpt:
      'La turbiedad o turbidez indica cuánta luz dispersan las partículas del agua. Puede aumentar, por ejemplo, cuando el río arrastra sedimentos. Para medir metales disueltos hace falta otro análisis.',
    meta: 'Servicio Geológico de Estados Unidos · Turbiedad del agua',
    document:
      'https://www.usgs.gov/water-science-school/science/turbidity-and-water',
  },
  {
    title: 'Fracción total y disuelta',
    terms: [
      'total',
      'disuelto',
      'disuelta',
      'fraccion',
      'fraccion total',
      'fraccion disuelta',
      'total y disuelto',
      'total y disuelta',
    ],
    excerpt:
      'El total considera el metal disuelto y el asociado a partículas de la muestra. La fracción disuelta se mide después de filtrar el agua. Para comparar dos análisis, revisa que ambos midan la misma fracción.',
    meta: 'Servicio Geológico de Estados Unidos · Informe 00-422, análisis de metales, p. 25 del PDF',
    document:
      'https://pubs.usgs.gov/of/2000/ofr00-422/pdf/ofr00422.pdf#page=25',
  },
  {
    title: 'Parámetro',
    terms: [
      'parametros',
      'parametro del agua',
      'parametro de calidad',
      'que se mide',
    ],
    excerpt:
      'Es la característica que se mide. Por ejemplo, el pH describe la acidez y el cobre total indica la cantidad de ese metal en la muestra. Para comparar dos fechas, busca el mismo parámetro en el mismo punto.',
    meta: 'Alerta Sanitaria · Cómo leer las series y los colores',
    document: '/fuentes?seccion=como-leer-las-series-y-los-colores',
  },
  {
    title: 'Muestra puntual',
    terms: [
      'muestra',
      'muestras',
      'toma',
      'muestra de agua',
      'medicion puntual',
      'toma puntual',
    ],
    excerpt:
      'Es el agua que se recogió en un punto y momento determinados. Un resultado describe esa toma. Para saber si la situación cambió hay que revisar otras fechas del mismo lugar y estudio.',
    meta: 'Alerta Sanitaria · Mediciones y certificados',
    document: '/fuentes?seccion=mediciones-y-certificados',
  },
  {
    title: 'Máximo diario',
    terms: ['maximo del dia', 'maximos diarios', 'maxima diaria'],
    excerpt:
      'Es el valor más alto registrado durante el día en esa serie. No indica cuánto duró ese nivel ni cuál fue el promedio. Revisa si la ficha informa una hora puntual o un máximo diario.',
    meta: 'Alerta Sanitaria · Agua potable, riego y alimentos',
    document: '/fuentes?seccion=agua-potable-riego-y-alimentos',
  },
  {
    title: 'Signo menor que «<»',
    terms: ['menor que', 'signo menor que', 'simbolo menor que'],
    excerpt:
      'Si el informe dice «< 0,01 mg/L», la concentración está por debajo de 0,01 mg/L. Es un ejemplo. El signo no indica cuánto se encontró exactamente ni permite suponer que fue cero.',
    meta: 'Alerta Sanitaria · Cómo leer las series y los colores',
    document: '/fuentes?seccion=como-leer-las-series-y-los-colores',
  },
  {
    title: 'mg/L',
    terms: ['mgl', 'miligramos por litro', 'concentracion', 'mg por litro'],
    excerpt:
      'mg/L significa miligramos por litro. Indica qué cantidad de una sustancia hay en un litro de agua. Por ejemplo, 0,2 mg/L equivale a dos décimas de miligramo en un litro.',
    meta: 'Servicio Geológico de Estados Unidos · Glosario, Milligrams per liter',
    document: usgs,
  },
  {
    title: 'pH',
    terms: ['acidez', 'ph del agua'],
    excerpt:
      'El pH indica qué tan ácida o alcalina es el agua. En la escala habitual, 7 es neutro. Más abajo es más ácida y más arriba, más alcalina. El pH por sí solo no dice cuánto metal contiene.',
    meta: 'Servicio Geológico de Estados Unidos · Propiedades del agua, pH',
    document: 'https://water.usgs.gov/gotita/phdiagram.html',
  },
  {
    title: 'Límite de riego',
    terms: [
      'nch 1333',
      'nch1333',
      'norma de riego',
      'limite para riego',
      'referencia de riego',
    ],
    excerpt:
      'Es la referencia para evaluar el agua que se usa en cultivos. Cada parámetro tiene su propio límite o rango. Para el agua de la llave y los alimentos se necesitan otros análisis y referencias.',
    meta: 'NCh 1333 · Agua para riego, sección 6 y tabla 1',
    document: irrigationStandard + '#page=7',
  },
]
