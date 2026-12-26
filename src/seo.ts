import {
  ficha,
  metals,
  stations,
  photos,
  riverForStation,
  type Station,
} from './data'
import { gauges } from './geo'
import { monitoringSource, shareDomain } from './share/identity'
import cards from './cards.json'
import potable from '../public/data/resumen-potable.json' with { type: 'json' }
import { links, route, type Initial } from './navigation'
import { insightPath } from './datos/model'
import { isLaw, lawPath, lawSummary, lawTitle } from './aportes/ley'
import { sectionPath } from './rios/model'
import { newsPath, stationPath, riverContext } from './navigation'
import {
  chartPath,
  investigationPath,
  isArchiveChart,
  isInvestigation,
} from './aportes/informe'

export const origin = new URL(
  import.meta.env.VITE_SITE_URL ||
    (import.meta.env.MODE === 'pages'
      ? 'https://alertasanitaria.cl'
      : 'https://alerta-sanitaria.netlify.app'),
).origin
const brand = 'Alerta Sanitaria'
const siteId = origin + '/#sitio'
const team = {
  '@type': 'Organization',
  '@id': origin + '/#equipo',
  name: brand,
  url: origin + '/',
  description:
    'Proyecto ciudadano independiente que reúne y verifica datos publicados sobre el agua en los ríos de Chile.',
}
const sections = {
  rios: [
    'Ríos de Chile y calidad del agua por región',
    'Busca un río de Chile y consulta los hechos documentados, los resultados históricos disponibles y las fuentes de cada caso.',
  ],
  mediciones: [
    'Mediciones del río Mapocho y sus afluentes',
    'Explora las muestras de agua superficial por estación y fecha. Compara metales con las referencias de riego y consulta la evolución, los certificados y los datos descargables.',
  ],
  'datos-importantes': [
    'Datos importantes de los ríos de Chile',
    'Revisa avisos tardíos, errores de registro y diferencias entre informes y mediciones. Cada hallazgo incluye el documento original y el cálculo.',
  ],
  zona: [
    '¿Qué sanitaria abastece mi comuna en Santiago?',
    'Consulta las empresas de agua potable de las 52 comunas de la Región Metropolitana y ubica las estaciones del río y el tranque de relaves más cercano.',
  ],
  potable: [
    'Agua potable en Santiago oriente según la SISS',
    'Revisa los análisis de manganeso, arsénico y cobre en la red de Las Condes, Lo Barnechea y Vitacura. Consulta fechas, muestras y la planilla de la SISS.',
  ],
  alimentos: [
    'Riego y alimentos en la cuenca del Mapocho',
    'Consulta las mediciones en los canales de riego del Mapocho, los informes de ACHIPIA y la resolución de la DGA sobre bocatomas.',
  ],
  cronologia: [
    'Cronología de Los Bronces y el río Mapocho',
    'Revisa los permisos de Los Bronces, los representantes de Anglo American y la respuesta de las autoridades ante las descargas. Documentos de 2000 a 2026.',
  ],
  fuentes: [
    'Fuentes y metodología del monitoreo del Mapocho',
    'Cómo se obtienen y verifican las mediciones de metales en la cuenca del río Mapocho. Consulta los informes de laboratorio y los expedientes de la SMA.',
  ],
  contacto: [
    'Contacto y correcciones del monitoreo del Mapocho',
    'Envía una medición, una fuente o una corrección al equipo ciudadano de Alerta Sanitaria. Cada aporte se revisa antes de publicarse.',
  ],
  noticias: [
    'Noticias del río Mapocho y Los Bronces',
    'Sigue las novedades sobre Los Bronces y la cuenca del Mapocho. Encuentra comunicados oficiales, cobertura de prensa y declaraciones de la empresa.',
  ],
  'aportes-ciudadanos': [
    'Aportes ciudadanos sobre el Mapocho y el Maipo',
    'Revisa la bibliografía del Mapocho y el Maipo, la guía sobre la Ley 19.300, los archivos de Los Bronces y el artículo de Javier Zúñiga Tapia.',
  ],
}
export const sectionPaths = Object.keys(sections).map((key) => '/' + key)

function river(station: Station) {
  if (station === 'RM-LA')
    return [
      'Calidad del agua del río Mapocho en Santiago',
      'Compara las mediciones de manganeso y cobre en el río Mapocho, a la altura de Los Almendros. Consulta el expediente de Los Bronces en la SMA.',
    ]
  const name = stations[station]
  return [
    'Metales en ' + name,
    `Estación ${name}. Compara el manganeso, cobre y otros metales en agua superficial. Consulta los informes de Los Bronces en la SMA.`,
  ]
}

