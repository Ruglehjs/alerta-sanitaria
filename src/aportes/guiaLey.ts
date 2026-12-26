import { rca, review } from '../sources'
import { lawSummary, lawTitle } from './ley'
import type { Summary } from './resumen'

export const lawSource = 'https://www.bcn.cl/leychile/navegar?idNorma=30667'
export const lawVersion = lawSource + '&idVersion=2026-11-01'
const followUp = 'https://snifa.sma.gob.cl/SeguimientoAmbiental'

type Reading = Pick<
  Summary,
  'titulo' | 'resumen' | 'alcance' | 'rotulo' | 'filas' | 'referencia'
>

export const overview: Reading = {
  titulo: lawTitle,
  resumen: lawSummary,
  alcance:
    'Una muestra del río por sí sola no identifica quién hizo una descarga. Tampoco indica si el agua de la llave o los alimentos son seguros.',
  rotulo: 'Qué distingue la ley',
  filas: [
    { etiqueta: 'Norma primaria', valor: 'Salud de las personas' },
    { etiqueta: 'Norma secundaria', valor: 'Medio ambiente' },
    { etiqueta: 'Norma de emisión', valor: 'Límite en la descarga' },
  ],
  referencia: 'Ley 19.300 · Art. 2, letras n), ñ) y o), y art. 31 bis',
}

type Topic = Reading & {
  id: string
  lugar?: string
  detalles?: string[]
  enlaces: [string, string][]
}

