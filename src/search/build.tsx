// Solo en el servidor. Los datos y las fuentes corresponden a la misma edición.
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5'
import { renderToStaticMarkup } from 'react-dom/server'
import { publication } from '../edition'
import { sourceSections } from '../pages/fuentes'
import { StudyNotes } from '../components/StudyNotes'
import { FoodStudy } from '../components/FoodStudy'
import { date, stations, type Snapshot } from '../data'
import { newsPath, stationPath } from '../navigation'
import { governments, presidentAt } from '../portraits'
import { glossary, glossaryTitle } from '../glossary'
import { newsPageSize } from '../newsPages'
import { sectionPath, slug } from '../rios/model'
import { insightPath } from '../datos/model'
import { buildInsights } from '../datos/hallazgos'
import { lawVersion, topics } from '../aportes/guiaLey'
import { article, dispute, analysis } from '../aportes/conflicto'
import { contributions } from './contributions'
import { measurements, type AddSource } from './measurements'
import type { Entry } from './model'
import map from '../../public/geo/map.json'

// Leer también el contenido de los paneles que se entregan cerrados, sin
// mantener una segunda lista de documentos, títulos o archivos descargables.
function extract(
  content: React.ReactNode,
  context: string,
  source: AddSource,
  paragraphs: string[],
) {
  function read(node: DefaultTreeAdapterTypes.Node): string {
    if ('value' in node) return node.value
    if (!('childNodes' in node) || node.nodeName === 'svg') return ''
    const text = node.childNodes.map(read).join(' ').replace(/\s+/g, ' ').trim()
    if (node.nodeName === 'p' && text.length >= 45)
      paragraphs.push(text.replace(/ +([.,)])/g, '$1'))
    if ('tagName' in node && node.tagName === 'a') {
      const href = node.attrs.find((a) => a.name === 'href')?.value
      if (href && text) source(href, text, context)
    }
    return text
  }
  return read(parseFragment(renderToStaticMarkup(content)))
}

// Los hitos del Mapocho ya traen la fecha abreviada en español.
function eventDay(value: string) {
  const [day, month, year] = value.split(' ')
  const months = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')
  const n = months.indexOf(month.slice(0, 3)) + 1
  return [year, String(n).padStart(2, '0'), day.padStart(2, '0')].join('-')
}

