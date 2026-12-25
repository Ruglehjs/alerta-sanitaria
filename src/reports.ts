import { waterReport, dgaCampaigns, gates, miningMeasures, cdeComplaint, cdeEnvironmentalAction } from './sources'
import { siss, order, charges, criticism, response, review } from './sources'
import { gore, health, ficha } from './data'
import { categories, newsFilter, newsPageNumber, newsPageSize } from './newsPages'
const editionDate = '2026-12-24'
const reports = [
  [
    "2026-12-23",
    "Oficial",
    "Ministerio del Medio Ambiente",
    "Autoridades ambientales y Fundación Cosmos acuerdan reforzar el seguimiento del humedal Río Maipo",
    "La Seremi del Medio Ambiente de Valparaíso, el Servicio de Biodiversidad y Áreas Protegidas y Fundación Cosmos establecieron una mesa de trabajo en Santo Domingo para coordinar el seguimiento del estuario y comunicar eventuales alteraciones.",
    "https://mma.gob.cl/seremi-del-medio-ambiente-de-valparaiso-sbap-y-fundacion-cosmos-coordinan-acciones-preventivas-para-el-resguardo-del-humedal-rio-maipo/",
  ],
  [
    "2026-12-23",
    "Prensa",
    "CIPER Chile",
    "La SMA confirma una investigación anterior sobre Anglo American y el río San Francisco",
    "El superintendente confirmó a CIPER que la minera está incluida en una investigación reservada por un episodio de contaminación ocurrido el año anterior. La indagatoria continúa y las responsabilidades siguen por determinar.",
    "https://www.ciperchile.cl/2026/12/23/sma-confirma-que-investiga-a-anglo-american-por-contaminacion-de-agua-con-arsenico-y-manganeso-en-2025/",
  ],
  [
    "2026-12-23",
    "Prensa",
    "24 Horas · TVN",
    "Minería anuncia la clausura temporal de Los Bronces por decisión de Sernageomin",
    "El ministro de Minería informó que Sernageomin decidió clausurar la operación por incumplimientos de las exigencias de seguridad constatados durante la fiscalización. La medida queda condicionada al cumplimiento de las disposiciones pendientes.",
    "https://www.24horas.cl/actualidad/nacional/ministro-mas-por-los-bronces-sernageomin-decide-clausurar-la-operacion-mina",
  ],
  [
    "2026-12-23",
    "Prensa",
    "Diario Financiero",
    "El Tribunal Ambiental inspecciona Los Bronces para evaluar las cautelares solicitadas por el CDE",
    "Diario Financiero informó que el Segundo Tribunal Ambiental realizó una visita inspectiva para conocer las condiciones de la faena y las obras de contención. El tribunal aclaró que la diligencia no anticipaba su decisión sobre las cautelares.",
    "https://www.df.cl/empresas/mineria/sernageomin-decreta-clausura-de-los-bronces-ministro-mas-dijo-que-no-se",
  ],
  [
    "2026-12-23",
    "Oficial",
    "Gobierno de Santiago",
    "Gobernador y alcaldes rurales solicitan apoyo inmediato para los agricultores afectados",
    "El Gobierno de Santiago informó que, tras reunirse con agricultores, apicultores y regantes de Talagante, las autoridades locales solicitaron al Ejecutivo ayuda económica ante las pérdidas asociadas a la interrupción del riego.",
    "https://www.gobiernosantiago.cl/2026/12/23/gobernador-orrego-y-alcaldes-rurales-emplazan-al-ejecutivo-a-transparentar-las-mediciones-del-rio-mapocho-aguas-abajo/",
  ],
  [
    '2026-12-23',
    'Oficial',
    'Gob.cl · Reporte Mapocho',
    'El Gobierno informa sobre San Enrique y la descarga al estero San Francisco',
    'En el reporte del 23 de diciembre, la empresa señaló que a las 06:00 no se veía una descarga al estero San Francisco. La verificación de la SMA seguía pendiente.',
    'https://www.gob.cl/reportemapocho/',
  ],
  [
    '2026-12-22',
    'Oficial',
    'Ministerio del Medio Ambiente',
    'Comienza el monitoreo intensivo de los ecosistemas del Mapocho',
    'El MMA informó que el 22 de diciembre comenzó el monitoreo en la cuenca del Mapocho. El estudio incluirá las comunidades biológicas del agua y de los sedimentos del río. El comunicado describe el trabajo previsto y no entrega resultados de biodiversidad.',
    'https://mma.gob.cl/comienzan-monitoreos-intensivos-en-la-cuenca-del-rio-mapocho-tras-las-descargas-de-los-bronces-de-anglo-american/',
  ],
  [
    "2026-12-22",
    "Oficial",
    "Ministerio de Minería",
    "Minería y Medio Ambiente remiten antecedentes a Fiscalía por el tranque Pérez Caldera",
    "El Ministerio de Minería informó que ambas carteras enviaron antecedentes al Ministerio Público para investigar eventuales responsabilidades penales por el ingreso de soluciones al tranque.",
    "https://www.minmineria.gob.cl/?noticia=gobierno-remite-antecedentes-al-ministerio-publico-por-posibles-hechos-constitutivos-de-delito-en-los-bronces",
  ],
  [
    '2026-12-22',
    'Oficial',
    'SISS',
    'La SISS publica análisis de agua potable del 20 y 21 de diciembre',
    'La planilla actualizada incluye 556 muestras de Las Condes, Lo Barnechea y Vitacura. El día 21, los siete resultados de manganeso total en la red fueron inferiores a 0,016 mg/L.',
    waterReport,
  ],
  [
    '2026-12-22',
    'Oficial',
    'Dirección General de Aguas',
    'La DGA informa de 13 campañas de muestreo por la emergencia',
    'La DGA indicó dónde consultar los análisis de su laboratorio. Al 22 de diciembre encontramos siete informes de la emergencia con muestras de ríos, esteros y canales tomadas entre el 26 de noviembre y el 10 de diciembre.',
    dgaCampaigns,
  ],
  [
    '2026-12-22',
    'Prensa',
    '24 Horas · TVN',
    'TVN reporta un pH de 4,9 en el Mapocho cerca de su unión con el Maipo',
    'El equipo realizó una medición exploratoria de acidez. La nota no precisa el día ni la hora de la toma. El pH por sí solo no permite conocer la concentración de metales.',
    'https://www.24horas.cl/actualidad/nacional/mapocho-maipo-agua-acidez-los-bronces',
  ],
  [
    '2026-12-22',
    'Prensa',
    'La Tercera',
    'La SMA informa de un caudal de descarga de 10 litros por segundo el lunes 21',
    'Según La Tercera, el superintendente informó al Senado que los fiscalizadores observaron ese flujo la mañana del lunes. Anglo American sostiene que la descarga terminó la noche del domingo. El caudal indica volumen por tiempo y no permite calcular la concentración de metales.',
    'https://www.latercera.com/nacional/noticia/sma-realiza-tercera-denuncia-contra-anglo-american-por-presunta-informacion-falsa-derrame-del-sabado-continuo-hasta-el-lunes/',
  ],
  [
    '2026-12-22',
    'Oficial',
    'Consejo de Defensa del Estado',
    'El CDE pide la reparación del daño ambiental por las descargas de Los Bronces',
    'El Consejo informó de una demanda de reparación ante el Segundo Tribunal Ambiental. También pidió medidas urgentes para evitar nuevos derrames. Estas solicitudes siguen una vía distinta de la querella penal.',
    cdeEnvironmentalAction,
  ],
  [
    '2026-12-22',
    'Oficial',
    'Consejo de Defensa del Estado',
    'El CDE anuncia una querella penal contra dos gerentes de Los Bronces',
    'El Consejo informó que el 21 de diciembre presentó la querella ante el Cuarto Juzgado de Garantía de Santiago por presunta afectación grave del medio ambiente y presunta entrega maliciosa de información incompleta a la SMA. Las responsabilidades siguen por determinar.',
    cdeComplaint,
  ],
  [
    '2026-12-21',
    'Oficial',
    'Expediente de la SMA · SNIFA',
    'Piden verificar la descarga informada el 19 de diciembre y analizar sedimentos',
    'Un interesado pidió a la SMA que verifique el caudal y el volumen de la descarga reportada. También solicitó estudiar los sedimentos del lecho y las riberas del estero San Francisco y el río Mapocho y publicar los resultados.',
    'https://snifa.sma.gob.cl/General/Descargar/2061200101820',
  ],
  [
    '2026-12-21',
    'Oficial',
    'Municipalidad de María Pinto · SNIFA',
    'María Pinto pide monitoreo de aguas y sedimentos en la cuenca baja',
    'El municipio pidió ser reconocido como interesado en el procedimiento sancionatorio y solicitó que se monitoreen el tramo bajo del río Mapocho y bocatomas de riego como la del canal Las Mercedes.',
    'https://snifa.sma.gob.cl/General/Descargar/2061200101778',
  ],
  [
    '2026-12-20',
    'Oficial',
    'DGA',
    'Cierre de bocatomas del San Francisco y cauces conectados',
    'La DGA comunicó que el 19 de diciembre ordenó el cierre de las bocatomas del San Francisco y de los sistemas que reciben sus aguas. La resolución exenta N.º 2425 rige desde su notificación.',
    gates,
  ],
  [
    '2026-12-21',
    'Oficial',
    'Gobierno de Santiago',
    'Gobernador y alcaldes solicitan revisar el permiso de 2007',
    'El Gobierno Regional y alcaldes de 17 comunas pidieron al Ejecutivo evaluar la revisión de la autorización ambiental de Los Bronces y acordaron iniciar acciones legales conjuntas.',
    review,
  ],
  [
    '2026-12-21',
    'Prensa',
    'Associated Press',
    'Kast pidió sanciones contra Anglo American',
    'El presidente informó que solicitó a los organismos fiscalizadores acelerar sus actuaciones. El resultado del proceso sigue pendiente.',
    response,
  ],
  [
    '2026-12-19',
    'Prensa',
    'La Tercera',
    'Claudio Orrego cuestionó la respuesta del Gobierno',
    'El gobernador metropolitano acusó una reacción tardía y pidió revisar la resolución ambiental de Los Bronces.',
    criticism,
  ],

  [
    '2026-12-21',
    'Empresa',
    'Anglo American vía Reuters',
    'La empresa informó el cese de las descargas',
    'Anglo American dijo que detuvo el episodio durante la noche del domingo. Esta declaración no acredita la recuperación del río.',
    'https://www.investing.com/news/stock-market-news/anglo-american-halts-discharges-from-los-bronces-mine-into-chiles-san-francisco-estuary-5098599',
  ],
  [
    '2026-12-21',
    'Oficial',
    'SMA · SNIFA',
    'Se publicó el anexo del 20 de diciembre',
    'El expediente incluye la planilla y los informes de laboratorio entregados por Anglo American. Las muestras se tomaron el día anterior.',
    ficha,
  ],
  [
    '2026-12-21',
    'Oficial',
    'Ministerio de Minería',
    'Comité de expertos inicia su trabajo por Los Bronces',
    'El comité se reunió por primera vez el 21 de diciembre en Santiago para evaluar cómo controlar la contingencia en la faena y prevenir nuevos vertimientos.',
    'https://www.minmineria.gob.cl/?noticia=ministro-daniel-mas-encabezo-comite-de-expertos-para-evaluar-y-levantar-medidas-urgentes-frente-a-emergencia-de-los-bronces',
  ],
  [
    '2026-12-21',
    'Oficial',
    'Delegación Presidencial RM',
    'Delegación solicita activar la emergencia agrícola',
    'La Delegación informó que pidió al Ministerio de Agricultura una declaración para toda la Región Metropolitana, con el fin de apoyar a los productores que quedaron sin agua para riego.',
    'https://dprmetropolitana.dpr.gob.cl/2026/12/21/delegacion-presidencial-rm-gestiona-emergencia-agricola-regional-por-restriccion-de-riego-en-el-rio-san-francisco/',
  ],
  [
    '2026-12-21',
    'Prensa',
    'Diario Financiero',
    'La SMA cita a cuatro ejecutivos por las descargas',
    'Diario Financiero informó que la autoridad convocó a la presidenta ejecutiva interina de Anglo American en Chile y a tres responsables de la faena para el 22 de diciembre.',
    'https://www.df.cl/empresas/medio-ambiente/sma-escala-investigacion-y-cita-a-declarar-por-primera-vez-a-la-ceo-de',
  ],
  [
    '2026-12-21',
    'Oficial',
    'Cámara de Diputadas y Diputados',
    'Comisión de Minería pide a la SISS antecedentes de abastecimiento',
    'En un oficio del 21 de diciembre, la comisión pidió información sobre los análisis del agua captada para potabilización, la continuidad del suministro y las medidas de fiscalización.',
    'https://www.camara.cl/verDoc.aspx?prmID=288818&prmTipo=DOCUMENTOOFICIOCOMISION#page=1',
  ],
  [
    '2026-12-20',
    'Prensa',
    'Emol',
    'Cronología de la contingencia en Los Bronces',
    'El medio reconstruye los episodios desde noviembre y las medidas de las autoridades durante el fin de semana.',
    'https://www.emol.com/noticias/Economia/2026/12/20/1220427/foco-anglo-american-contaminacion-mapocho.html',
  ],
  [
    '2026-12-19',
    'Oficial',
    'Minsal',
    'Alerta sanitaria en la Región Metropolitana',
    'Salud anunció que reforzaría la vigilancia del agua potable y la evaluación de frutas y hortalizas tras una nueva descarga.',
    health,
  ],
  [
    '2026-12-19',
    'Oficial',
    'Sernageomin',
    'Paralización temporal y medidas en Los Bronces',
    'Sernageomin informó que el Segundo Tribunal Ambiental autorizó la paralización solicitada por la SMA. El servicio fijó el 22 de diciembre como plazo para medidas correctivas en Pérez Caldera.',
    miningMeasures,
  ],
  [
    '2026-12-17',
    'Oficial',
    'Municipalidad de Lo Barnechea',
    'Lo Barnechea publica un segundo muestreo en tres sectores de la cuenca',
    'En la muestra del 1 de diciembre de Camino El Bajo, en el río Mapocho, el municipio informó 8,233 mg/L de manganeso. El estudio de AirTestLab también cubrió dos puntos del río San Francisco.',
    'https://lobarnechea.cl/Noticias/nuevo-informe-municipal-revela-que-concentracion-de-manganeso-en-la-cuenca-del-rio-mapocho-aumento-hasta-un-434-cinco-dias-despues-de-la-emergencia-ambiental/',
  ],
  [
    '2026-12-17',
    'Oficial',
    'SMA',
    'Cargos por las descargas y por el reporte de la contingencia',
    'La SMA inició un procedimiento sancionatorio. La formulación de cargos es una etapa del proceso y aún no determina su resultado.',
    charges,
  ],
  [
    '2026-12-15',
    'Oficial',
    'DGA',
    'La DGA detalló el monitoreo en terreno',
    'El organismo informó siete visitas desde fines de noviembre, además de sus controles regulares en la subcuenca.',
    'https://dga.mop.gob.cl/dga-mantiene-despliegue-en-terreno-para-fiscalizacion-vigilancia-y-monitoreo-de-los-recursos-hidricos/',
  ],
  [
    '2026-12-15',
    'Oficial',
    'GORE Santiago',
    'Resultados de dos puntos del río Mapocho',
    'El Gobierno Regional publicó las concentraciones de manganeso medidas el 4 de diciembre en El Arrayán y Quinta Normal.',
    gore,
  ],
  [
    '2026-12-14',
    'Oficial',
    'SISS',
    'Fiscalización de la red de agua potable',
    'La SISS describió las fuentes alternativas que usaba la sanitaria tras suspender la captación en San Enrique.',
    siss,
  ],
  [
    '2026-12-07',
    'Oficial',
    'SMA',
    'Seguimiento diario del San Francisco',
    'La autoridad extendió el monitoreo hasta al menos siete días consecutivos después del cese total de las descargas.',
    order,
  ],
  [
    '2026-12-04',
    'Oficial',
    'Municipalidad de Lo Barnechea',
    'Municipios pidieron información y plazos',
    'Lo Barnechea, Las Condes y Vitacura solicitaron avisos oportunos sobre las descargas y medidas preventivas.',
    'https://lobarnechea.cl/Noticias/alcaldes-piden-a-anglo-american-un-plazo-para-resolver-la-contingencia-en-el-mapocho-y-exigen-alertas-oportunas/',
  ],
]

