import { waterReport, gates } from './sources'
import { siss, order, charges, criticism, response, review } from './sources'
import { gore, health, ficha } from './data'
const reports = [
  [
    '21',
    'Oficial',
    'SISS',
    'La SISS publica resultados de la red de agua potable',
    'En Las Condes, Lo Barnechea y Vitacura hay resultados de metales hasta el 19 de diciembre. Para el día 20, la planilla solo incluye mediciones en terreno. Los análisis de laboratorio de ese día estaban pendientes.',
    waterReport,
  ],
  [
    '20',
    'Oficial',
    'DGA',
    'Cierre de bocatomas del San Francisco y cauces conectados',
    'La DGA comunicó que el 19 de diciembre ordenó el cierre de las bocatomas del San Francisco y de los sistemas que reciben sus aguas. La resolución exenta N.º 2425 rige desde su notificación.',
    gates,
  ],
  [
    '21',
    'Oficial',
    'Gobierno de Santiago',
    'Gobernador y alcaldes solicitan revisar el permiso de 2007',
    'Tras reunirse con alcaldes de 17 comunas, el Gobierno Regional pidió al Ejecutivo evaluar la revisión de la autorización ambiental de la operación.',
    review,
  ],
  [
    '21',
    'Prensa',
    'Associated Press',
    'Kast pidió sanciones contra Anglo American',
    'El presidente informó que solicitó a los organismos fiscalizadores acelerar sus actuaciones. El resultado del proceso sigue pendiente.',
    response,
  ],
  [
    '19',
    'Prensa',
    'La Tercera',
    'Claudio Orrego cuestionó la respuesta del Gobierno',
    'El gobernador metropolitano acusó una reacción tardía y pidió revisar la resolución ambiental de Los Bronces.',
    criticism,
  ],

  [
    '21',
    'Empresa',
    'Anglo American vía Reuters',
    'La empresa informó el cese de las descargas',
    'Anglo American dijo que detuvo el episodio durante la noche del domingo. Esta declaración no acredita la recuperación del río.',
    'https://www.investing.com/news/stock-market-news/anglo-american-halts-discharges-from-los-bronces-mine-into-chiles-san-francisco-estuary-5098599',
  ],
  [
    '21',
    'Oficial',
    'SMA · SNIFA',
    'Se publicó el anexo del 20 de diciembre',
    'El expediente incluye la planilla y los informes de laboratorio entregados por Anglo American. Las muestras se tomaron el día anterior.',
    ficha,
  ],
  [
    '20',
    'Prensa',
    'Emol',
    'Cronología de la contingencia en Los Bronces',
    'El medio reconstruye los episodios desde noviembre y las medidas de las autoridades durante el fin de semana.',
    'https://www.emol.com/noticias/Economia/2026/12/20/1220427/foco-anglo-american-contaminacion-mapocho.html',
  ],
  [
    '19',
    'Oficial',
    'Minsal',
    'Alerta sanitaria en la Región Metropolitana',
    'Salud anunció que reforzaría la vigilancia del agua potable y la evaluación de frutas y hortalizas tras una nueva descarga.',
    health,
  ],
  [
    '19',
    'Oficial',
    'Sernageomin',
    'Medidas en faena con plazo al 22 de diciembre',
    'El servicio informó inspecciones permanentes y exigencias para el manejo de soluciones en el tranque Pérez Caldera.',
    'https://www.sernageomin.cl/con-equipos-permanentes-en-los-bronces-ministerio-de-mineria-y-sernageomin-dan-plazo-hasta-el-22-de-diciembre-para-cumplir-medidas/',
  ],
  [
    '17',
    'Oficial',
    'SMA',
    'Cargos por las descargas y por el reporte de la contingencia',
    'La SMA inició un procedimiento sancionatorio. La formulación de cargos es una etapa del proceso y aún no determina su resultado.',
    charges,
  ],
  [
    '15',
    'Oficial',
    'DGA',
    'La DGA detalló el monitoreo en terreno',
    'El organismo informó siete visitas desde fines de noviembre, además de sus controles regulares en la subcuenca.',
    'https://dga.mop.gob.cl/dga-mantiene-despliegue-en-terreno-para-fiscalizacion-vigilancia-y-monitoreo-de-los-recursos-hidricos/',
  ],
  [
    '15',
    'Oficial',
    'GORE Santiago',
    'Resultados de dos puntos del río Mapocho',
    'El Gobierno Regional publicó las concentraciones de manganeso medidas el 4 de diciembre en El Arrayán y Quinta Normal.',
    gore,
  ],
  [
    '14',
    'Oficial',
    'SISS',
    'Fiscalización de la red de agua potable',
    'La SISS describió las fuentes alternativas que usaba la sanitaria tras suspender la captación en San Enrique.',
    siss,
  ],
  [
    '07',
    'Oficial',
    'SMA',
    'Seguimiento diario del San Francisco',
    'La autoridad extendió el monitoreo hasta al menos siete días consecutivos después del cese total de las descargas.',
    order,
  ],
  [
    '04',
    'Oficial',
    'Municipalidad de Lo Barnechea',
    'Municipios pidieron información y plazos',
    'Lo Barnechea, Las Condes y Vitacura solicitaron avisos oportunos sobre las descargas y medidas preventivas.',
    'https://lobarnechea.cl/Noticias/alcaldes-piden-a-anglo-american-un-plazo-para-resolver-la-contingencia-en-el-mapocho-y-exigen-alertas-oportunas/',
  ],
]

export const categories = ['Todas', 'Oficial', 'Prensa', 'Empresa']
export function selectNews(params: URLSearchParams) {
  const filter =
    categories.find((x) => x.toLowerCase() === params.get('tipo')) ?? 'Todas'
  const rows = reports
    .filter(([, kind]) => filter === 'Todas' || kind === filter)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
  const pages = Math.ceil(rows.length / 5)
  const current = Math.min(
    pages,
    Math.max(1, Math.floor(Number(params.get('pagina')) || 1)),
  )
  return {
    filter,
    rows: rows.slice(5 * (current - 1), 5 * current),
    pages,
    current,
    total: rows.length,
  }
}
export type NewsPage = ReturnType<typeof selectNews>
