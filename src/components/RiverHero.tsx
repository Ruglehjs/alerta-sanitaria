import { useRef, type ReactNode } from 'react'
import {
  RiArrowDownSLine,
  RiArrowRightLine,
  RiCalendarLine,
} from '@remixicon/react'
import { Skeleton } from '@/components/ui/skeleton'
import { ficha } from '@/data'
import type { CoverReport } from '@/hero'
import { RiverScene } from './RiverScene'
import type { RiverOption } from '@/rios/model'
import type { RiverReport } from '@/riverReport'
import { RiverShare } from './RiverShare'
import { riverPath, switchRiver, visit } from '@/navigation'
import { MetalSelect, StationSelect } from './RiverFilters'
import { RiverWeek } from './RiverWeek'

export function RiverHeading({
  river,
  title,
  options,
}: {
  river: string
  title: string
  options: RiverOption[]
}) {
  const selected = options.find((o) => o.id === river)
  return (
    <div className="riverHeading">
      <div className="riverName">
        <h1
          key={river}
          className={title.length > 13 ? 'heroTitle longTitle' : 'heroTitle'}
        >
          {title}
        </h1>
        {options.length > 1 && (
          <label className="coverRiverSelect">
            <RiArrowDownSLine aria-hidden />
            <select
              aria-label="Elegir otro río"
              value={river}
              onChange={(e) => visit(switchRiver(e.target.value, 'rio'))}
            >
              {!selected && (
                <option disabled value={river}>
                  {title}
                </option>
              )}
              {options.map(({ id, nombre }) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  )
}

// La portada del Mapocho y las de los demás ríos usan exactamente la misma
// composición. Solo cambian las opciones, el período disponible y la fuente.
export function HeroLayout({
  options,
  report,
  loading,
  place,
  parameter,
  week,
  sharePath,
  detailsPath,
}: {
  options: RiverOption[]
  report: CoverReport
  loading?: boolean
  place: ReactNode
  parameter: ReactNode
  week: ReactNode
  sharePath: string
  detailsPath: string
}) {
  const { river, title, station, metal, result } = report
  const length = result ? result.amount.length + result.unit.length * 0.55 : 0
  return (
    <div className="hero" data-river={river} tabIndex={-1} id="resultado-rio">
      <div className="wrap">
        <RiverHeading river={river} title={title} options={options} />
        <RiverScene key={river} river={river} />
        <div className="heroSample">
          <div className="samplePlace">
            <div className="sampleFilters">
              {place}
              {parameter}
            </div>
            {result && (
              <span className="sampleDate">
                <RiCalendarLine aria-hidden size={16} />
                <span>Última toma</span>
                <time dateTime={result.day}>{result.date}</time>
              </span>
            )}
          </div>
          {result ? (
            <div className="sampleResult" aria-live="polite" aria-atomic="true">
              <div className="heroReading" key={station + metal}>
                <span className="sr-only">
                  Última medición de {report.name}
                </span>
                <strong
                  className="heroNumber"
                  data-tone={result.tone}
                  style={
                    length > 6
                      ? {
                          fontSize: `calc(var(--reading-size) * 6 / ${length})`,
                        }
                      : undefined
                  }
                >
                  {result.amount}
                  {result.unit && <small>{' ' + result.unit}</small>}
                </strong>
                <div className="heroVerdict">
                  <div className="heroCaption">{result.caption}</div>
                  <div
                    className="heroReference"
                    data-limit={Boolean(result.limit)}
                  >
                    {result.factor ? (
                      <>
                        <b className="heroFactor">
                          {result.factor}
                          <span aria-hidden="true">×</span>
                          <span className="sr-only"> veces</span>
                        </b>{' '}
                        el límite de <b>{result.limit}</b>
                      </>
                    ) : result.limit ? (
                      <>
                        {result.kind} <b>{result.limit}</b>
                      </>
                    ) : (
                      report.name + ' · Agua superficial'
                    )}
                  </div>
                  {report.note && <p className="heroNote">{report.note}</p>}
                </div>
              </div>
            </div>
          ) : loading ? (
            <Skeleton className="coverLoading" />
          ) : (
            <div className="heroMessage">
              Sin mediciones disponibles para esta estación.
            </div>
          )}
        </div>
        {result ? week : loading && <Skeleton className="weekLoading" />}
        <div className="heroActions">
          {result && (
            <RiverShare key={sharePath} report={report} path={sharePath} />
          )}
          {result || loading ? (
            <a className="dataLink measurementLink" href={detailsPath}>
              Ver mediciones <RiArrowRightLine />
            </a>
          ) : (
            <a
              className="dataLink"
              href={ficha}
              target="_blank"
              rel="noreferrer"
            >
              Consultar SMA
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export function RiverHero({
  options,
  report,
  loading,
}: {
  options: RiverOption[]
  report: RiverReport
  loading: boolean
}) {
  const { station, metal, result } = report
  type Selection = Pick<RiverReport, 'station' | 'metal'>
  const pending = useRef<Selection | null>(null)

  function choose(change: Partial<Selection>) {
    // La estación puede estar en camino cuando se elige el parámetro.
    // Combinar ambos cambios antes de cancelar la navegación anterior.
    const next = { ...(pending.current ?? { station, metal }), ...change }
    visit(riverPath(next.station, next.metal), (signal) => {
      pending.current = next
      const clear = () => {
        pending.current = null
      }
      signal.addEventListener('abort', clear, { once: true })
      return async (render) => {
        clear()
        render()
      }
    })
  }

  return (
    <HeroLayout
      options={options}
      report={report}
      loading={loading}
      sharePath={riverPath(station, metal) + '#resultado-rio'}
      detailsPath={riverPath(station, metal, 'mediciones')}
      place={
        <StationSelect
          compact
          station={station}
          onChange={(station) => choose({ station })}
        />
      }
      parameter={
        <MetalSelect metal={metal} onChange={(metal) => choose({ metal })} />
      }
      week={
        result && (
          <RiverWeek
            station={station}
            metal={metal}
            week={result.week}
            limits={result.limits}
          />
        )
      }
    />
  )
}
