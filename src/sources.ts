import { sma } from './data'
import potable from '../public/data/resumen-potable.json' with { type: 'json' }
import update26 from './explorer/data/gob-2026-12-26.json' with { type: 'json' }
export const siss = 'https://www.siss.gob.cl/589/w3-article-24071.html'
export const order =
  'https://portal.sma.gob.cl/index.php/sma-dicta-nuevas-medidas-urgentes-a-anglo-american-por-contingencia-en-los-bronces-y-avanza-con-expediente-de-investigacion/'
export const charges =
  'https://portal.sma.gob.cl/index.php/sma-formula-cargos-a-anglo-american-los-bronces-por-descargas-al-estero-san-francisco-que-habrian-causado-dano-ambiental-y-por-el-reporte-tardio-e-incompleto-de-la-contingencia/'
export const caseTwo = 'https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538'
export const order3562 = sma + '2070600009450'
export const notice3562 = sma + '2070100009453'
export const order3563 = sma + '2070900009454'
export const renewalCourt =
  'https://tribunalambiental.cl/tribunal-renovo-hasta-el-15-de-enero-de-2027-la-paralizacion-de-los-bronces/'
export const renewalRequest =
  'https://pbs.twimg.com/media/Hadm193XMAA5F9Z.jpg?name=orig'
export const renewalScope =
  'https://pbs.twimg.com/media/Hadm2Z7WAAAAyFJ.jpg?name=orig'
export const smaCase2024 = 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/3981'
export const smaCharges2024 = sma + '2060100078469'
export const dgaReport2025 = 'https://interferencia.cl/sites/default/files/if_61.pdf'
export const sag = 'https://www.sag.gob.cl/'

export const response =
  'https://apnews.com/article/5de106cdb393157406f8d1440020e136'
export const criticism =
  'https://www.latercera.com/nacional/noticia/orrego-acusa-respuesta-tardia-del-gobierno-por-derrame-de-anglo-american-y-exige-revisar-la-rca-de-los-bronces/'
export const rca = sma + '2070300009338#page=6'
export const review =
  'https://www.gobiernosantiago.cl/2026/12/21/gobernador-orrego-y-alcaldes-de-la-cuenca-del-mapocho-solicitan-revisar-permiso-ambiental-de-los-bronces-ante-reiteradas-descargas/'
export const waterReport = 'https://www.siss.gob.cl/589/w3-article-24075.html'
export const waterSheet = potable.fuente
export const waterCharts =
  'https://www.siss.gob.cl/589/articles-24075_GraficosAA.pdf?ts=1798379871'
export const dgaCampaigns =
  'https://dga.mop.gob.cl/direccion-general-de-aguas-del-mop-ha-estado-desplegada-en-terreno-por-contingencia-de-los-bronces/'
export const deisWater =
  'https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html'
export const deisAnnouncement =
  'https://www.minsal.cl/minsal-habilita-plataforma-de-datos-intersectoriales-estandarizados-con-la-calidad-del-agua-del-rio-mapocho/'
export const dgaHistory = 'https://snia.mop.gob.cl/calidad-de-las-aguas/'
export const dgaHistoryNote =
  'https://dga.mop.gob.cl/datos-publicos-de-monitoreos-de-calidad-de-aguas-de-la-dga-permiten-comparar-niveles-actuales-e-historicos-de-rio-mapocho/'
export const gatesReopening =
  'https://dga.mop.gob.cl/uploads/sites/13/2026/12/Copia-de-res-ex-2469.pdf#page=2'
export const dgaLab = 'https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/'
// En el cliente solo se necesitan los enlaces a los originales.
export const dgaDecember29 = [428, 431, 432, 433, 439, 440].map((number) => ({
  report: number + '/26',
  pdf: dgaLab + 'api/informes/Informe%20de%20ensayo%20' + number + '-26.pdf',
}))
export const letter21 = sma + '2071300009408'
export const gates =
  'https://dga.mop.gob.cl/dga-ordena-el-cierre-de-bocatomas-del-rio-san-francisco-y-de-cauces-canales-o-sistemas-que-reciben-sus-aportes/'