export const topics: Topic[] = [
  {
    id: 'informes',
    titulo: '¿Cómo pido los análisis de agua?',
    resumen:
      'En el Portal de Transparencia, elige la institución que tiene los documentos. El Ministerio del Medio Ambiente administra la información de los programas de control de calidad del agua.',
    alcance:
      'En el portal de la Superintendencia del Medio Ambiente (SMA) también puedes buscar informes de seguimiento que entregaron las empresas.',
    rotulo: 'Qué puedes pedir',
    filas: [
      { etiqueta: 'Resultados por fecha', valor: 'Planillas' },
      { etiqueta: 'Análisis de laboratorio', valor: 'Certificados' },
      { etiqueta: 'Controles de la autoridad', valor: 'Informes' },
    ],
    referencia: 'Ley 19.300 · Arts. 31 bis, letras a) a d), y 33 · Ley 20.285',
    enlaces: [
      [
        'Solicitar información pública',
        'https://www.consejotransparencia.cl/solicitud-informacion/',
      ],
      ['Buscar informes de seguimiento en la SMA', followUp],
    ],
  },
  {
    id: 'cuenca',
    lugar: 'Cuenca del río Maipo',
    titulo: '¿Qué pasa con el cobre y el manganeso en el Mapocho y el Maipo?',
    resumen:
      'El Decreto 53 protege los ecosistemas de la cuenca del Maipo, que incluye al Mapocho. El cobre y el manganeso no están entre los 12 parámetros que controla esa norma secundaria.',
    detalles: [
      'El decreto fija niveles por tramo. Una toma del río o de una captación antes del tratamiento es distinta de una muestra de la red de agua potable.',
    ],
    alcance:
      'Una muestra aislada no basta para concluir que se superó esa norma. Para riego, la NCh 1333 sí incluye ambos metales. Esa comparación no evalúa el agua potable ni los alimentos.',
    rotulo: 'Para qué sirve cada referencia',
    filas: [
      { etiqueta: 'Decreto 53/2013', valor: 'Ecosistemas' },
      { etiqueta: 'NCh 1333, tabla 1', valor: 'Riego' },
    ],
    referencia: 'Ley 19.300 · Art. 2 ñ) · D.S. 53/2013, arts. 4 a 7',
    enlaces: [
      [
        'Decreto 53 · Tablas 1 y 2 y artículos 6 y 7',
        'https://www.bcn.cl/leychile/navegar?idNorma=1063954&idVersion=2020-05-04',
      ],
      [
        'Ministerio del Medio Ambiente · Los 12 parámetros',
        'https://biodiversidadrm.mma.gob.cl/ecosistemas-acuaticos/nsca-rio-maipo/',
      ],
      [
        'NCh 1333 · Tabla 1, página 8 del PDF',
        'https://radiojgm.uchile.cl/wp-content/uploads/2021/12/NCh1333-1978_Mod-1987.pdf#page=8',
      ],
    ],
  },
  {
    id: 'controles',
    titulo: '¿Cómo reviso los controles de una minera?',
    resumen:
      'Busca el proyecto en el registro de la Superintendencia del Medio Ambiente (SMA). Su Resolución de Calificación Ambiental (RCA) indica qué condiciones debe cumplir la empresa.',
    detalles: [
      'Un proyecto minero sujeto a evaluación requiere un Estudio de Impacto Ambiental si, por ejemplo, sus descargas generan un riesgo para la salud o si afecta de forma negativa y significativa la cantidad y calidad del agua. El estudio debe incluir un plan de seguimiento.',
    ],
    alcance:
      'Compara esas exigencias con los informes de la empresa. Que la SMA los publique no acredita cumplimiento. Para ver qué verificó la autoridad, busca las fiscalizaciones finalizadas.',
    rotulo: 'Tres documentos distintos',
    filas: [
      { etiqueta: 'Qué se exigió', valor: 'Permiso ambiental' },
      { etiqueta: 'Qué informó la empresa', valor: 'Seguimiento' },
      { etiqueta: 'Qué revisó la autoridad', valor: 'Fiscalización' },
    ],
    referencia:
      'Ley 19.300 · Arts. 10 i), 11 a) y b), 12 f), 24, 25 quáter y 64',
    enlaces: [
      [
        'SMA · Buscar el permiso ambiental',
        'https://snifa.sma.gob.cl/Instrumento/Index/1',
      ],
      ['SMA · Informes entregados por las empresas', followUp],
      [
        'SMA · Fiscalizaciones finalizadas',
        'https://snifa.sma.gob.cl/Fiscalizacion',
      ],
    ],
  },
  {
    id: 'permiso',
    lugar: 'Los Bronces · Lo Barnechea',
    titulo: '¿Qué se pidió revisar en Los Bronces?',
    resumen:
      'El 21 de diciembre de 2026, el Gobierno de Santiago informó que el gobernador y alcaldes pidieron al Gobierno central evaluar la revisión del permiso de 2007. El comunicado no acredita que se haya modificado.',
    detalles: [
      'Según la Superintendencia del Medio Ambiente (SMA), la Resolución de Calificación Ambiental (RCA) 3159/2007 aprobó operar sin descargar aguas de proceso a los cauces. Ante un corte prolongado de energía, la excepción exigía neutralizar el drenaje, controlar la descarga y registrar el caudal de forma continua.',
      'Al ordenar medidas urgentes el 2 de diciembre de 2026, la SMA señaló que el vertimiento del 25 de noviembre no se ajustó a esa excepción. Esa resolución no es una sanción definitiva.',
    ],
    alcance:
      'La revisión es excepcional. Puede proceder, por ejemplo, si durante la ejecución cambia sustancialmente una variable del plan de seguimiento usada para fijar las condiciones del permiso.',
    rotulo: 'Desarrollo Los Bronces',
    filas: [
      { etiqueta: 'Permiso ambiental', valor: 'RCA 3159/2007' },
      { etiqueta: 'Comunicado regional', valor: '21 dic 2026' },
    ],
    referencia: 'Ley 19.300 · Arts. 24 y 25 quinquies · Gobierno de Santiago',
    enlaces: [
      ['Gobierno de Santiago · Solicitud del 21 de diciembre', review],
      ['SMA · Resolución 3291, considerandos 14 a 17, páginas 6 y 7', rca],
      [
        'Servicio de Evaluación Ambiental · Revisiones de permisos',
        'https://seia.sea.gob.cl/busqueda/buscarActionRevisionRCA.php',
      ],
    ],
  },
  {
    id: 'denuncia',
    titulo: '¿Dónde denuncio una posible infracción?',
    resumen:
      'Puedes denunciar ante la Superintendencia del Medio Ambiente (SMA) los hechos que le corresponde fiscalizar. La municipalidad también recibe denuncias ambientales y las envía a la SMA.',
    alcance:
      'Describe lo que observaste, dónde y cuándo ocurrió. Una denuncia no demuestra una infracción. Enviar un aporte a este sitio no presenta una denuncia ante la autoridad.',
    rotulo: 'Canales oficiales',
    filas: [
      { etiqueta: 'Portal de la SMA', valor: 'Con ClaveÚnica' },
      { etiqueta: 'Municipalidad', valor: 'Deriva a la SMA' },
    ],
    referencia: 'Ley 19.300 · Arts. 64 y 65 · Portal de denuncias de la SMA',
    enlaces: [
      [
        'SMA · Cómo presentar una denuncia',
        'https://portal.sma.gob.cl/index.php/portal-ciudadano/denuncia/',
      ],
      [
        'SMA · Competencias y requisitos',
        'https://portal.sma.gob.cl/index.php/preguntas-frecuentes/',
      ],
    ],
  },
  {
    id: 'reparacion',
    titulo: '¿Quién debe reparar un daño ambiental?',
    resumen:
      'Para la ley, el daño ambiental es un deterioro significativo del medio ambiente. Quien lo cause por negligencia o de forma intencional debe repararlo a su costo, si es posible.',
    detalles: [
      'Cualquier persona puede presentar antecedentes a la municipalidad de la comuna donde se desarrolla la actividad y pedirle que ejerza la acción de reparación en su nombre.',
    ],
    alcance:
      'La reparación busca recuperar el ambiente afectado. La persona directamente afectada puede pedir una indemnización por sus perjuicios. Una medición por sí sola no determina responsabilidades.',
    rotulo: 'Qué se puede pedir',
    filas: [
      { etiqueta: 'Por el daño al ambiente', valor: 'Reparación' },
      { etiqueta: 'Por perjuicios propios', valor: 'Indemnización' },
    ],
    referencia: 'Ley 19.300 · Art. 2 e) y s), y arts. 3, 51, 53 y 54',
    enlaces: [
      ['LeyChile · Título III, responsabilidad por daño ambiental', lawVersion],
    ],
  },
]
