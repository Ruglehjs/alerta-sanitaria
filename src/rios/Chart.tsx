import { Plot } from '@/explorer/Plot'
import type { Display, Reading, Study } from '@/explorer/types'
import { irrigationStandard, reference } from './measurements'
import { sourceTitle } from './cover'
import {
  laboratory,
  quantity,
  slug,
  study,
  unitLabel,
  type Result,
} from './model'

// Las tomas de un mismo río pueden tener unidades y fracciones diferentes.
// Recibir solo la serie comparable y conservar cada umbral y cada laboratorio.
export function Chart({
  rows,
  selected,
  go,
}: {
  rows: Result[]
  selected: Result
  go: (row: Result) => void
}) {
  const analyses = !!laboratory(selected)
  const id = slug(study(selected))
  const points: Reading[] = rows.map((row) => ({
    study: id,
    site: row.lugar,
    day: row.fecha,
    time: row.hora ?? '',
    parameter: row.parametro,
    raw: quantity(row),
    value: row.signo === '=' ? row.valor : null,
    limit: row.signo === '=' ? null : row.valor,
    source: row.fuente,
    url: row.url,
    published: row.publicacion ?? '',
    method: row.metodo ?? '',
    sample: laboratory(row) ?? row.muestra ?? undefined,
  }))
  const dataset: Study = {
    id,
    area: 'rio',
    title: study(selected),
    short: sourceTitle(selected),
    info: selected.alcance ?? '',
    mode: analyses ? 'labs' : 'spot',
    points,
  }
  const { levels } = reference(selected)
  const display: Display = {
    primary: {
      study: dataset,
      site: selected.lugar,
      label: selected.lugar,
      points,
    },
    selected: points[rows.indexOf(selected)],
    parameter: selected.parametro,
    unit: unitLabel(selected).trim(),
    reference:
      levels.length === 1
        ? {
            value: levels[0],
            use: 'riego',
            url: analyses ? selected.url : irrigationStandard,
            source: analyses ? 'NCh 1333 según PUCV' : 'NCh 1333',
            preliminary: analyses,
          }
        : undefined,
  }
  return (
    <Plot
      display={display}
      regionalTones={
        new Map(points.map((point, i) => [point, reference(rows[i]).tone]))
      }
      entries={points}
      seriesKey={[
        id,
        selected.lugar,
        selected.parametro,
        selected.fraccion,
        selected.unidad,
        rows.length,
      ].join('|')}
      onPick={(point) => go(rows[points.indexOf(point)])}
    />
  )
}