export const gatesResolution =
  'https://dga.mop.gob.cl/uploads/sites/13/2026/12/Res-ex-2425-1.pdf'

export const miningMeasures =
  'https://www.sernageomin.cl/con-equipos-permanentes-en-los-bronces-ministerio-de-mineria-y-sernageomin-dan-plazo-hasta-el-22-de-diciembre-para-cumplir-medidas/'

export const catastro = 'https://www.sernageomin.cl/catastro-relaves.html'
export const sit = 'https://sit.siss.gob.cl'

export const cdeComplaint =
  'https://www.cde.cl/cde-presenta-querella-criminal-contra-gerentes-de-anglo-american-sur-por-el-delito-de-afectacion-grave-del-medio-ambiente/'
export const cdeEnvironmentalAction = 'https://www.cde.cl/ofensiva-judicial-del-cde-contra-anglo-american/'

export const alertDecree = 'https://www.bcn.cl/leychile/navegar?idNorma=1232026'
export const miningClosure =
  'https://www.sernageomin.cl/sernageomin-dispone-clausura-temporal-de-la-funcion-productiva-de-los-bronces-tras-incumplimientos-de-anglo-american/'
export const courtOrder =
  'https://tribunalambiental.cl/tribunal-decreta-de-oficio-medidas-cautelares-tras-vertimientos-de-minera-los-bronces/'
export const universitySurvey =
  'https://biologia.uc.cl/crisis-ambiental-por-vertimientos-al-rio-mapocho-profesores-enrico-rezende-y-rodrigo-de-la-iglesia-lideran-equipos-para-monitorear-impactos-a-la-biodiversidad/'
export const emergencyCommittee =
  'https://www.pauta.cl/actualidad/2026/12/24/kast-lidera-comite-de-emergencia-por-crisis-del-mapocho-para-revisar-medidas-exigidas-a-anglo-american.html'
export const healthUpdate =
  'https://www.minsal.cl/minsal-prohibe-venta-de-lechugas-regadas-con-agua-del-rio-mapocho-como-medida-preventiva-y-autoriza-la-apertura-de-la-bocatoma-mallarauco/'
export const governmentUpdate25 =
  'https://www.gob.cl/noticias/actualizacion-los-bronces-avanzan-las-medidas-de-seguridad-en-la/'
export const governmentUpdate26 = update26.bulletin
export const healthUpdate26 = update26.health
export const environmentalAdvisers =
  'https://mma.gob.cl/ministerio-del-medio-ambiente-reune-a-equipo-transversal-de-expertos-para-evaluar-impactos-de-las-descargas-de-los-bronces-en-el-rio-mapocho/'
export const environmentalCooperation =
  'https://mma.gob.cl/contingencia-ambiental-en-el-rio-mapocho-ministerio-del-medio-ambiente-se-reune-con-naciones-unidas-para-coordinar-asistencia-tecnica/'

export const universityFollowUp = [
  [
    'UC y TVN · El Monte, 24 dic 2026',
    'https://www.tvn.cl/programas/buenos-dias-a-todos/actualidad/mapocho-supera-16-veces-el-limite-de-manganeso-para-riego-los-resultados',
  ],
  [
    'UC y T13 · Peñaflor, 23 dic 2026',
    'https://www.t13.cl/noticia/nacional/los-metales-encontraron-medicion-agua-del-rio-mapocho-23-12-2026',
  ],
  [
    'ECIM UC · Estuario del Maipo, 24 dic 2026',
    'https://biologia.uc.cl/monitoreo-en-la-costa-de-la-provincia-de-san-antonio-desde-ecim-aun-no-hay-senales-de-contaminacion-en-el-estuario-del-rio-maipo/',
  ],
] as const
