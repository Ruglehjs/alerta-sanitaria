import { renderToString } from 'react-dom/server'
import { App, route, type Initial } from './App'
import { selectNews } from './reports'
import { type Snapshot, stations } from './data'

const titles: Record<string, string> = {
  fuentes: 'Fuentes y metodología',
  zona: 'Mi zona',
  contacto: 'Contacto',
  cronologia: 'Cronología de Los Bronces',
  alimentos: 'Alimentos',
  potable: 'Agua potable',
  noticias: 'Noticias',
}
export function render(url: string, snapshot: Snapshot, template: string) {
  const { pathname, searchParams } = new URL(url)
  const { page, station } = route(pathname)
  const props: Initial = { path: pathname, clock: Date.now() }
  if (page === 'noticias') props.news = selectNews(searchParams)
  if (page === 'rio' || page === 'zona' || page === 'fuentes') {
    const count = page === 'zona' ? 1 : page === 'rio' ? 366 : 12
    props.data = {
      checkedAt: snapshot.checkedAt,
      batches: snapshot.batches.slice(-count).map((b) => ({
        ...b,
        samples:
          page === 'fuentes'
            ? b.samples.filter((s) => s.fieldReport)
            : b.samples.filter((s) => page === 'zona' || s.station === station),
      })),
    }
  }
  const html = renderToString(<App initial={props} />)
  const state = JSON.stringify(props).replaceAll('<', '\\u003c')
  return template
    .replace(
      '<title>Río Mapocho ·',
      '<title>' + (titles[page] ?? stations[station]) + ' ·',
    )
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root">' +
        html +
        '</div><script id="initial" type="application/json">' +
        state +
        '</script>',
    )
}
