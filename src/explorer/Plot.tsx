import { MarkKey } from '@/components/MarkKey'
import { markLabels, type ReadingTone } from '@/readingMarks'
import { readingMark } from './verdict'
import { useMemo, type InputHTMLAttributes, type ReactNode } from 'react'
import {
  PlotFrame,
  PlotSeries,
  PlotLine,
  PlotPoint,
  PlotAnnotation,
  plotScale,
  usePlotSize,
} from './PlotFrame'
import { date, exceedance, num } from '@/data'
import { labName, dayNumber, refLabel, short, unique } from './model'
import { agencyPair } from '@/aportes/monitoreo'
import { referenceFor } from '@/irrigation'
import type { Display, Reading } from './types'

type Props = {
  display: Display
  seriesKey: string
  onCloseCompare?: () => void
  regionalTones?: Map<Reading, ReadingTone>
  entries: Reading[]
  onPick: (r: Reading) => void
}

function position(p: Reading, clock: boolean) {
  const day = dayNumber(p.day)
  if (!clock || !p.time) return day
  const [hour, min] = p.time.split(':').map(Number)
  return day + (hour * 60 + min) / 1440
}
const amount = (r: Reading) => r.value ?? r.limit!

function MeasurementPlot({
  display,
  seriesKey,
  entries,
  onPick,
  onCloseCompare,
  regionalTones,
}: Props) {
  const { primary, secondary, selected, reference } = display
  const guide =
    !reference &&
    (primary.study.area === 'rio' || primary.study.area === 'riego')
      ? referenceFor({ code: selected.parameter, unit: display.unit })
      : undefined
  const range = guide?.kind === 'range' ? guide : undefined
  const levels = reference
    ? [reference.value]
    : range
      ? [range.min, range.max]
      : []
  const measurement = (r: Reading) =>
    [r.raw, display.unit].filter(Boolean).join(' ')
  const stamp = (r: Reading) =>
    [date(r.day), r.time || r.slot].filter(Boolean).join(' · ')
  const size = usePlotSize()
  const { width, height, id } = size
  const sets = secondary ? [primary, secondary] : [primary]
  const rows = sets.flatMap((s) => s.points)
  const marks = new Map(
    rows.map((r) => [r, readingMark(display, r, regionalTones?.get(r))]),
  )
  const atLimit = rows.some((r) => r.value === reference?.value)
  const labelsByTone = markLabels(!!range, atLimit)
  const colorFor = (r: Reading) => 'var(--reading-' + marks.get(r)!.tone + ')'
  const a = primary.points[0],
    b = primary.points.at(-1)!
  const days = dayNumber(b.day) - dayNumber(a.day) + 1
  const years = a.day.slice(0, 4) !== b.day.slice(0, 4)
  const times =
    (days === 1 && rows.every((p) => p.time)) ||
    sets.some((s) => new Set(s.points.map((p) => p.day)).size < s.points.length)
  const week =
    !secondary &&
    !times &&
    !years &&
    days > 1 &&
    days <= 7 &&
    rows.every((p) => p.raw.length <= (width / days > 56 ? 8 : 5))
  const small = width < 490
  const labs = primary.study.mode === 'labs' ? unique(rows.map(labName)) : []
  // Si falta la hora de una ronda, mostrar las categorías en orden, sin interpolar.
  const rounds =
    days === 1 && rows.some((p) => !p.time && p.slot)
      ? unique(rows.map((p) => p.time || p.slot))
      : []
  const axis = (p: Reading) =>
    rounds.length
      ? rounds.indexOf(p.time || p.slot)
      : labs.length
        ? labs.indexOf(labName(p))
        : position(p, times)
  const domain = unique(rows.map(axis)).sort((a, b) => a - b)
  const min = domain[0],
    max = domain.at(-1)!
  const scale = plotScale(size, Math.max(...rows.map(amount), ...levels), {
    weekDays: week ? days : 0,
    labs: !!labs.length,
    inset:
      !!secondary && !labs.length && days === 1 && times && rows.length === 2,
  })
  const { left, right, base, y } = scale
  const x = (v: number) =>
    labs.length
      ? left + ((right - left) * (v + 0.5)) / labs.length
      : max === min
        ? width / 2
        : left + ((v - min) / (max - min)) * (right - left)
  const X = (r: Reading) => x(axis(r))
  const Y = (r: Reading) => y(amount(r))
  const labels = unique(domain.map((v) => (days === 1 ? v : Math.floor(v))))
  // La distancia entre fechas de muestreo es irregular. Reservamos siempre
  // ambos extremos y dejamos espacio para el texto entre dos marcas.
  const ticks: number[] = []
  const gap = years ? (small ? 74 : 84) : small ? 46 : 57
  for (const v of labels) {
    const prev = ticks.at(-1)
    if (
      prev === undefined ||
      v === labels.at(-1) ||
      (right - x(v) >= 1.45 * gap &&
        x(v) - (ticks.length === 1 ? left : x(prev)) >=
          (ticks.length === 1 ? 1.45 : 1) * gap)
    )
      ticks.push(v)
  }
  const cursor = entries.indexOf(selected)
  const selectedX = X(selected)
  const selectedY = Y(selected)
  // Al comparar, la fecha elegida tiene prioridad sobre las marcas vecinas.
  // Centramos también los extremos para conservar la posición de cada día.
  const selectedTick =
    !week && !times && display.monitoring ? dayNumber(selected.day) : undefined
  const visibleTicks =
    selectedTick === undefined
      ? ticks
      : [
          ...ticks.filter((n) => Math.abs(x(n) - selectedX) >= gap),
          selectedTick,
        ].sort((a, b) => a - b)
  // El eje lineal mantiene la magnitud de los picos. Si el límite y la
  // lectura quedan a pocos píxeles, indica el múltiplo sobre la toma.
  const compressed =
    !labs.length &&
    !secondary &&
    reference &&
    selected.value !== null &&
    selected.value > reference.value &&
    Math.abs(selectedY - y(reference.value)) < 10
  const factor = compressed
    ? exceedance(selected.value!, reference.value)
    : null
  // Si el múltiplo redondea a uno, conservar la cifra que marca la diferencia.
  const annotation = factor && factor !== '> 1' ? factor + '×' : selected.raw
  const w = Math.max(48, annotation.length * 7 + 18)
  // Las campañas con años de separación pueden quedar casi en la misma
  // vertical. Si la etiqueta cubre otra muestra, buscar un espacio libre.
  const edge = week ? 0 : left
  const center = Math.min(width - w / 2, Math.max(edge + w / 2, selectedX))
  const above = { x: center, y: selectedY - 35 }
  const below = { x: center, y: selectedY + 13 }
  // Si una muestra cercana tapa el aviso del límite, subirlo sobre el mismo punto.
  const candidates = compressed
    ? [above, { ...above, y: above.y - 12 }, { ...above, y: above.y - 24 }]
    : [
        above,
        below,
        { x: selectedX - w / 2 - 14, y: selectedY - 12 },
        { x: selectedX + w / 2 + 14, y: selectedY - 12 },
      ]
  const fits = ({ x, y }: { x: number; y: number }) =>
    x - w / 2 >= edge &&
    x + w / 2 <= width &&
    y >= 0 &&
    y + 23 <= base &&
    rows.every(
      (r) =>
        r === selected ||
        Math.abs(X(r) - x) > w / 2 + 7 ||
        Y(r) < y - 7 ||
        Y(r) > y + 30,
    )
  const free = candidates.filter(fits)
  const label =
    free.find((p) =>
      levels.every((level) => y(level) < p.y - 2 || y(level) > p.y + 25),
    ) ?? free[0]
  const lt = rows.some((p) => p.value === null && !p.raw.startsWith('>'))
  const gt = rows.some((p) => p.value === null && p.raw.startsWith('>'))
  return (
    <PlotFrame
      size={size}
      scale={scale}
      levels={levels}
      // El eje es horario. Solo el CEA, a las 10:48, confirma el metal total.
      levelEnd={agencyPair(display) ? (left + right) / 2 : undefined}
      selectedX={!week && !secondary && !labs.length ? selectedX : undefined}
      container={{
        tabIndex: 0,
        role: 'slider',
        'aria-label': labs.length
          ? 'Recorrer resultados por laboratorio'
          : 'Recorrer mediciones por fecha',
        'aria-valuemin': 1,
        'aria-valuemax': entries.length,
        'aria-valuenow': cursor + 1,
        'aria-valuetext':
          (labs.length ? selected.sample + ' · ' : '') +
          stamp(selected) +
          ' · ' +
          measurement(selected) +
          ' · ' +
          labelsByTone[marks.get(selected)!.tone],
        onKeyDown: (e) => {
          const moves: Record<string, number> = {
            Home: 0,
            End: entries.length - 1,
            ArrowRight: cursor + 1,
            ArrowLeft: cursor - 1,
            ArrowUp: cursor + 1,
            ArrowDown: cursor - 1,
          }
          if (Object.hasOwn(moves, e.key)) {
            e.preventDefault()
            const target = entries[moves[e.key]]
            if (target) onPick(target)
          }
        },
      }}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect(),
          px = ((e.clientX - rect.left) * width) / rect.width,
          py = ((e.clientY - rect.top) * height) / rect.height
        const distance = (p: Reading) =>
          (X(p) - px) ** 2 + (Y(p) - py) ** 2 * (week || labs.length ? 0 : 0.12)
        const nearest = rows.reduce((best, p) =>
          distance(p) < distance(best) ? p : best,
        )
        const next = secondary
          ? entries.find((p) => p.day === nearest.day)
          : nearest
        if (next) onPick(next)
      }}
      ticks={
        week
          ? Array.from({ length: days }, (_, i) => {
              const v = min + i,
                d = new Date(v * 86400000).toISOString().slice(0, 10),
                r = rows.find((p) => p.day === d),
                picked = r === selected
              return (
                <g key={d}>
                  <line
                    x1={x(v)}
                    x2={x(v)}
                    y1="18"
                    y2={base}
                    stroke={picked ? 'var(--sun)' : 'var(--steel)'}
                    strokeDasharray="3 4"
                  />
                  <text
                    x={x(v)}
                    y={base + 21}
                    textAnchor="middle"
                    fontWeight="650"
                    fontSize={small ? 10.5 : 14}
                    fill={r ? colorFor(r) : 'var(--silver)'}
                  >
                    {r?.raw ?? '—'}
                  </text>
                  <text
                    x={x(v)}
                    y={base + 40}
                    textAnchor="middle"
                    fontSize={small ? 10 : 13}
                    fill={picked ? 'var(--ink)' : undefined}
                    fontWeight={picked ? 700 : undefined}
                  >
                    {short(d)}
                  </text>
                </g>
              )
            })
          : visibleTicks.map((v, i) => {
              const time =
                days === 1 && times
                  ? rows.find((p) => position(p, times) === v)?.time
                  : undefined
              return (
                <text
                  key={v}
                  x={
                    labs.length || selectedTick !== undefined
                      ? x(v)
                      : ticks.length === 1
                        ? width / 2
                        : i === 0
                          ? left
                          : i === ticks.length - 1
                            ? right
                            : x(v)
                  }
                  y={base + 24}
                  fontSize={small ? 11 : 13}
                  fontWeight={v === selectedTick ? 700 : undefined}
                  fill={v === selectedTick ? 'var(--ink)' : undefined}
                  textAnchor={
                    labs.length ||
                    ticks.length === 1 ||
                    selectedTick !== undefined
                      ? 'middle'
                      : !i
                        ? 'start'
                        : i === ticks.length - 1
                          ? 'end'
                          : 'middle'
                  }
                >
                  {rounds[v] ||
                    labs[v] ||
                    time ||
                    date(
                      new Date(Math.floor(v) * 86400000)
                        .toISOString()
                        .slice(0, 10),
                      years,
                    )}
                </text>
              )
            })
      }
      legend={
        <>
          {reference && (
            <span>
              <i />
              Límite de {reference.use} ·{' '}
              {display.unit === 'mg/L'
                ? refLabel(reference)
                : [num(reference.value), display.unit]
                    .filter(Boolean)
                    .join(' ')}
              {agencyPair(display) && ' · Solo CEA'}
            </span>
          )}
          {range && (
            <span>
              <i />
              Rango de riego · {num(range.min, 1)} a {num(range.max, 1)}
            </span>
          )}
          <MarkKey
            marks={[...marks.values()]}
            range={!!range}
            atLimit={atLimit}
          />
          {secondary ? (
            <button className="ex-closeCompare" onClick={onCloseCompare}>
              Volver a una serie
            </button>
          ) : (
            <a href={selected.url} target="_blank" rel="noreferrer">
              {primary.study.id === 'sma'
                ? 'Anglo American · SMA'
                : primary.study.short}
            </a>
          )}
          {gt && (
            <span className="ex-qualifier">
              △ El valor es mayor que la cifra marcada.
            </span>
          )}
          {lt && (
            <span className="ex-qualifier">
              ▽ El valor es menor que la cifra marcada.
            </span>
          )}
        </>
      }
    >
      {sets.map(({ study, points }, layer) => {
        const color = layer ? 'var(--sky)' : 'var(--sun)'
        return (
          <PlotSeries
            key={seriesKey + ':' + layer}
            layer={layer}
            base={base}
            trace={
              <>
                {!!labs.length &&
                  !secondary &&
                  points.map((p) => (
                    <line
                      key={p.sample}
                      x1={X(p)}
                      x2={X(p)}
                      y1={base}
                      y2={Y(p)}
                      strokeWidth={Math.min(100, width / 6)}
                      opacity={p === selected ? 0.24 : 0.1}
                      stroke={p === selected ? color : 'var(--silver)'}
                    />
                  ))}
                {!times &&
                  study.mode !== 'spot' &&
                  (!secondary || secondary.study === primary.study) &&
                  points.map((r, i) => {
                    const prev = points[i - 1]
                    if (
                      !prev ||
                      prev.value === null ||
                      r.value === null ||
                      dayNumber(r.day) - dayNumber(prev.day) !== 1
                    )
                      return null
                    const d = `M${X(prev)},${Y(prev)} L${X(r)},${Y(r)}`
                    return (
                      <PlotLine
                        key={r.day}
                        layer={layer}
                        d={d}
                        base={base}
                        start={X(prev)}
                        id={secondary ? undefined : id}
                      />
                    )
                  })}
              </>
            }
          >
            {points.map((r, i) => {
              const selectedDay = secondary
                ? selected.day === r.day
                : r === selected
              const size = selectedDay ? 5 : rows.length > 28 ? 2.5 : 3.8
              return (
                <PlotPoint
                  key={i}
                  x={X(r)}
                  y={Y(r)}
                  title={[
                    labs.length ? r.sample : study.short,
                    stamp(r),
                    measurement(r),
                    labelsByTone[marks.get(r)!.tone],
                  ].join(' · ')}
                  layer={layer}
                  base={base}
                  size={size}
                  selected={selectedDay}
                  mark={marks.get(r)}
                >
                  {!!labs.length && !secondary && !selectedDay && (
                    <text
                      y={
                        reference &&
                        Y(r) > y(reference.value) &&
                        Y(r) - y(reference.value) < 30
                          ? -36
                          : -12
                      }
                      fill={colorFor(r)}
                      paintOrder="stroke"
                      stroke="var(--graph)"
                      strokeWidth={5}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={600}
                    >
                      {r.raw}
                    </text>
                  )}
                </PlotPoint>
              )
            })}
          </PlotSeries>
        )
      })}
      {(!week || compressed) && !secondary && label && (
        <PlotAnnotation
          key={seriesKey + ':' + cursor}
          label={label}
          w={w}
          color={colorFor(selected)}
          warning={compressed ? selectedX : undefined}
          annotation={annotation}
        />
      )}
    </PlotFrame>
  )
}