function documentOrder(entry: Entry) {
  if (/\.(json|csv|zip)(#|$)/i.test(entry.href)) return 2
  return /\.(gob|gov)\.cl\//.test(entry.href) ? 0 : 1
}

export function searchIndex(
  snapshot: Snapshot,
  edition = publication(snapshot),
) {
  const entries: Entry[] = []
  const dated: { day: string; item: Entry }[] = []
  const sources = new Map<string, Entry & { keywords: string }>()
  function source(href: string, title: string, context: string) {
    if (!/^(https?:\/\/|\/(data|geo|series)\/)/.test(href)) return
    const previous = sources.get(href)
    if (previous) {
      for (const keyword of [title, context])
        if (!previous.keywords.includes(keyword))
          previous.keywords += ' ' + keyword
      return
    }
    const domain = href.startsWith('/')
      ? 'alertasanitaria.cl'
      : new URL(href).hostname.replace(/^www\./, '')
    sources.set(href, {
      group: 'fuentes',
      title,
      href,
      meta: context + ' · ' + domain,
      keywords: [title, context, href].join(' '),
    })
  }

  const food: string[] = []
  const sections: [string, string, string, string?][] = [
    [
      'Mediciones',
      '/mediciones',
      'Ríos, captación, riego, agua potable y alimentos',
    ],
    [
      'Fuentes y metodología',
      '/fuentes',
      'Documentos, estudios y certificados',
    ],
    ['Noticias', '/noticias', 'Río Mapocho · Publicaciones por fecha'],
    ['Cronología', '/cronologia', 'Los Bronces y la crisis del Mapocho'],
    [
      'Datos importantes',
      '/datos-importantes',
      'Hallazgos y documentos de respaldo',
    ],
    ['Ríos de Chile', '/rios', 'Mapa de ríos y estaciones'],
    [
      'Mi comuna',
      '/zona',
      'Agua potable · Región Metropolitana',
      'dirección sanitaria agua de la llave',
    ],
    ['Contacto', '/contacto', 'Enviar una fuente o una corrección'],
    [
      'Aportes ciudadanos',
      '/aportes-ciudadanos',
      'Investigaciones, guías y bibliografía',
    ],
    [
      'Alimentos',
      '/mediciones?estudio=alimentos',
      'Hortalizas y cultivos · Región Metropolitana',
      extract(<FoodStudy />, 'Alimentos', source, food),
    ],
  ]
  for (const [title, href, meta, keywords] of sections)
    entries.push({
      group: 'secciones',
      title,
      meta,
      href,
      keywords,
      excerpt:
        href === '/aportes-ciudadanos'
          ? 'Lecturas de la comunidad sobre Los Bronces, el Mapocho, el Maipo y la ley ambiental en Chile.'
          : href === '/contacto'
            ? 'Comparte el documento original y cuéntanos qué aporta o qué dato debemos corregir. Revisamos los aportes antes de publicarlos.'
            : href === '/zona'
              ? 'Este mapa cubre la red de agua potable de la Región Metropolitana.'
              : undefined,
      passages: title === 'Alimentos' ? food : undefined,
    })

  for (const [title, content] of sourceSections(snapshot)) {
    if (title === glossaryTitle) {
      for (const definition of glossary) {
        entries.push({
          ...definition,
          group: 'fuentes',
          href:
            '/fuentes?seccion=' +
            slug(title) +
            '&termino=' +
            slug(definition.title),
          keywords: definition.terms.join(' '),
        })
        source(definition.document, definition.meta, definition.title)
      }
      continue
    }
    const passages: string[] = []
    const keywords = extract(content, title, source, passages)
    entries.push({
      group: 'fuentes',
      title,
      meta: 'Metodología y archivo',
      passages,
      href: '/fuentes?seccion=' + slug(title),
      keywords,
    })
  }
  const passages: string[] = []
  const notes = extract(
    <StudyNotes />,
    'Fuentes y datos pendientes',
    source,
    passages,
  )
  entries.push({
    group: 'fuentes',
    title: 'Fuentes y datos pendientes',
    meta: 'Estudios de agua y alimentos · Alerta sanitaria',
    href: '/fuentes',
    keywords: notes,
    passages,
  })

  const { cases, samples, news = [], stations: network = [] } = edition.rivers
  const names = new Map(cases.map((r) => [r.id, r.nombre]))
  names.set('mapocho', 'Río Mapocho')
  for (const [code, title] of Object.entries(stations))
    entries.push({
      group: 'lugares',
      title,
      href: stationPath(code),
      meta: 'Cuenca del Mapocho · ' + code,
    })
  for (const r of cases) {
    const gauges = network
      .filter((s) => s.caso === r.id)
      .map((s) => [s.nombre, s.codigo, s.comuna].join(' '))
    entries.push({
      group: 'lugares',
      title: r.nombre,
      href: sectionPath(r.id),
      meta: r.region,
      place: r.lugar + ' · ' + r.region,
      excerpt: r.resumen,
      keywords: [r.lugar, r.resumen, ...gauges].join(' '),
    })
    for (const e of r.hitos) {
      dated.push({
        day: e.fecha,
        item: {
          group: 'cronologia',
          title: e.titulo,
          day: e.fecha,
          place: r.lugar + ' · ' + r.region,
          excerpt: e.texto,
          document: e.url,
          meta: date(e.fecha) + ' · ' + r.nombre,
          href: sectionPath(r.id, 'cronologia') + '?hito=' + slug(e.titulo),
          keywords: [
            e.fecha,
            e.tituloAnterior,
            e.texto,
            e.fuente,
            e.documento,
            r.region,
            governments[presidentAt(e.fecha)]?.name,
            'hito',
          ].join(' '),
        },
      })
      source(e.url, e.documento, r.nombre + ' · ' + e.fuente)
    }
  }
  for (const [title, town] of Object.entries(map.zones))
    entries.push({
      group: 'lugares',
      title,
      meta: 'Mi comuna · Región Metropolitana',
      excerpt: town.providers.length
        ? 'Prestadores registrados en la comuna: ' +
          town.providers.join(', ') +
          '. Verifica tu sector en el mapa.'
        : undefined,
      keywords: town.providers.join(' '),
      href: '/zona?' + new URLSearchParams({ comuna: title }),
    })

  for (const e of edition.events.toReversed()) {
    const day = eventDay(e.date)
    dated.push({
      day,
      item: {
        group: 'cronologia',
        title: e.title,
        day,
        milestone: e.anchor,
        company: e.company,
        place:
          typeof e.place === 'string'
            ? e.place
            : e.place === 3
              ? 'Cuenca del Mapocho'
              : e.place === 2
                ? 'San Francisco, cuenca del Mapocho'
                : e.place === 1
                  ? 'Los Bronces, cuenca alta del Mapocho'
                  : undefined,
        excerpt: [e.text, e.scope].filter(Boolean).join(' '),
        passages: e.charges?.map(
          (c) => 'Clasificación de la SMA · ' + c.severity + '. ' + c.detail,
        ),
        document: e.refs[0]?.[1],
        meta: e.date + ' · Río Mapocho',
        href: '/cronologia?hito=' + slug(e.title),
        keywords: [
          day,
          'hito',
          governments[e.president]?.name,
          e.previousTitle,
          e.text,
          e.scope,
          e.company?.name,
          e.company?.role,
          e.company?.context,
          ...(e.charges?.map((c) => c.detail) ?? []),
          ...e.refs.map(([label]) => label),
        ].join(' '),
      },
    })
    for (const [label, url] of e.refs) source(url, label, e.title)
    if (e.company?.source)
      source(e.company.source[1], e.company.source[0], e.company.name)
  }
  for (const [id, river] of names) {
    const rows =
      id === 'mapocho'
        ? edition.reports.filter((row) => !row[6] || row[6] === id)
        : news
            .filter((n) => n.caso === id)
            .sort((a, b) => b.fecha.localeCompare(a.fecha))
            .map((n) => [n.fecha, n.tipo, n.fuente, n.titulo, n.texto, n.url])
    rows.forEach(([day, kind, author, title, body, url], i) => {
      const page = newsPath('Todas', Math.floor(i / newsPageSize) + 1, id)
      dated.push({
        day,
        item: {
          group: 'noticias',
          title,
          meta: [date(day), river, author].join(' · '),
          href:
            page + (page.includes('?') ? '&' : '?') + 'noticia=' + slug(title),
          day,
          excerpt: body,
          document: url,
          keywords: [day, kind, body].join(' '),
        },
      })
      source(url, title, author)
    })
  }
  for (const item of buildInsights(snapshot, samples)) {
    entries.push({
      group: 'datos',
      title: item.title,
      place: item.place,
      excerpt: [item.status, item.summary, item.scope]
        .filter(Boolean)
        .join(' · '),
      passages: [item.method, item.caption].filter((s): s is string => !!s),
      document: item.sources[0]?.url,
      href: insightPath(item.id),
      meta: item.place + ' · ' + item.date,
      keywords: [
        names.get(item.river),
        item.status,
        item.summary,
        item.scope,
        item.method,
        item.caption,
      ].join(' '),
    })
    for (const ref of item.sources) source(ref.url, ref.title, item.place)
  }

  entries.push(...contributions(snapshot))
  source(
    lawVersion,
    'Ley 19.300 · Bases Generales del Medio Ambiente',
    'Biblioteca del Congreso Nacional',
  )
  for (const topic of topics)
    for (const [label, url] of topic.enlaces) source(url, label, 'Ley 19.300')
  const conflict = 'La disputa por la empresa dueña de Los Bronces'
  entries.push({
    group: 'aportes',
    title: conflict,
    href: '/aportes-ciudadanos#conflicto',
    meta: 'Javier Zúñiga Tapia · 2011–2012',
    keywords: 'Codelco Anglo American Mitsui Mitsubishi',
    excerpt: dispute + ' ' + analysis,
    document: article,
  })
  source(article, conflict, 'Javier Zúñiga Tapia')

  dated.sort((a, b) => b.day.localeCompare(a.day))
  entries.push(
    ...dated.map((row) => row.item),
    ...measurements(edition, source),
  )
  entries.push(
    ...[...sources.values()].sort(
      (a, b) => documentOrder(a) - documentOrder(b),
    ),
  )
  return entries
}
