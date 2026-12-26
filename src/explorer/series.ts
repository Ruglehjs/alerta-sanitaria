import { isArchiveChart } from '../aportes/informe'
import { riverSelection, route } from '../navigation'
import {
  pageSize,
  readSelection,
  resolveQuery,
  seriesInfo,
  unique,
} from './model'
import type { Reading, Study } from './types'

export type Explorer = {
  directory: Study[]
  blocks: Record<string, Reading[]>
}

export function selectionFor(path: string, search: string, directory: Study[]) {
  const { page } = route(path)
  const { station, metal } = riverSelection(path, search)
  const q = new URLSearchParams(search)
  if (isArchiveChart(path) && q.get('estudio') !== 'colina')
    q.set('estudio', 'monitoreo')
  if (page === 'potable') q.set('estudio', 'red')
  if (
    page === 'alimentos' &&
    !directory.some((s) => s.area === 'riego' && s.id === q.get('estudio'))
  )
    q.set('estudio', 'anam')
  return readSelection(q.toString(), station, metal)
}

// Resolve dates, pagination and compatible stations using only the directory.
// No other study, place or parameter needs to be downloaded to change filters.
export function requiredBlocks(
  directory: Study[],
  path: string,
  search: string,
) {
  const input = selectionFor(path, search, directory)
  const { study, site, metal, visible, pair, pairs, state } = resolveQuery(
    directory,
    input,
  )
  const main = seriesInfo(study, site, metal)!
  const blocks = visible.map((i) => main.pages[Math.floor(i / pageSize)])
  // Para el plan interno se muestran también las otras tomas del día.
  // Los tres puntos reutilizan la edición SMA. El índice de la DGA
  // solo se descarga al abrir su comparación con Los Almendros.
  for (const other of state.study === 'monitoreo'
    ? pairs.filter((p) => p.study === study || p === pair)
    : pair
      ? [pair]
      : []) {
    const peer = seriesInfo(other.study, other.site, metal)!
    const index = other.study.index!
    index.calendars[peer.calendar].forEach((n, i) => {
      if (other.days.has(index.days[n]))
        blocks.push(peer.pages[Math.floor(i / pageSize)])
    })
  }
  return unique(blocks)
}

export function assemble({ directory, blocks }: Explorer): Study[] {
  const studies = directory.map((s) => ({ ...s, points: [] as Reading[] }))
  const map = new Map(studies.map((s) => [s.id, s]))
  for (const rows of Object.values(blocks))
    for (const p of rows) map.get(p.study)!.points.push(p)
  return studies
}

const cache = new Map<string, Promise<Reading[]>>()
async function fetchObject(id: string, folder = ''): Promise<unknown> {
  if (!/^[0-9a-f]{64}$/.test(id)) throw Error('Serie desconocida')
  const response = await fetch('/series/' + folder + id + '.json', {
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw Error('Serie no disponible')
  const bytes = await response.arrayBuffer()
  if (crypto.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    if (
      Array.from(new Uint8Array(hash), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('') !== id
    )
      throw Error('La página corresponde a otra edición')
  }
  return JSON.parse(new TextDecoder().decode(bytes))
}

const lookups = new Map<string, string[][]>()
async function withPages(s: Study): Promise<Study> {
  const index = s.index
  if (!index?.lookup || index.series[0].pages.length) return s
  const pages =
    lookups.get(index.lookup) ?? (await fetchObject(index.lookup, 'indice/'))
  if (
    !Array.isArray(pages) ||
    pages.length !== index.series.length ||
    !pages.every(
      (p, i) =>
        Array.isArray(p) &&
        p.length ===
          Math.ceil(
            index.calendars[index.series[i].calendar].length / pageSize,
          ) &&
        p.every((id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)),
    )
  )
    throw Error('Índice de resultados inconsistente')
  if (lookups.size >= 20) lookups.delete(lookups.keys().next().value!)
  lookups.set(index.lookup, pages)
  return {
    ...s,
    index: {
      ...index,
      series: index.series.map((entry, i) => ({ ...entry, pages: pages[i] })),
    },
  }
}

async function fetchBlock(id: string) {
  const rows = await fetchObject(id)
  if (!Array.isArray(rows) || !rows.length || rows.length > pageSize)
    throw Error('Página de resultados incompleta')
  return rows
}
export async function loadSeries(
  base: Explorer,
  path: string,
  search: string,
): Promise<Explorer> {
  if (import.meta.env.MODE !== 'pages' && !import.meta.env.DEV) {
    const { readPage } = await import('../readPage')
    const page = await readPage(path + (search ? '?' + search : ''))
    if (!page.explorer) throw Error('Falta la serie solicitada')
    return page.explorer
  }
  const query = resolveQuery(
    base.directory,
    selectionFor(path, search, base.directory),
  )
  const directory = await Promise.all(
    base.directory.map((s) =>
      s === query.study || s === query.pair?.study ? withPages(s) : s,
    ),
  )
  const names = requiredBlocks(directory, path, search)
  const entries = await Promise.all(
    names.map(async (name) => {
      const supplied = base.blocks[name]
      if (supplied) return [name, supplied] as const
      if (!cache.has(name)) {
        if (cache.size >= 48) cache.delete(cache.keys().next().value!)
        const request = fetchBlock(name)
        cache.set(name, request)
        request.catch(() => cache.delete(name))
      }
      return [name, await cache.get(name)!] as const
    }),
  )
  return { directory, blocks: Object.fromEntries(entries) }
}
