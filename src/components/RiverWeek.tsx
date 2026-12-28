import {
  Fragment,
  lazy,
  Suspense,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { markLabels, markShape } from '@/readingMarks'
import { MarkKey } from './MarkKey'
import type { CoverPoint } from '@/hero'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { date, ficha, metals, type Metal, type Station } from '@/data'
import type { RiverResult } from '@/riverReport'

const SampleDetail = lazy(async () => ({
  default: (await import('./SampleDetail')).SampleDetail,
}))

export function RiverWeek({
  week,
  limits,
  station,
  metal,
}: {
  station: Station
  metal: Metal
  week: RiverResult['week']
  limits: number[]
}) {
  return (
    <figure className="riverWeek">
      <figcaption>
        <span>
          Semana al {date(week[week.length - 1].day, false)}{' '}
          <small>· mg/L</small>
        </span>
        <a href={ficha} target="_blank" rel="noreferrer">
          Expediente SMA
        </a>
      </figcaption>
      <CoverPlot
        week={week}
        limits={limits}
        key={station + metal}
        render={(i, content) => {
          const { day, sample, label } = week[i]
          return sample ? (
            <Dialog key={day}>
              <DialogTrigger asChild>
                <button
                  className="weekDay"
                  data-tone={week[i].mark?.tone}
                  title={`Ver muestra del ${date(day)}, ${label} mg/L de ${metals[metal][1].toLowerCase()}`}
                >
                  {content}
                </button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <Suspense
                  fallback={
                    <>
                      <DialogTitle>Detalle de la muestra</DialogTitle>
                      <DialogDescription>Cargando medición…</DialogDescription>
                    </>
                  }
                >
                  <SampleDetail p={sample} metal={metal} />
                </Suspense>
              </DialogContent>
            </Dialog>
          ) : (
            <div className="weekDay" key={day}>
              <span className="sr-only">Sin muestra el </span>
              {content}
            </div>
          )
        }}
      />
    </figure>
  )
}

export function CoverPlot({
  week,
  render,
  independent = false,
  limits = [],
  empty = 'Sin cifras cuantificables esta semana',
}: {
  week: CoverPoint[]
  render: (index: number, children: ReactNode) => ReactNode
  independent?: boolean
  limits?: number[]
  empty?: string
}) {
  const marks = week.flatMap(({ mark }) => (mark ? [mark] : []))
  const range = limits.length === 2
  const atLimit = week.some((p) => p.atLimit)
  const labels = markLabels(range, atLimit)
  return (
    <>
      <div
        className="weekPlot"
        style={{ '--days': week.length } as CSSProperties}
        data-independent={independent || undefined}
      >
        {week.every(
          ({ top, boundary }) => top === null && boundary === undefined,
        ) && <span className="unquantified">{empty}</span>}
        {limits.map((top) => (
          <i
            key={top}
            className="weekLimit"
            aria-hidden
            style={{ top: 'calc(var(--plot) * ' + top / 100 + ')' }}
          />
        ))}
        <svg
          aria-hidden="true"
          viewBox={'0 0 ' + Math.max(1, week.length - 1) + ' 100'}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              id="weekFill"
              x2="0"
              y2="100"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="currentColor" stopOpacity=".15" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {week.map(({ top, day }, i) => {
            const prev = week[i - 1]?.top
            if (independent || top == null || prev == null) return null
            const line = `M${i - 1} ${prev}L${i} ${top}`
            return (
              <g key={day + i}>
                <path d={line + `V100H${i - 1}Z`} fill="url(#weekFill)" />
                <path
                  d={line}
                  stroke="currentColor"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
        </svg>
        {week.map(
          ({ day, id, label, top, tick, secondLine, boundary, mark }, i) => {
            const level = top ?? boundary
            const content = (
              <>
                <span className="weekGuide" aria-hidden="true">
                  {level !== undefined && mark && (
                    <i
                      data-shape={markShape(mark)}
                      style={
                        {
                          top: level + '%',
                          '--rise':
                            'calc(var(--plot) * ' + (1 - level / 100) + ')',
                        } as CSSProperties
                      }
                    />
                  )}
                </span>
                <b data-long={label.length > 5}>{label.replace('< ', '<')}</b>{' '}
                <time dateTime={day}>
                  {tick ?? date(day, false)}
                  {secondLine && <span>{secondLine}</span>}
                </time>
                {mark && (
                  <span className="sr-only"> · {labels[mark.tone]}</span>
                )}
              </>
            )
            return <Fragment key={id ?? day}>{render(i, content)}</Fragment>
          },
        )}
      </div>
      <div className="weekKey">
        <MarkKey marks={marks} range={range} atLimit={atLimit} />
        {marks.some((m) => m.qualifier === '<') && <span>▽ Menor que</span>}
        {marks.some((m) => m.qualifier === '>') && <span>△ Mayor que</span>}
        {limits.length > 0 && (
          <span className="weekKeyLimit">
            {range ? 'Rango' : 'Límite'} de riego
          </span>
        )}
      </div>
    </>
  )
}
