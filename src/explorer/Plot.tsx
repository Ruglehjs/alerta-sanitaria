import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { date, exceedance, num } from '@/data'
import { labName, dayNumber, refLabel, short, unique } from './model'
import { referenceFor } from '@/irrigation'
import type { Display, Reading } from './types'

type Props = {
  display: Display
  seriesKey: string
  onCloseCompare?: () => void
  entries: Reading[]
  onPick: (r: Reading) => void
}

function position(p: Reading, clock: boolean) {
  const day = dayNumber(p.day)
  if (!clock || !p.time) return day
  const [hour, min] = p.time.split(':').map(Number)
  return day + (hour * 60 + min) / 1440
}
function scaleStep(top: number) {
  const size = top / 3,
    unit = 10 ** Math.floor(Math.log10(size))
  return (
    ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10].find(
      (n) => n * unit >= size,
    ) ?? 10) * unit
  )
}
const amount = (r: Reading) => r.value ?? r.limit!

export function Plot({
  display,
  seriesKey,
  entries,
  onPick,
  onCloseCompare,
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
    [date(r.day), r.time].filter(Boolean).join(' · ')
  const svg = useRef<SVGSVGElement>(null)
  const id = useId()
  const [{ width, height }, setSize] = useState({ width: 640, height: 230 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0)
        setSize({ width: Math.round(width), height: Math.round(height) })
    })
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])
  const sets = secondary ? [primary, secondary] : [primary]
  const rows = sets.flatMap((s) => s.points)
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
  const axis = (p: Reading) =>
    labs.length ? labs.indexOf(labName(p)) : position(p, times)
  const domain = unique(rows.map(axis)).sort((a, b) => a - b)
  const min = domain[0],
    max = domain.at(-1)!
  const step = scaleStep(Math.max(...rows.map(amount), ...levels) || 1)
  const base = height - (week ? 49 : 34)
  const left = week
    ? width / (2 * days)
    : Math.max(32, num(step * 3).length * 7 + 9)
  const right = width - (week ? left : 22)
  const x = (v: number) =>
    labs.length
      ? left + ((right - left) * (v + 0.5)) / labs.length
      : max === min
        ? width / 2
        : left + ((v - min) / (max - min)) * (right - left)
  const y = (v: number) =>
    base - ((base - (labs.length ? 40 : 18)) * v) / (3 * step)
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
  // El eje lineal mantiene la magnitud de los picos. Si el límite y la
  // lectura quedan a pocos píxeles, indica el múltiplo sobre la toma.
  const compressed =
    !labs.length &&
    !secondary &&
    reference &&
    selected.value !== null &&
    selected.value > reference.value &&
    Math.abs(selectedY - y(reference.value)) < 10
  const annotation = compressed
    ? exceedance(selected.value!, reference.value) + '×'
    : selected.raw
  const w = Math.max(48, annotation.length * 7 + 18)
  // Las campañas con años de separación pueden quedar casi en la misma
  // vertical. Si la etiqueta cubre otra muestra, buscar un espacio libre.
  const edge = week ? 0 : left
  const center = Math.min(width - w / 2, Math.max(edge + w / 2, selectedX))
  const above = { x: center, y: selectedY - 35 }
  const below = { x: center, y: selectedY + 13 }
  const candidates = compressed
    ? [above]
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
    <>
      <div
        className="ex-plot"
        tabIndex={0}
        role="slider"
        aria-label={
          labs.length
            ? 'Recorrer resultados por laboratorio'
            : 'Recorrer mediciones por fecha'
        }
        aria-valuemin={1}
        aria-valuemax={entries.length}
        aria-valuenow={cursor + 1}
        aria-valuetext={
          (labs.length ? selected.sample + ' · ' : '') +
          stamp(selected) +
          ' · ' +
          measurement(selected)
        }
        onKeyDown={(e) => {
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
        }}
      >
        <svg
          ref={svg}
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect(),
              px = ((e.clientX - rect.left) * width) / rect.width,
              py = ((e.clientY - rect.top) * height) / rect.height
            const distance = (p: Reading) =>
              (X(p) - px) ** 2 +
              (Y(p) - py) ** 2 * (week || labs.length ? 0 : 0.12)
            const nearest = rows.reduce((best, p) =>
              distance(p) < distance(best) ? p : best,
            )
            const next = secondary
              ? entries.find((p) => p.day === nearest.day)
              : nearest
            if (next) onPick(next)
          }}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--sun)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--sun)" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <line
                x1={week ? 0 : left}
                x2={week ? width : right}
                y1={y(i * step)}
                y2={y(i * step)}
                stroke="var(--steel)"
                strokeDasharray={i ? '3 5' : undefined}
              />
              {!week && (
                <text
                  x={left - 7}
                  y={y(i * step) + 4}
                  textAnchor="end"
                  fontSize={small ? 10 : 12}
                >
                  {num(Number((i * step).toPrecision(9)))}
                </text>
              )}
            </g>
          ))}
          {week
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
                      fill={picked ? 'var(--sun)' : 'var(--ink)'}
                    >
                      {r?.raw ?? '—'}
                    </text>
                    <text
                      x={x(v)}
                      y={base + 40}
                      textAnchor="middle"
                      fontSize={small ? 10 : 13}
                      fill={picked ? 'var(--sun)' : undefined}
                    >
                      {short(d)}
                    </text>
                  </g>
                )
              })
            : ticks.map((v, i) => {
                const time =
                  days === 1 && times
                    ? rows.find((p) => position(p, times) === v)?.time
                    : undefined
                return (
                  <text
                    key={v}
                    x={
                      labs.length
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
                    textAnchor={
                      labs.length || ticks.length === 1
                        ? 'middle'
                        : !i
                          ? 'start'
                          : i === ticks.length - 1
                            ? 'end'
                            : 'middle'
                    }
                  >
                    {labs[v] ||
                      time ||
                      date(
                        new Date(Math.floor(v) * 86400000)
                          .toISOString()
                          .slice(0, 10),
                        years,
                      )}
                  </text>
                )
              })}
          {!week && !secondary && !labs.length && (
            <line
              x1={selectedX}
              x2={selectedX}
              y1="18"
              y2={base}
              stroke="var(--sun)"
              strokeDasharray="3 5"
            />
          )}
          {levels.map((level) => (
            <line
              key={level}
              x1={week ? 0 : left}
              x2={week ? width : right}
              y1={y(level)}
              y2={y(level)}
              stroke="var(--salmon)"
              strokeDasharray="6 5"
              strokeWidth="1.5"
            />
          ))}
          {sets.map(({ study, points }, layer) => {
            const color = layer ? 'var(--sky)' : 'var(--sun)'
            return (
              <g
                key={seriesKey + ':' + layer}
                className="ex-series"
                stroke={color}
                strokeWidth={2}
              >
                <g
                  className="ex-trace"
                  style={{ '--baseline': base + 'px' } as CSSProperties}
                >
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
                        <g key={r.day}>
                          {!secondary && (
                            <path
                              d={d + ` V${base} H${X(prev)} Z`}
                              fill={'url(#' + id + ')'}
                              stroke="none"
                            />
                          )}
                          <path
                            d={d}
                            strokeDasharray={layer ? '5 3' : undefined}
                            vectorEffect="non-scaling-stroke"
                            strokeWidth={2.6}
                            fill="none"
                          />
                        </g>
                      )
                    })}
                </g>
                {points.map((r, i) => {
                  const selectedDay = secondary
                    ? selected.day === r.day
                    : r === selected
                  const size = selectedDay ? 5 : rows.length > 28 ? 2.5 : 3.8
                  return (
                    <g
                      key={i}
                      style={{ '--rise': base - Y(r) + 'px' } as CSSProperties}
                      transform={`translate(${X(r)} ${Y(r)})`}
                      fill={selectedDay ? color : 'var(--graph)'}
                    >
                      <title>
                        {[
                          labs.length ? r.sample : study.short,
                          stamp(r),
                          measurement(r),
                        ].join(' · ')}
                      </title>
                      {!!labs.length && !secondary && !selectedDay && (
                        <text
                          y={
                            reference &&
                            Y(r) > y(reference.value) &&
                            Y(r) - y(reference.value) < 30
                              ? -36
                              : -12
                          }
                          fill="var(--ink)"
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
                      {selectedDay && (
                        <circle
                          className="ex-marker"
                          r={11}
                          opacity={0.2}
                          stroke="none"
                          fill={color}
                        />
                      )}
                      <g className="ex-point">
                        {r.value === null ? (
                          <path
                            d="M-4 -3 H4 L0 4 Z"
                            transform={
                              r.raw.startsWith('>') ? 'rotate(180)' : undefined
                            }
                            fill="var(--graph)"
                            strokeWidth={1.5}
                          />
                        ) : layer ? (
                          <rect
                            transform="rotate(45)"
                            x={-size}
                            y={-size}
                            width={2 * size}
                            height={2 * size}
                          />
                        ) : (
                          <circle r={size} />
                        )}
                      </g>
                    </g>
                  )
                })}
              </g>
            )
          })}
          {(!week || compressed) && !secondary && label && (
            <g className="ex-annotation" key={seriesKey + ':' + cursor}>
              <rect
                x={label.x - w / 2}
                y={label.y}
                width={w}
                height="23"
                rx="4"
                fill={compressed ? 'var(--chart-warning)' : 'var(--sun)'}
              />
              {compressed && (
                <path
                  d={'M' + (selectedX - 4) + ' ' + (label.y + 22) + 'h8l-4 5z'}
                  fill="var(--chart-warning)"
                />
              )}
              <text
                x={label.x}
                y={label.y + 16}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="var(--graph)"
              >
                {annotation}
              </text>
            </g>
          )}
        </svg>
      </div>
      <div className="ex-legend">
        {reference && (
          <span>
            <i />
            Límite de {reference.use} ·{' '}
            {display.unit === 'mg/L'
              ? refLabel(reference)
              : [num(reference.value), display.unit].filter(Boolean).join(' ')}
          </span>
        )}
        {range && (
          <span>
            <i />
            Rango de riego · {num(range.min, 1)} a {num(range.max, 1)}
          </span>
        )}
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
      </div>
    </>
  )
}
