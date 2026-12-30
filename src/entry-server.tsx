import { renderToString } from 'react-dom/server'
import { App } from './App'
import {
  newsPath,
  riverSelection,
  stationPath,
  route,
  type Initial,
  type PageComponent,
} from './navigation'
import {
  publication,
  initialExplorer,
  localRivers,
  type Publication,
} from './edition'
import { events } from './events'
import { prepareTimeline } from './timelinePages'
import {
  caseSections,
  riverOptions,
  riverRecord,
  sectionPath,
} from './rios/model'
import { selectNews, newsPageCounts } from './reports'
import { type Snapshot, stations } from './data'
import { catalog } from './explorer/catalog'
import { actualidadMapocho } from './actualidad.server'
import { actualidadRegional } from './actualidad'

import { head, origin, sectionPaths } from './seo'
import {
  chartPath,
  investigationPath,
  isInvestigation,
} from './aportes/informe'
import { buildInsights } from './datos/hallazgos'
import { compareReports } from './aportes/cotejo'

// Eager on the server so every direct visit receives complete HTML.
const pages = import.meta.glob<PageComponent>('./pages/*.tsx', {
  eager: true,
  import: 'default',
})

export { origin, publication }
export { timelineEntries, timelinePageSize } from './timelinePages'
export { searchIndex } from './search/build'
export { categories, selectNews } from './reports'
export { newsPath }
export { previousRiverLink } from './rios/model'
const riverPaths = localRivers.cases.flatMap((c) => [
  sectionPath(c.id),
  ...caseSections.map((s) => sectionPath(c.id, s)),
])
export const paths = [
  ...Object.keys(stations).map(stationPath),
  ...sectionPaths,
  investigationPath,
  chartPath,
  ...riverPaths,
  ...Array.from(
    { length: selectNews(new URLSearchParams()).pages - 1 },
    (_, i) => newsPath('Todas', i + 2),
  ),
]
export function validStation(path: string) {
  if (path.startsWith('/rios/'))
    return path === '/rios/' || riverPaths.includes(path.replace(/\/$/, ''))
  const match = /^\/rio\/([^/]+)/.exec(path)
  return !match || Object.hasOwn(stations, match[1])
}

export function addHead(template: string, initial: Initial) {
  return template.replace('<title data-seo>Alerta Sanitaria</title>', () =>
    head(initial),
  )
}

// La semana del gráfico pertenece solo a la estación elegida. El recorrido
// necesita además la última muestra disponible de cada lugar, con su propia
// fecha, incluso si falta en el anexo más reciente.
function lastAtEachStation({ batches, checkedAt }: Snapshot): Snapshot {
  const pending = new Set(Object.keys(stations))
  const results: Snapshot['batches'] = []
  for (let i = batches.length - 1; i >= 0 && pending.size; i--) {
    const batch = batches[i]
    const samples = batch.samples.filter((sample) =>
      pending.delete(sample.station),
    )
    if (samples.length) results.unshift({ ...batch, samples })
  }
  return { checkedAt, batches: results }
}
export function render(
  url: string,
  snapshot: Snapshot,
  template: string,
  source?: Publication,
) {
  const { pathname, searchParams } = new URL(url)
  const { page, station } = route(pathname)
  const select = new URLSearchParams(searchParams)
  for (const name of [...select.keys()])
    if (name.startsWith('utm_')) select.delete(name)
  const props: Initial = {
    path: pathname,
    options: riverOptions((source?.rivers ?? localRivers).cases),
    search: select.toString(),
    clock: Date.now(),
    newsPages: newsPageCounts(source?.reports),
  }
  if (page === 'rios') {
    if (/^\/rios\/?$/.test(pathname) && snapshot)
      props.data = {
        checkedAt: snapshot.checkedAt,
        batches: snapshot.batches.slice(-1),
      }
    props.rivers = riverRecord(source?.rivers ?? localRivers, pathname)
    if (props.rivers.current && props.rivers.section === 'rio') {
      props.actualidad = actualidadRegional(props.rivers)
      // Noticias y Fuentes conservan la edición regional completa.
      props.rivers.news = []
    }
  }
  if (page === 'datos-importantes')
    props.insights = buildInsights(
      snapshot,
      (source?.rivers ?? localRivers).samples,
    )
  if (page === 'cronologia' || props.rivers?.section === 'cronologia')
    prepareTimeline(props, source?.events ?? events, searchParams)
  if (page === 'rio' || page === 'mediciones')
    props.selection = riverSelection(pathname, searchParams.toString())
  if (page === 'rio') {
    props.journeyData = lastAtEachStation(snapshot)
    props.actualidad = actualidadMapocho(catalog(snapshot), source?.reports)
  }
  if (['mediciones', 'alimentos', 'potable'].includes(page)) {
    const live = snapshot ?? { batches: [], checkedAt: '' }
    props.explorer = initialExplorer(
      source ?? publication(live),
      pathname,
      searchParams.toString(),
    )
    if (page === 'mediciones')
      props.data = { checkedAt: live.checkedAt, batches: [] }
  }
  if (page === 'noticias')
    props.news = selectNews(searchParams, source?.reports)
  if (page === 'aportes-ciudadanos' && isInvestigation(pathname) && snapshot)
    props.findings = compareReports(snapshot)
  if (page === 'rio' || page === 'zona' || page === 'fuentes') {
    const count =
      page === 'zona' ? 1 : page === 'rio' ? 12 : snapshot.batches.length
    props.data = {
      checkedAt: snapshot.checkedAt,
      ...(page === 'fuentes' && snapshot.deis ? { deis: snapshot.deis } : {}),
      batches: snapshot.batches.slice(-count).map((b) => ({
        ...b,
        samples:
          page === 'fuentes'
            ? b.samples.filter((s) => s.fieldReport)
            : b.samples.filter((s) => page !== 'rio' || s.station === station),
      })),
    }
  }
  const Page = pages['./pages/' + page + '.tsx']
  const html = renderToString(<App initial={props} Page={Page} />)
  const state = JSON.stringify(props).replaceAll('<', '\\u003c')
  return addHead(template, props).replace(
    '<div id="root"></div>',
    () =>
      '<div id="root">' +
      html +
      '</div><script id="initial" type="application/json">' +
      state +
      '</script>',
  )
}
