import { sma } from './data'

export const minePhoto = {
  name: 'Campamento minero en Los Bronces',
  author: 'ErwinWoenckhaus',
  year: 2014,
  page: 'https://commons.wikimedia.org/wiki/File:Campamento_minero.JPG',
  license: 'https://creativecommons.org/licenses/by-sa/3.0/',
}

// Retratos de referencia publicados por las entidades indicadas. No son
// fotografías del día del hito. Las fechas y los cargos se documentan aparte.
const committee =
  'https://chile.angloamerican.com/es-es/acerca-de-nosotros/quienes-somos/equipo-de-liderazgo'
const gallery =
  'https://chile.angloamerican.com/~/media/Images/A/Anglo-American-Group-v9/Chile/acerca-de-nosotros/comite-ejecutivo/'
const council = 'https://consejominero.cl/nosotros/directorio/'

export const companyPhotos = {
  quinones: {
    name: 'Ignacio Quiñones',
    source: 'Enel Chile',
    page: 'https://www.enel.cl/es/inversionistas/inversionistas-enel-generacion/filiales/pehuenche-sa/directorio-pehuenche/ignacio-quinones.html',
    image:
      'https://www.enel.cl/content/enel-cl/es/megamenu/inversionistas/inversionistas-enel-generacion/filiales/pehuenche-sa/directorio-pehuenche/ignacio-quinones/_jcr_content/carousel/items/image.img.jpg/1627632869723.jpg',
  },
  roman: {
    name: 'Juan Carlos Román',
    source: 'TIMining',
    page: 'https://www.timining.com/nosotros/',
    image:
      'https://www.timining.com/content/uploads/juan-carlos-roman-timining-8.webp',
  },
  subiabre: {
    name: 'Rodrigo Subiabre',
    source: 'Minería y Futuro',
    page: 'https://www.mineriayfuturo.cl/noticias/rodrigo-subiabre-de-anglo-american-hoy-nuestro-enfoque-hacia-la-innovacion-es-mas-colaborativo-y-participativo/',
    image:
      'https://i0.wp.com/www.mineriayfuturo.cl/wp-content/uploads/2023/10/subiabre2-e1698075932209.png?fit=768%2C432&ssl=1',
  },
  hidalgo: {
    name: 'Patricio Hidalgo',
    source: 'Consejo Minero',
    page: council,
    image:
      'https://consejominero.cl/wp-content/uploads/2025/01/patricio-hidalgo.webp',
  },
  barha: {
    name: 'Arman Barha',
    source: 'Anglo American',
    page: committee,
    image:
      gallery +
      'arman-barha-vicepresidente-tecnico-thumbnail-image.jpg?h=215&iar=0&w=270',
  },
  martinich: {
    name: 'Benjamín Martinich',
    source: 'Anglo American',
    page: committee,
    image: gallery + 'benjamin-martinich-02.webp?iar=0',
  },
  rau: {
    name: 'Felipe Rau',
    source: 'Anglo American',
    page: committee,
    image: gallery + 'felipe-rau-image.jpg?h=215&iar=0&w=270',
  },
  tchordbadjieva: {
    name: 'Tzveta Tchordbadjieva',
    source: 'Consejo Minero',
    page: council,
    image:
      'https://consejominero.cl/wp-content/uploads/2026/11/Tzveta-Tchorbadjieva.webp',
  },
}

export type CompanyRecord = {
  name: string
  role: string
  context: string
  source: [string, string]
  photo?: keyof typeof companyPhotos
  archive?: [string, string]
}

export const acquisition =
  'https://www.angloamerican.com/media/press-releases/archive/2002/2002-11-13'
export const announcement = (day: string) =>
  'https://chile.angloamerican.com/es-es/medios/noticias/pr-' +
  day.slice(0, 4) +
  '/' +
  day

export const representative: CompanyRecord = {
  name: 'Arman Singh Barha',
  role: 'Representante legal de Anglo American Sur S.A.',
  context:
    'La SMA lo identifica en la ficha de Los Bronces de su informe de fiscalización de diciembre de 2026.',
  source: ['SMA · Informe DFZ-2026-3207, § 2.1', sma + '1104458097#page=5'],
  photo: 'barha',
}

export const interim: CompanyRecord = {
  name: 'Tzveta Tchordbadjieva',
  role: 'Presidenta ejecutiva interina en Chile',
  context:
    'Anglo American anunció que asumiría la dirección interina con la salida de Patricio Hidalgo a Collahuasi.',
  source: ['Anglo American · 3 jun 2026', announcement('2026-06-03')],
  photo: 'tchordbadjieva',
}
