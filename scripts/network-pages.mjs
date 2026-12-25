import { createHash } from 'node:crypto'
import {
  buildIndex,
  checkPage,
  indexPath,
  keys,
  latestPath,
  latestReadings,
  pagePath,
  pageSize,
  seriesRows,
  towns,
} from '../src/networkPages.ts'

export function writeNetworkPages(document, write) {
  const version = createHash('sha256')
    .update(JSON.stringify([pageSize, towns, document]))
    .digest('hex')
  const index = buildIndex(document, version)
  const { source, published, sheet, unit, timeZone } = index
  const latest = latestReadings(document)
  write(indexPath, JSON.stringify(index))
  write(
    latestPath,
    JSON.stringify({
      source,
      published,
      sheet,
      unit,
      timeZone,
      version,
      readings: latest,
    }),
  )
  for (const town of towns) {
    for (const metal of keys) {
      const series = seriesRows(document.readings, town, metal)
      for (let start = 0; start < series.length; start += pageSize) {
        const page = start / pageSize + 1
        const rows = series.slice(start, start + pageSize)
        const result = { version, town, metal, page, rows }
        checkPage(result, index, town, metal, page)
        write(pagePath(version, town, metal, page), JSON.stringify(result))
      }
    }
  }
}
