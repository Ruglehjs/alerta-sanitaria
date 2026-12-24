import type { CSSProperties } from 'react'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { SampleDetail } from '@/components/SampleDetail'
import { riverPath, visit } from '@/navigation'
import { MetalSelect } from './RiverFilters'
import { date, ficha, metals, type Metal, type Station } from '@/data'
import type { RiverResult } from '@/riverReport'

export function RiverWeek({
  week,
  station,
  metal,
}: {
  station: Station
  metal: Metal
  week: RiverResult['week']
}) {
  return (
    <figure className="riverWeek">
      <figcaption>
        <MetalSelect
          metal={metal}
          onChange={(next) => visit(riverPath(station, next))}
        />
        <small>mg/L</small>
        <a href={ficha} target="_blank" rel="noreferrer">
          Expediente SMA
        </a>
      </figcaption>
      <div className="weekPlot" key={station + metal}>
        {week.every(({ top }) => top === null) && (
          <span className="unquantified">
            Sin cifras cuantificables esta semana
          </span>
        )}
        <svg aria-hidden="true" viewBox="0 0 6 100" preserveAspectRatio="none">
          <defs>
            <linearGradient
              id="weekFill"
              x2="0"
              y2="100"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="currentColor" stopOpacity=".3" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {week.map(({ top, day }, i) => {
            const prev = week[i - 1]?.top
            if (top == null || prev == null) return null
            const line = `M${i - 1} ${prev}L${i} ${top}`
            return (
              <g key={day}>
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
        {week.map(({ day, sample, label, top }) => {
          const content = (
            <>
              <span className="weekGuide" aria-hidden="true">
                {top !== null && (
                  <i
                    style={
                      {
                        top: top + '%',
                        '--rise': 'calc(var(--plot) * ' + (1 - top / 100) + ')',
                      } as CSSProperties
                    }
                  />
                )}
              </span>
              <b data-long={label.length > 5}>{label.replace('< ', '<')}</b>{' '}
              <time dateTime={day}>{date(day, false)}</time>
            </>
          )
          return sample ? (
            <Dialog key={day}>
              <DialogTrigger asChild>
                <button
                  className="weekDay"
                  title={`Ver muestra del ${date(day)}, ${label} mg/L de ${metals[metal][1].toLowerCase()}`}
                >
                  {content}
                </button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <SampleDetail p={sample} metal={metal} />
              </DialogContent>
            </Dialog>
          ) : (
            <div className="weekDay" key={day}>
              <span className="sr-only">Sin muestra el </span>
              {content}
            </div>
          )
        })}
      </div>
    </figure>
  )
}
