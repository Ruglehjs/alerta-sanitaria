// Solo viajan al lector los cruces revisados y sus referencias.
export type Source = { title: string; url: string; locator: string }
export type Row = [label: string, value: string]
export type EvidenceChart =
  | { kind: 'deadline'; rows: Row[]; elapsed: number; limit: number }
  | { kind: 'changes'; rows: Row[]; up: number }
  | { kind: 'sequence' | 'contrast'; rows: Row[] }
  | {
      kind: 'bars'
      rows: [label: string, value: string, amount: number][]
      limit?: { value: number; label: string }
    }
  | { kind: 'count'; rows: Row[]; marked: number; total: number }

export type Insight = {
  id: string
  river: string
  place: string
  date: string
  status: string
  title: string
  summary: string
  scope: string
  metric: string
  caption: string
  chart: EvidenceChart
  method: string
  sources: Source[]
  records?: { columns: string[]; rows: string[][] }
  more?: { href: string; label: string }
}

export function insightPath(id: string, sources = false, table = false) {
  return (
    '/datos-importantes?hallazgo=' +
    encodeURIComponent(id) +
    (table ? '&vista=tabla' : sources ? '&vista=fuentes' : '')
  )
}

export function selectInsight(items: Insight[], search = '') {
  const params = new URLSearchParams(search)
  const id = params.get('hallazgo')
  const river = params.get('rio')
  const index = items.findIndex((item) =>
    id ? item.id === id : item.river === river,
  )
  const missing = !!(id || river) && index < 0
  const view = missing ? null : params.get('vista')
  return {
    index: Math.max(0, index),
    missing,
    sources: view === 'fuentes' || view === 'tabla',
    table: view === 'tabla',
  }
}
