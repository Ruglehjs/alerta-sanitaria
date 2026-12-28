import { markShape, type Mark } from '@/readingMarks'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type HTMLAttributes,
  type MouseEventHandler,
} from 'react'
import { num } from '@/data'

function scaleStep(top: number) {
  const size = top / 3,
    unit = 10 ** Math.floor(Math.log10(size))
  return (
    ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10].find(
      (n) => n * unit >= size,
    ) ?? 10) * unit
  )
}

export function usePlotSize() {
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
  return { svg, id, width, height }
}

type Size = ReturnType<typeof usePlotSize>

export function plotScale(
  { width, height }: Pick<Size, 'width' | 'height'>,
  top: number,
  {
    weekDays = 0,
    labs = false,
    inset = false,
  }: { weekDays?: number; labs?: boolean; inset?: boolean } = {},
) {
  const step = scaleStep(top || 1)
  const base = height - (weekDays ? 49 : 34)
  // El halo del punto elegido tiene un radio de 11 px.
  const labelGap = inset ? 16 : 7
  const left = weekDays
    ? width / (2 * weekDays)
    : Math.max(25, num(step * 3).length * 7 + 2) + labelGap
  const right = width - (weekDays ? left : 22)
  const y = (v: number) => base - ((base - (labs ? 40 : 18)) * v) / (3 * step)
  return { left, right, base, y, step, week: !!weekDays, labelGap }
}

type FrameProps = {
  size: Size
  scale: ReturnType<typeof plotScale>
  levels: number[]
  levelEnd?: number
  selectedX?: number
  ticks: ReactNode
  children: ReactNode
  legend: ReactNode
  container: HTMLAttributes<HTMLDivElement>
  onClick?: MouseEventHandler<SVGSVGElement>
  control?: ReactNode
}

export function PlotFrame({
  size: { svg, id, width, height },
  scale: { left, right, base, y, step, week, labelGap },
  levels,
  levelEnd,
  selectedX,
  ticks,
  children,
  legend,
  container: { className, ...attributes },
  onClick,
  control,
}: FrameProps) {
  const small = width < 490
  return (
    <>
      <div
        className={className ? 'ex-plot ' + className : 'ex-plot'}
        {...attributes}
      >
        <svg
          ref={svg}
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
          onClick={onClick}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--sun)" stopOpacity=".15" />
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
                  x={left - labelGap}
                  y={y(i * step) + 4}
                  textAnchor="end"
                  fontSize={small ? 10 : 12}
                >
                  {num(Number((i * step).toPrecision(9)))}
                </text>
              )}
            </g>
          ))}
          {ticks}
          {selectedX !== undefined && (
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
              x2={levelEnd ?? (week ? width : right)}
              y1={y(level)}
              y2={y(level)}
              stroke="var(--salmon)"
              strokeDasharray="6 5"
              strokeWidth="1.5"
            />
          ))}
          {children}
        </svg>
        {control}
      </div>
      <div className="ex-legend">{legend}</div>
    </>
  )
}

export function PlotSeries({
  base,
  layer,
  trace,
  children,
}: {
  base: number
  layer: number
  trace: ReactNode
  children: ReactNode
}) {
  const color = layer ? 'var(--sky)' : 'var(--sun)'
  return (
    <g className="ex-series" stroke={color} strokeWidth={2}>
      <g
        className="ex-trace"
        style={{ '--baseline': base + 'px' } as CSSProperties}
      >
        {trace}
      </g>
      {children}
    </g>
  )
}

export function PlotLine({
  d,
  base,
  start,
  id,
  layer,
}: {
  d: string
  base: number
  start: number
  id?: string
  layer: number
}) {
  return (
    <g>
      {id && (
        <path
          d={d + ` V${base} H${start} Z`}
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
}

export function PlotPoint({
  x,
  y,
  base,
  layer,
  selected,
  size,
  title,
  mark,
  children,
}: {
  x: number
  y: number
  base: number
  layer: number
  selected: boolean
  size: number
  title: string
  mark?: Mark
  children?: ReactNode
}) {
  const series = layer ? 'var(--sky)' : 'var(--sun)'
  const color = mark ? 'var(--reading-' + mark.tone + ')' : series
  const shape = mark ? markShape(mark) : layer ? 'diamond' : 'circle'
  const hollow = shape === 'open' || !!mark?.qualifier
  return (
    <g
      style={{ '--rise': base - y + 'px' } as CSSProperties}
      transform={`translate(${x} ${y})`}
      fill={hollow || (!mark && !selected) ? 'var(--graph)' : color}
    >
      <title>{title}</title>
      {children}
      {selected && (
        <circle
          className="ex-marker"
          r={11}
          opacity={0.2}
          stroke="none"
          fill={color}
        />
      )}
      <g
        className="ex-point"
        data-tone={mark?.tone}
        data-shape={shape}
        stroke={hollow || !mark ? color : 'var(--graph)'}
        strokeWidth={hollow || !mark ? 2 : 1}
      >
        {layer > 0 && mark && (
          <circle
            r={size + 3.5}
            fill="none"
            stroke={series}
            strokeWidth={1.7}
            strokeDasharray="4 2"
          />
        )}
        {mark?.qualifier ? (
          <path
            d="M-4 -3 H4 L0 4 Z"
            transform={mark.qualifier === '>' ? 'rotate(180)' : undefined}
            fill="var(--graph)"
            strokeWidth={1.5}
          />
        ) : shape === 'diamond' ? (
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
}

export function PlotAnnotation({
  label,
  w,
  annotation,
  warning,
  color = 'var(--sun)',
}: {
  label: { x: number; y: number }
  w: number
  annotation: string
  color?: string
  warning?: number
}) {
  return (
    <g className="ex-annotation">
      <rect
        x={label.x - w / 2}
        y={label.y}
        width={w}
        height="23"
        rx="4"
        fill={color}
      />
      {warning !== undefined && (
        <path
          d={'M' + (warning - 4) + ' ' + (label.y + 22) + 'h8l-4 5z'}
          fill={color}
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
  )
}