function dataset(
  station: Station | undefined,
  url: string,
  description: string,
  data: Initial['data'],
) {
  const location = station
    ? {
        '@type': 'Place',
        name: stations[station],
        geo: {
          '@type': 'GeoCoordinates',
          longitude: gauges[station][0],
          latitude: gauges[station][1],
        },
      }
    : potable.comunas.map((name) => ({ '@type': 'Place', name }))
  const variables = station
    ? Object.values(metals).map(([, name]) => name)
    : Object.values(potable.metales).map((m) => m.nombre)
  const first = data?.batches[0]
  const last = data?.batches.at(-1)
  return {
    '@type': 'Dataset',
    '@id': url + '#datos',
    name: station
      ? 'Metales en agua superficial · ' + stations[station]
      : 'Metales en agua potable · ' + potable.comunas.join(', '),
    description,
    url,
    // La autoría corresponde a la compilación descargable, no al muestreo.
    creator: team,
    spatialCoverage: location,
    variableMeasured: variables.map((name) => ({
      '@type': 'PropertyValue',
      name,
      unitText: 'mg/L',
    })),
    isBasedOn: station ? ficha : potable.fuente,
    temporalCoverage: station
      ? first && last && first.day + '/' + last.day
      : potable.inicio + '/' + potable.ultimoMuestreoMetales,
    datePublished: station ? undefined : potable.publicacion,
    distribution: {
      '@type': 'DataDownload',
      name: station
        ? 'Mediciones de las cinco estaciones'
        : 'Resumen de las tres comunas',
      encodingFormat: station ? 'text/csv' : 'application/json',
      contentUrl:
        origin +
        (station ? '/data/mediciones.csv' : '/data/resumen-potable.json'),
    },
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

// El servidor y la navegación sin recarga usan los mismos datos y etiquetas.
export function head(initial: Initial) {
  const { path, news, data, rivers, options } = initial
  const chosen = options?.find((r) => r.id === riverContext(initial).id)
  const { page, station } = route(path)
  const section = page as keyof typeof sections
  const selectedCase = rivers?.current
  const investigation = isInvestigation(path)
  const law = isLaw(path, initial.search)
  const chart = isArchiveChart(path)
  const key = selectedCase
    ? 'rios-' +
      selectedCase.id +
      (rivers.section === 'rio' ? '' : '-' + rivers.section)
    : page === 'rio'
      ? station
      : chart
        ? 'los-bronces-graficos'
        : investigation
          ? 'los-bronces'
          : section
  let [title, description] = page === 'rio' ? river(station) : sections[section]
  const requested =
    page === 'datos-importantes'
      ? new URLSearchParams(initial.search).get('hallazgo')
      : null
  const insight =
    requested && initial.insights?.find((item) => item.id === requested)
  if (insight) {
    title = insight.title
    description = [
      insight.place,
      insight.date,
      insight.summary,
      insight.scope,
    ].join(' · ')
  }
  if (investigation) {
    title = 'Los Bronces · Archivos filtrados de Anglo American'
    description =
      'Revisa los puntos del plan de monitoreo de Los Bronces y los registros internos de los incidentes de Colina y Quilapilún.'
  }
  if (chart) {
    title = 'Los Bronces · Gráficos y mediciones'
    description =
      'Explora las mediciones públicas en los tres puntos del plan del Mapocho y el registro de caudales del rebalse en Colina de 2019.'
  }
  if (selectedCase) {
    const section =
      rivers.section === 'rio'
        ? 'Hitos y calidad del agua'
        : links.find(([key]) => key === rivers.section)?.[1]
    title = selectedCase.nombre + ' · ' + section + ' · ' + selectedCase.region
    description = selectedCase.resumen
  }
  if (!selectedCase && chosen && chosen.id !== 'mapocho') {
    const label = links.find(([id]) => id === page)?.[1]
    if (
      page === 'mediciones' ||
      page === 'aportes-ciudadanos' ||
      page === 'contacto'
    ) {
      title = label + ' · ' + chosen.nombre
      description =
        page === 'mediciones'
          ? 'Consulta los análisis de laboratorio de la cuenca del Maipo por punto, estudio y fecha.'
          : 'Comparte una investigación o una corrección sobre el ' +
            chosen.nombre +
            '. Los aportes se revisan antes de publicarse.'
    }
  }
  if (page === 'aportes-ciudadanos' && chosen?.id === 'maipo' && !investigation)
    description =
      'Revisa la bibliografía ciudadana sobre la cuenca del Maipo, sus estaciones y sedimentos, y la guía sobre la Ley 19.300.'
  const bibliography =
    page === 'aportes-ciudadanos' &&
    !investigation &&
    (!chosen || chosen.id === 'mapocho' || chosen.id === 'maipo') &&
    new URLSearchParams(initial.search).get('aporte') === 'bibliografia'
  if (bibliography) {
    title = 'Bibliografía del Mapocho y el Maipo · Aportes ciudadanos'
    description =
      'Estudios, informes y notas sobre el agua, los sedimentos y los cultivos. Consulta el alcance y la fuente de cada lectura.'
  }
  if (law) {
    title = lawTitle
    description = lawSummary
  }
  const filtered = news && news.filter !== 'Todas'
  if (news) {
    if (filtered) title += ' · ' + news.filter
    if (news.current > 1) title += ' · Página ' + news.current
    if ((filtered || news.current > 1) && news.rows.length) {
      const [, , source, headline] = news.rows[0]
      description = `Noticias de la cuenca del Mapocho y Los Bronces. En esta página, «${headline}» (${source}).`
    }
  }
  const url =
    origin +
    (law
      ? lawPath()
      : insight
        ? insightPath(insight.id)
        : selectedCase
          ? sectionPath(selectedCase.id, rivers.section)
          : news
            ? newsPath(news.filter, news.current)
            : page === 'rio'
              ? stationPath(station)
              : investigation
                ? chart
                  ? chartPath
                  : investigationPath
                : bibliography
                  ? '/aportes-ciudadanos?aporte=bibliografia'
                  : '/' + page)
  const cover = key === 'RM-LA'
  const image =
    origin +
    (page === 'rio' || page === 'datos-importantes'
      ? '/social/v3/'
      : '/social/v2/') +
    key.toLowerCase()
  const photo = page === 'rio' ? photos[riverForStation(station)] : null
  const alt =
    (selectedCase ? title : cards[key as keyof typeof cards].join(' · ')) +
    (photo ? ' · ' + station + ' · ' + monitoringSource : '') +
    ' · ' +
    shareDomain +
    (cover
      ? '. Fotografía del río Mapocho en Santiago por Deensel (CC BY 2.0).'
      : photo
        ? '. Fotografía de contexto · ' +
          photo.name +
          ' · ' +
          photo.credit +
          '.'
        : page === 'rios'
          ? '. Mapa de referencia de Chile continental.'
          : page === 'datos-importantes'
            ? '. Un cronómetro, un informe bajo la lupa y dos tubos de ensayo.'
            : '. Ilustración del Mapocho en Santiago.')
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': siteId,
        name: brand,
        alternateName: [brand + ' · Río Mapocho', new URL(origin).hostname],
        url: origin + '/',
        publisher: team,
        inLanguage: 'es-CL',
        description:
          'Proyecto ciudadano independiente de seguimiento de la calidad del agua en ríos de Chile.',
      },
      {
        '@type':
          investigation || law
            ? 'Article'
            : news || page === 'aportes-ciudadanos'
              ? 'CollectionPage'
              : page === 'contacto'
                ? 'ContactPage'
                : 'WebPage',
        '@id': url + '#pagina',
        url,
        name: title,
        description,
        inLanguage: 'es-CL',
        isPartOf: { '@id': siteId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: image + '-630.jpg',
          width: 1200,
          height: 630,
          caption: alt,
        },
        ...(page === 'rio' || page === 'potable'
          ? {
              mainEntity: dataset(
                page === 'rio' ? station : undefined,
                url,
                description,
                data,
              ),
            }
          : {}),
      },
    ],
  }
  const summary = { title, description }
  const og = {
    ...summary,
    type: 'website',
    site_name: brand,
    locale: 'es_CL',
    url,
    image: image + '-630.jpg',
    'image:secure_url': image + '-630.jpg',
    'image:type': 'image/jpeg',
    'image:width': '1200',
    'image:height': '630',
    'image:alt': alt,
  }
  const twitter = {
    ...summary,
    card: 'summary_large_image',
    image: image + '-600.jpg',
    'image:alt': alt,
  }
  const pageTitle = cover ? `${brand} · ${title}` : `${title} · ${brand}`
  return [
    `<title data-seo>${escapeHtml(pageTitle)}</title>`,
    `<meta name="description" data-seo content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(url)}" data-seo>`,
    `<meta name="robots" data-seo content="${filtered ? 'noindex,follow' : 'max-image-preview:large'}">`,
    ...Object.entries(og).map(
      ([k, v]) =>
        `<meta property="og:${k}" content="${escapeHtml(v)}" data-seo>`,
    ),
    ...Object.entries(twitter).map(
      ([k, v]) =>
        `<meta name="twitter:${k}" content="${escapeHtml(v)}" data-seo>`,
    ),
    `<script type="application/ld+json" data-seo>${JSON.stringify(graph).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n')
}
