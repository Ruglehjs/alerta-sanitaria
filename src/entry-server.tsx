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
import { riverRecord } from './rios/model'
import { selectNews, newsPageCounts } from './reports'
import { type Snapshot, stations } from './data'

import { head, origin, sectionPaths } from './seo'

// Eager on the server so every direct visit receives complete HTML.
const pages = import.meta.glob<PageComponent>('./pages/*.tsx', {
  eager: true,
  import: 'default',
})

export { origin, publication }
export { categories, selectNews } from './reports'
export { newsPath }
export const paths = [
  ...Object.keys(stations).map(stationPath),
  ...sectionPaths,
  ...localRivers.cases.map((c) => '/rios/' + c.id),
  ...Array.from(
    { length: selectNews(new URLSearchParams()).pages - 1 },
    (_, i) => newsPath('Todas', i + 2),
  ),
]
export function validStation(path: string) {
  if (path.startsWith('/rios/'))
    return (
      path === '/rios/' ||
      localRivers.cases.some((c) => path.replace(/\/$/, '') === '/rios/' + c.id)
    )
  const match = /^\/rio\/([^/]+)/.exec(path)
  return !match || Object.hasOwn(stations, match[1])
}

export function addHead(template: string, initial: Initial) {
  return template.replace('<title data-seo>Alerta Sanitaria</title>', () =>
    head(initial),
  )
}
export function render(
  url: string,
  snapshot: Snapshot,
  template: string,
  source?: Publication,
) {
  const { pathname, searchParams } = new URL(url)
  const { page, station } = route(pathname)
  const props: Initial = {
    path: pathname,
    clock: Date.now(),
    newsPages: newsPageCounts(source?.reports),
  }
  if (page === 'rios') {
    props.rivers = riverRecord(source?.rivers ?? localRivers, pathname)
    props.search = searchParams.toString()
  }
  if (page === 'cronologia') props.timeline = source?.events ?? events
  if (page === 'rio' || page === 'mediciones')
    props.selection = riverSelection(pathname, searchParams.toString())
  if (['mediciones', 'alimentos', 'potable'].includes(page)) {
    props.search = searchParams.toString()
    const live = snapshot ?? { batches: [], checkedAt: '' }
    props.explorer = initialExplorer(
      source ?? publication(live),
      pathname,
      props.search,
    )
    if (page === 'mediciones')
      props.data = { checkedAt: live.checkedAt, batches: [] }
  }
  if (page === 'noticias')
    props.news = selectNews(searchParams, source?.reports)
  if (page === 'rio' || page === 'zona' || page === 'fuentes') {
    const count =
      page === 'zona' ? 1 : page === 'rio' ? 12 : snapshot.batches.length
    props.data = {
      checkedAt: snapshot.checkedAt,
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
