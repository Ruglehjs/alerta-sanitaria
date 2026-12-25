// Local Vite only. Cloudflare and Netlify both provide a server-side state.
import { route, type Initial } from './navigation'
import { catalog } from './explorer/catalog'
import { partition } from './explorer/partition'
import type { Reading } from './explorer/types'
import { events } from './events'
import { selectNews } from './reports'
import { fetchSnapshot } from './useSnapshot'
import { riverRecord } from './rios/model'
import stations from './rios/estaciones.json'
import cases from './rios/casos.json'
import samples from './rios/muestras.json'

export async function development(url: URL): Promise<Initial> {
  const { pathname: path, searchParams } = url
  const page = route(path).page
  const props: Initial = {
    path,
    clock: Date.now(),
    search: searchParams.toString(),
  }
  if (page === 'noticias') props.news = selectNews(searchParams)
  if (page === 'cronologia') props.timeline = events
  if (page === 'rios')
    props.rivers = riverRecord({ cases, samples, stations }, path)
  if (['mediciones', 'alimentos', 'potable'].includes(page)) {
    const data = await fetchSnapshot(AbortSignal.timeout(12000))
    const blocks: Record<string, Reading[]> = {}
    const directory = partition(catalog(data), data, (rows) => {
      const key = String(Object.keys(blocks).length)
      blocks[key] = rows
      return key
    })
    props.explorer = { directory, blocks }
    props.data = data
  }
  return props
}
