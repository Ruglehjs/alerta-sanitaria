import { waterReport, dgaCampaigns, gates, miningMeasures, cdeComplaint, cdeEnvironmentalAction } from './sources'
import { siss, order, charges, criticism, response, review } from './sources'
import { alertDecree, courtOrder, emergencyCommittee, universitySurvey } from './sources'
import { environmentalAdvisers, environmentalCooperation, governmentUpdate25, healthUpdate } from './sources'
import { governmentUpdate26, healthUpdate26, renewalRequest } from './sources'
import { gore, health, ficha } from './data'
import { categories, newsPageSize, paginate } from './newsPages'
import type { Article } from './rios/model'
const editionDate = '2026-12-27'
const reports = [
  [
    "2026-12-26",
    "Prensa",
    "24 Horas · TVN",
    "Lo Barnechea, Vitacura y Las Condes presentaron una querella por las descargas",
    "TVN informó el sábado que los municipios acudieron a la justicia en Santiago para investigar a Anglo American Sur y a quienes autorizaron las descargas al San Francisco y al Mapocho. Las responsabilidades siguen por determinar.",
    "https://www.24horas.cl/actualidad/nacional/los-bronces-municipios-presentan-querella-criminal-contra-anglo",
  ],
  [
    "2026-12-25",
    "Prensa",
    "24 Horas · TVN",
    "Obras Públicas evalúa una propuesta para recuperar el Mapocho con apoyo del canal San Carlos",
    "Según TVN, investigadores de la Universidad de Chile presentaron el viernes una propuesta para aportar agua del Maipo al Mapocho y retirar sedimentos en el Parque Fluvial La Familia, en Quinta Normal. La iniciativa está en evaluación.",
    "https://www.24horas.cl/actualidad/nacional/las-alternativas-que-se-evaluan-para-recuperar-el-rio-mapocho-canal-san",
  ],
  [
    '2026-12-26',
    'Oficial',
    'Gobierno de Chile',
    'La DGA confirmó la reapertura de las 19 bocatomas de riego',
    'Según el Gobierno, la apertura comenzó el 25 a las 21:50 y la DGA confirmó su ejecución el 26. En San Enrique, el manganeso en agua cruda registró 0,601 mg/L a las 07:00, sobre la referencia de 0,6 mg/L para esa captación.',
    governmentUpdate26,
  ],
  [
    '2026-12-26',
    'Oficial',
    'Ministerio de Salud',
    'Salud mantiene la restricción de venta de lechugas solo en un predio',
    'El Minsal suspendió la medida para los demás predios. Una lechuga de la campaña del 11 de diciembre presentó más cobre de lo esperado. Al 26, seguía pendiente el resultado de la contramuestra.',
    healthUpdate26,
  ],
  [
    '2026-12-26',
    'Oficial',
    'Superintendencia del Medio Ambiente',
    'La SMA pidió extender hasta 30 días la paralización de Los Bronces',
    'La SMA presentó la solicitud al Segundo Tribunal Ambiental el 26 de diciembre. La medida vigente llega hasta el lunes 28. Para extenderla se necesita la autorización del tribunal.',
    renewalRequest,
  ],
  [
    '2026-12-26',
    'Empresa',
    'Anglo American',
    'Anglo American sostuvo que el tranque Pérez Caldera se mantiene estable',
    'La minera citó análisis de Arcadis actualizados al 22 de diciembre sobre la estabilidad física del tranque. El comunicado de la empresa no evalúa la calidad del agua del río ni autoriza la reapertura de Los Bronces.',
    'https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-26',
  ],
  [
    '2026-12-25',
    'Prensa',
    'Diario y Radio Universidad de Chile',
    'La U. de Chile y la UC ofrecieron sus laboratorios para estudiar el Mapocho',
    'Ambas universidades ofrecieron especialistas y equipos para obtener datos independientes y proponer medidas frente a las descargas. El anuncio describe el trabajo previsto, sin entregar nuevos resultados de laboratorio.',
    'https://radio.uchile.cl/2026/12/25/rectores-de-la-uch-y-la-uc-se-reunen-con-el-ministro-mas-y-ofrecen-ayuda-ante-crisis-ambiental/',
  ],
  [
    '2026-12-25',
    'Oficial',
    'Gobierno de Chile',
    'El primer balance del 25 confirmó la reapertura de Mallarauco',
    'El canal reabrió el 24 de diciembre. Al momento del balance seguían las demás restricciones de riego y la alerta sanitaria regional. La apertura de las otras bocatomas se autorizó esa noche.',
    governmentUpdate25,
  ],
  [
    '2026-12-25',
    'Prensa',
    'Diario y Radio Universidad de Chile',
    'El SAG pidió avisar si aparecen animales silvestres afectados en el Mapocho',
    'El servicio mantiene equipos en terreno. Pidió comunicar la ubicación de aves u otros animales con dificultades para desplazarse, sin acercarse ni manipularlos.',
    'https://radio.uchile.cl/2026/12/25/sag-monitorea-fauna-silvestre-del-rio-mapocho-y-pide-ayuda-para-ubicar-animales-afectados/',
  ],
  [
    '2026-12-24',
    'Oficial',
    'Ministerio de Salud',
    'Salud pidió suspender la venta de lechugas regadas por surcos con agua del Mapocho',
    'Una lechuga de la campaña del 11 de diciembre presentó más cobre de lo esperado. El Minsal indicó que se desconoce si el resultado se debe al agua de riego o al suelo.',
    healthUpdate,
  ],
  [
    '2026-12-24',
    'Oficial',
    'Ministerio del Medio Ambiente',
    'Medio Ambiente y la ONU evalúan apoyo para la recuperación del Mapocho',
    'La reunión abordó la vigilancia de la calidad del agua y el estudio de contaminantes en suelos y sedimentos. El ministerio también planteó la posibilidad de sumar especialistas internacionales.',
    environmentalCooperation,
  ],
  [
    '2026-12-24',
    'Oficial',
    'Segundo Tribunal Ambiental',
    'El tribunal exige a Anglo American monitorear la cuenca del Mapocho',
    'Ordenó tomar muestras de agua, sedimentos y organismos acuáticos y avisar de inmediato a los usuarios ante nuevas descargas. Son medidas preventivas mientras se investiga el posible daño ambiental.',
    courtOrder,
  ],
  [
    '2026-12-24',
    'Oficial',
    'Gobierno de Chile',
    'La SMA verificó en terreno el estado de las descargas al San Francisco',
    'El Gobierno informó que la SMA detectó descargas menores de líquido remanente el 23. En su visita del 24 no observó descargas al estero. Esa inspección por sí sola no acredita que el agua del río se haya recuperado.',
    'https://www.gob.cl/noticias/los-bronces-gobierno-presenta-querella-contra-anglo-american-y-o/',
  ],
  [
    '2026-12-24',
    'Empresa',
    'Anglo American',
    'Anglo American informa que mantendrá suspendida la operación de Los Bronces',
    'La minera señaló un plazo de 15 días hábiles desde el 24 de diciembre. Según la empresa, podría variar según el avance de las obras y la evaluación de las autoridades. No hay una fecha de reapertura confirmada en el comunicado.',
    'https://www.angloamerican.com/media/press-releases/2026/24-12-2026',
  ],
  [
    '2026-12-24',
    'Prensa',
    'Radio Pauta',
    'Kast revisó con sus ministros las medidas exigidas a Anglo American',
    'El mandatario encabezó un nuevo Comité de Emergencia. Las autoridades revisaron la fiscalización de la faena y el seguimiento del estero San Francisco.',
    emergencyCommittee,
  ],
  [
    '2026-12-24',
    'Universidad',
    'Centro de Ciencia del Clima y la Resiliencia (CR2)',
    'El CR2 comparó el deshielo de 2026 con el de otros años',
    'El equipo estimó que la nieve se derritió con rapidez en noviembre. En la salida de la cuenca, los caudales máximos observados en noviembre y diciembre quedaron por debajo de los de otros años. El estudio no atribuye responsabilidades por las descargas.',
    'https://www.cr2.cl/analisis-cr2-los-bronces-y-los-deshielos-de-2026-condiciones-hidrometeorologicas-excepcionales/',
  ],
  [
    '2026-12-23',
    'Oficial',
    'Ministerio del Medio Ambiente',
    'Un equipo asesor estudiará cuánto tiempo permanecen los metales en el río',
    'Medio Ambiente reunió a investigadores y representantes de la sociedad civil para evaluar los efectos de las descargas en el agua, los sedimentos y la vida acuática. El trabajo inicial durará al menos dos meses.',
    environmentalAdvisers,
  ],
  [
    '2026-12-23',
    'Universidad',
    'Facultad de Ciencias Biológicas UC',
    'La UC estudiará peces y microorganismos para evaluar cambios en el río',
    'Dos equipos compararán datos anteriores a las descargas y estudiarán zonas con distinta exposición. Entre los sitios previstos están Las Hualtatas y El Monte. La universidad aún no entregó resultados de estos estudios.',
    universitySurvey,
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
    '2026-12-23',
    'Universidad',
    'Universidad de Santiago de Chile',
    'La USACH presentó una simulación del recorrido del manganeso',
    'Académicos de Informática usaron mediciones públicas para estimar cómo se desplazó el manganeso por el Mapocho hasta la desembocadura del Maipo. El simulador indica la incertidumbre de sus estimaciones.',
    'https://informatica.usach.cl/academicos-del-diinf-desarrollan-simulacion-abierta-del-transporte-de-manganeso-en-la-cuenca-del-rio-mapocho/',
  ],
  [
    '2026-12-22',
    'Oficial',
    'Ministerio de Salud · Ley Chile',
    'El Diario Oficial publica el decreto de alerta sanitaria para la Región Metropolitana',
    'El Decreto 100, fechado el 19 de diciembre, fijó un plazo de 45 días desde la publicación del 22. El artículo octavo permite terminar la alerta antes o prorrogarla según las condiciones sanitarias.',
    alertDecree,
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
    'La planilla del 22 reunía 556 muestras de Las Condes, Lo Barnechea y Vitacura. Para el día 21 informaba siete resultados de manganeso total. El 24 la SISS agregó un octavo. Los ocho eran inferiores a 0,016 mg/L.',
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
    '2026-12-16',
    'Universidad',
    'Observatorio de Salud UDP',
    'La UDP reunió los antecedentes disponibles sobre el manganeso',
    'La nota del 15, difundida el 16, revisó comunicados y noticias de las primeras semanas. El Observatorio explicó por qué importan el lugar, la fecha y el laboratorio al comparar las cifras del río.',
    'https://observatoriosalud.udp.cl/indicador/contaminacion-del-mapocho-tres-semanas-de-incertidumbre-sobre-el-manganeso-y-la-salud/',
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

// La serie de seis campos conserva su formato original. El bot agrega el
// río, la consulta y la ubicación documental de cada noticia regional.
export function taggedArticles(source = latestFirst): Article[] {
  return source.filter(row => row[6] && row[6] !== 'mapocho').map(
    ([fecha, tipo, fuente, titulo, texto, url, caso, consulta, ubicacion]) => ({
      caso, fecha, tipo, fuente, titulo, texto, url, consulta, ubicacion,
      publicacion: fecha, documento: titulo,
    }),
  )
}

const mapochoNews = (source: string[][]) => source.filter(row => !row[6] || row[6] === 'mapocho')
const pageCount = (total: number) => Math.max(1, Math.ceil(total / newsPageSize))

export function newsPageCounts(source = latestFirst) {
  return Object.fromEntries(
    categories.map((filter) => [
      filter.toLowerCase(),
      pageCount(newsRows(filter, mapochoNews(source)).length),
    ]),
  )
}

export function selectNews(params: URLSearchParams, source = latestFirst) {
  return paginate(params, mapochoNews(source), editionDate)
}
export type NewsPage = ReturnType<typeof selectNews>
