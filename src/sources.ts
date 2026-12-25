import { sma } from './data'
import potable from '../public/data/resumen-potable.json' with { type: 'json' }
export const siss = 'https://www.siss.gob.cl/589/w3-article-24071.html'
export const order =
  'https://portal.sma.gob.cl/index.php/sma-dicta-nuevas-medidas-urgentes-a-anglo-american-por-contingencia-en-los-bronces-y-avanza-con-expediente-de-investigacion/'
export const charges =
  'https://portal.sma.gob.cl/index.php/sma-formula-cargos-a-anglo-american-los-bronces-por-descargas-al-estero-san-francisco-que-habrian-causado-dano-ambiental-y-por-el-reporte-tardio-e-incompleto-de-la-contingencia/'
export const caseTwo = 'https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538'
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
  'https://www.siss.gob.cl/589/articles-24075_grafico.pdf?ts=1797946030'
export const dgaCampaigns =
  'https://dga.mop.gob.cl/direccion-general-de-aguas-del-mop-ha-estado-desplegada-en-terreno-por-contingencia-de-los-bronces/'
export const dgaLab = 'https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/'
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
