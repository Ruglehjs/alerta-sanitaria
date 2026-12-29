import {
  Fragment,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { coverShape, markLabels } from '@/readingMarks'
import type { CoverPoint } from '@/hero'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { date, ficha, metals, type Metal, type Station } from '@/data'
import type { RiverResult } from '@/riverReport'

import { SampleDetail } from './SampleDetail'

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
        <small className="weekHint">Elige una toma</small>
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
                  <span className="sr-only">
                    {' '}
                    · {metals[metal][1]} en mg/L · Ver muestra
                  </span>
                </button>
              </DialogTrigger>
              <DialogContent className="sampleSheet">
                <SampleDetail p={sample} metal={metal} preview />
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
  const labels = markLabels(limits.length === 2, false)
  const plot = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = plot.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!element || reduced.matches) return
    // Esperar a que se pueda ver la serie antes de iniciar el trazado.
    element.dataset.awaiting = ''
    const reveal = () => {
      observer.disconnect()
      reduced.removeEventListener('change', reveal)
      delete element.dataset.awaiting
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.15) reveal()
      },
      { threshold: 0.15 },
    )
    observer.observe(element)
    reduced.addEventListener('change', reveal)
    return reveal
  }, [])
  return (
    <div
      ref={plot}
      className="weekPlot"
      style={{ '--days': week.length } as CSSProperties}
      data-independent={independent || undefined}
      onKeyDown={(event) => {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
        if (
          !keys.includes(event.key) ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey
        )
          return
        const days = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            'button.weekDay',
          ),
        )
        const index = days.findIndex((el) => el === event.target)
        if (index < 0) return
        event.preventDefault()
        const last = days.length - 1
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : Math.min(
                  last,
                  Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)),
                )
        days[next].focus({ preventScroll: true })
      }}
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
                    data-shape={coverShape(mark)}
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
              {/* El nombre empieza con la cifra y la fecha o el laboratorio visibles. */}
              {!secondLine && (
                <span className="sr-only">
                  {tick && tick !== date(day, false)
                    ? ' · ' + date(day)
                    : ' ' + day.slice(0, 4)}
                </span>
              )}
              {mark && (
                <span className="sr-only">
                  {' '}
                  · {week[i].atLimit ? 'En el límite' : labels[mark.tone]}
                </span>
              )}
            </>
          )
          return <Fragment key={id ?? day}>{render(i, content)}</Fragment>
        },
      )}
    </div>
  )
}