// Series completas a intervalos de un segundo, en la unidad del gráfico.
// El tiempo procede del registro, sin convertirlo a fechas de muestreo.
type RecordProps = {
  seriesKey: string
  series: number[][]
  second: number
  clock: (second: number) => string
  reference?: number
  legend: ReactNode
  slider: InputHTMLAttributes<HTMLInputElement>
  className: string
}

function RecordPlot({
  seriesKey,
  series,
  second,
  clock,
  reference,
  legend,
  slider,
  className,
}: RecordProps) {
  const size = usePlotSize()
  const { width, height, id } = size
  const last = series[0].length - 1
  // Un trazo por serie conserva todos los segundos. Al arrastrar, solo se
  // mueve el punto elegido. El SVG no necesita miles de marcadores.
  const { scale, x, paths } = useMemo(() => {
    const top = Math.max(
      reference ?? 0,
      ...series.map((values) => Math.max(...values)),
    )
    const scale = plotScale({ width, height }, top, { inset: true })
    const { left, right, y } = scale
    const x = (t: number) => left + ((right - left) * t) / last
    const paths = series.map(
      (values) =>
        'M' +
        values.map((v, t) => x(t).toFixed(2) + ',' + y(v).toFixed(2)).join('L'),
    )
    return { scale, x, paths }
  }, [width, height, series, last, reference])
  const { left, right, base, y } = scale
  const selectedX = x(second)
  const selectedY = y(series[0][second])
  const annotation = num(series[0][second])
  const w = Math.max(48, annotation.length * 7 + 18)
  // El acumulado crece hacia la derecha. Dejar libre la curva y el
  // encuentro con la línea discontinua al mover la etiqueta.
  const above = selectedY - 35
  const below =
    above < 0 ||
    (reference !== undefined &&
      y(reference) >= above - 2 &&
      y(reference) <= above + 25)
  const center = selectedX + (below ? 1 : -1) * (w / 2 - 4)
  const label = {
    x: Math.min(width - w / 2, Math.max(left + w / 2, center)),
    y: below ? selectedY + 13 : above,
  }
  return (
    <PlotFrame
      size={size}
      scale={scale}
      levels={reference === undefined ? [] : [reference]}
      selectedX={selectedX}
      container={{ className }}
      control={
        <input
          {...slider}
          type="range"
          min={0}
          max={last}
          step={1}
          value={second}
          style={{ left: left - 8, width: right - left + 16 }}
        />
      }
      ticks={[0, 1, 2, 3].map((i) => {
        const t = Math.round((i * last) / 3)
        return (
          <text
            key={t}
            x={x(t)}
            y={base + 24}
            fontSize={width < 490 ? 11 : 13}
            textAnchor="middle"
          >
            {clock(t)}
          </text>
        )
      })}
      legend={legend}
    >
      {paths.map((d, layer) => (
        <PlotSeries
          key={seriesKey + ':' + layer}
          layer={layer}
          base={base}
          trace={
            <PlotLine
              layer={layer}
              d={d}
              base={base}
              start={left}
              id={paths.length === 1 ? id : undefined}
            />
          }
        >
          <PlotPoint
            x={selectedX}
            y={y(series[layer][second])}
            base={base}
            selected
            size={5}
            layer={layer}
            title={slider['aria-valuetext'] ?? ''}
          />
        </PlotSeries>
      ))}
      {paths.length === 1 && (
        <PlotAnnotation label={label} w={w} annotation={annotation} />
      )}
    </PlotFrame>
  )
}

export function Plot(props: Props | RecordProps) {
  return 'series' in props ? (
    <RecordPlot {...props} />
  ) : (
    <MeasurementPlot {...props} />
  )
}
