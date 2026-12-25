// Server-side data only. Nothing importing the full catalog enters the Pages client.
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { catalog } from './explorer/catalog'
import { partition, type SqlPage } from './explorer/partition'
import { requiredBlocks, type Explorer } from './explorer/series'
import { parameter, unit } from './explorer/model'
import type { Reading, Study } from './explorer/types'
import type { Snapshot } from './data'
import { events } from './events'
import { newsRows, taggedArticles } from './reports'
import stations from './rios/estaciones.json'
import cases from './rios/casos.json'
import samples from './rios/muestras.json'
import news from './rios/noticias.json'
import type { Rivers } from './rios/model'

export const localRivers: Rivers = {
  cases,
  samples,
  stations,
  news: [...news, ...taggedArticles()],
}

interface Database {
  release: {
    files: Record<string, string>
    catalog: { studies: Study[]; events: typeof events; reports: string[][] }
  }
  selection: Rivers & { pages: SqlPage[] }
}

export function publication(snapshot: Snapshot, database?: Database) {
  const local = catalog(snapshot)
  if (database) {
    for (const study of local)
      for (const point of study.points)
        Object.assign(point, {
          unit: unit(point.parameter),
          parameterLabel: parameter(point.parameter),
        })
    const expected = JSON.parse(
      JSON.stringify({ studies: local, events, reports: newsRows('Todas') }),
    )
    if (
      !isDeepStrictEqual(database.release.catalog, expected) ||
      !isDeepStrictEqual(
        JSON.parse(database.release.files['src/rios/estaciones.json']),
        stations,
      ) ||
      !isDeepStrictEqual(database.selection.cases, cases) ||
      !isDeepStrictEqual(database.selection.samples, samples) ||
      !isDeepStrictEqual(database.selection.news, news)
    )
      throw Error('La edición de PostgreSQL difiere de las fuentes revisadas')
  }
  const content = database?.release.catalog
  const files = new Map<string, string>()
  const directory = partition(
    content?.studies ?? local,
    snapshot,
    (rows) => {
      const body = JSON.stringify(rows)
      const id = createHash('sha256').update(body).digest('hex')
      files.set(id, body)
      return id
    },
    database?.selection.pages,
  )
  const lookups = new Map<string, string>()
  const keys = new Map<string, string>()
  for (const s of directory) {
    const body = JSON.stringify(s.index.series.map((entry) => entry.pages))
    const lookup = createHash('sha256').update(body).digest('hex')
    lookups.set(lookup, body)
    keys.set(s.id, lookup)
  }
  return {
    files,
    directory,
    lookups,
    keys,
    events: content?.events ?? events,
    reports: content?.reports ?? newsRows('Todas'),
    rivers: database
      ? {
          ...database.selection,
          news: [...news, ...taggedArticles(content?.reports)],
          stations: JSON.parse(
            database.release.files['src/rios/estaciones.json'],
          ) as Rivers['stations'],
        }
      : localRivers,
  }
}
export type Publication = ReturnType<typeof publication>
export function initialExplorer(
  source: Publication,
  path: string,
  search: string,
): Explorer {
  const blocks: Record<string, Reading[]> = {}
  for (const id of requiredBlocks(source.directory, path, search))
    blocks[id] = JSON.parse(source.files.get(id)!)
  const included = new Set(Object.values(blocks).map((rows) => rows[0].study))
  // The list of optional studies needs names, sites and dates only.
  // Leave their high-entropy page identifiers out of every initial HTML.
  const directory = source.directory.map((s) =>
    included.has(s.id)
      ? s
      : {
          ...s,
          index: {
            ...s.index,
            lookup: source.keys.get(s.id),
            series: s.index.series.map((item) => ({ ...item, pages: [] })),
          },
        },
  )
  return { directory, blocks }
}
