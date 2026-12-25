import { useEffect, useState } from 'react'
import {
  buildIndex,
  checkIndex,
  checkPage,
  indexPath,
  latestPath,
  latestReadings,
  pagePath,
  pageSize,
  seriesRows,
  type Document,
  type Metal,
  type NetworkIndex,
  type NetworkPage,
  type Row,
} from './networkPages'

const pages = import.meta.env.MODE === 'pages'
const original = 'data/potable.json'

async function load<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch('/' + path, { signal, cache: 'no-cache' })
  if (!response.ok) throw Error('No se pudo consultar el detalle de la red')
  return response.json()
}

// Mi comuna muestra únicamente el último día con resultados por comuna.
export function usePotableRows() {
  const [rows, setRows] = useState<Row[]>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    load<Document>(pages ? latestPath : original, signal)
      .then(latestReadings)
      .then((data) => {
        if (!signal.aborted) setRows(data)
      })
      .catch(() => {
        if (!signal.aborted) setRows([])
      })
    return () => controller.abort()
  }, [])
  return rows
}

type Source = { index: NetworkIndex; localRows?: Row[] }

async function loadIndex(signal: AbortSignal): Promise<Source> {
  if (pages) return { index: checkIndex(await load(indexPath, signal)) }
  // En desarrollo y en Netlify sigue disponible el documento original.
  const doc = await load<Document>(original, signal)
  return { index: buildIndex(doc), localRows: doc.readings }
}

async function loadPage(
  { index, localRows }: Source,
  town: string,
  metal: Metal,
  page: number,
  signal: AbortSignal,
) {
  const { version } = index
  if (!index.stats[town][metal].resultados)
    return { version, town, metal, page, rows: [] }
  const result: NetworkPage = localRows
    ? {
        version,
        town,
        metal,
        page,
        rows: seriesRows(localRows, town, metal).slice(
          (page - 1) * pageSize,
          page * pageSize,
        ),
      }
    : await load(pagePath(version, town, metal, page), signal)
  return checkPage(result, index, town, metal, page)
}

export function useNetworkPage(
  active: boolean,
  town: string,
  metal: Metal,
  page: number,
) {
  const [source, setSource] = useState<Source>()
  const [result, setResult] = useState<NetworkPage>()
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const { signal } = controller
    loadIndex(signal)
      .then((data) => {
        if (!signal.aborted) setSource(data)
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [active, attempt])

  useEffect(() => {
    if (!source) return
    const controller = new AbortController()
    const { signal } = controller
    setFailed(false)
    loadPage(source, town, metal, page, signal)
      .then((data) => {
        if (!signal.aborted) setResult(data)
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [source, town, metal, page])

  // Mantener la página y el foco del control hasta recibir la siguiente.
  // Nunca mostrar las filas anteriores junto a un filtro distinto.
  const current =
    result &&
    result.version === source?.index.version &&
    result.town === town &&
    result.metal === metal
      ? result
      : undefined
  return {
    current,
    stats: source?.index.stats[town],
    busy: active && !failed && current?.page !== page,
    failed,
    retry: () => {
      setFailed(false)
      retry((n) => n + 1)
    },
  }
}