export { categories, newsPageSize }

const latestFirst = [...reports].sort((a, b) => b[0].localeCompare(a[0]))

export function newsRows(filter: string, source = latestFirst) {
  return filter === 'Todas'
    ? source
    : source.filter(([, kind]) => kind === filter)
}

const pageCount = (total: number) => Math.max(1, Math.ceil(total / newsPageSize))

export function newsPageCounts(source = latestFirst) {
  return Object.fromEntries(
    categories.map((filter) => [
      filter.toLowerCase(),
      pageCount(newsRows(filter, source).length),
    ]),
  )
}

export function selectNews(params: URLSearchParams, source = latestFirst) {
  const filter = newsFilter(params)
  const rows = newsRows(filter, source)
  const pages = pageCount(rows.length)
  const current = newsPageNumber(params, pages)
  const ranges: [string, string][] = []
  for (let start = 0; start < rows.length; start += newsPageSize) {
    const end = Math.min(start + newsPageSize, rows.length) - 1
    ranges.push([rows[end][0], rows[start][0]])
  }
  return {
    editionDate,
    filter,
    rows: rows.slice(newsPageSize * (current - 1), newsPageSize * current),
    ranges,
    pages,
    current,
    total: rows.length,
  }
}
export type NewsPage = ReturnType<typeof selectNews>
