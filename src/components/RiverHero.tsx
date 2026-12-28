import { useRef, type ReactNode } from 'react'
import { RiArrowRightLine } from '@remixicon/react'
import { Skeleton } from '@/components/ui/skeleton'
import { ficha } from '@/data'
import { coverPhotos, type CoverReport } from '@/hero'
import type { RiverReport } from '@/riverReport'
import { RiverShare } from './RiverShare'
import { riverPath, visit } from '@/navigation'
import { StationSelect } from './RiverFilters'
import { Question } from '../search/Question'
import { RiverWeek } from './RiverWeek'

// Una misma propuesta durante toda la navegación de la pestaña local.
const readingFirst =
  import.meta.env.DEV &&
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).get('propuesta') === 'b'

function Photo({ id }: { id: string }) {
  const photo = coverPhotos[id as keyof typeof coverPhotos]
  if (!photo) return null
  return (
    <div className="picture" key={id}>
      <picture>
        {id === 'mapocho' && (
          <source
            type="image/webp"
            srcSet="/photos/mapocho-680.webp 680w, /photos/mapocho.webp 1159w"
            sizes="(max-width: 849px) 100vw, 57vw"
          />
        )}
        {id === 'yerba-loca' && (
          <source type="image/webp" srcSet="/photos/yerba-loca.webp" />
        )}
        <img
          src={'/photos/' + id + '.jpg'}
          alt={photo.name}
          fetchPriority="high"
        />
      </picture>
    </div>
  )
}

// La portada del Mapocho y las de los demás ríos usan exactamente la misma
// composición. Solo cambian las opciones, el período disponible y la fuente.
export function HeroLayout({
  report,
  loading,
  place,
  week,
  sharePath,
  detailsPath,
}: {
  report: CoverReport
  loading?: boolean
  place: ReactNode
  week: ReactNode
  sharePath: string
  detailsPath: string
}) {
  const { river, title, station, metal, result } = report
  const question = (
    <Question
      key={'ask-' + river}
      report={report}
      readingFirst={readingFirst}
    />
  )
  const length = result
    ? (result.factor?.length ??
      result.amount.length + result.unit.length * 0.55)
    : 0
  return (
    <div
      className="hero"
      data-river={river}
      data-question={readingFirst ? 'reading' : 'cover'}
    >
      <Photo id={river} />
      <div className="wrap">
        <div className="riverHeading">
          <h1
            key={river}
            className={title.length > 13 ? 'heroTitle longTitle' : 'heroTitle'}
          >
            {title}
          </h1>
          {!readingFirst && question}
        </div>
        <div className="heroSample">
          <div className="samplePlace">
            {place}
            {result && (
              <span className="sampleDate">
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
                  {result.factor ? (
                    <>
                      {result.factor}
                      <span aria-hidden="true">×</span>
                      <span className="sr-only"> veces </span>
                    </>
                  ) : (
                    <>
                      {result.amount}
                      {result.unit && <small> {result.unit}</small>}
                    </>
                  )}
                </strong>
                <div className="heroCaption">{result.caption}</div>
                <div className="heroReference">
                  {result.factor && (
                    <>
                      En el río <b>{result.measured}</b>
                      <i />
                    </>
                  )}
                  {result.limit ? (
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
          ) : loading ? (
            <Skeleton className="coverLoading" />
          ) : (
            <div className="heroMessage">
              Sin mediciones disponibles para esta estación.
            </div>
          )}
        </div>
        {readingFirst && question}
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
  report,
  loading,
}: {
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
      report={report}
      loading={loading}
      sharePath={riverPath(station, metal)}
      detailsPath={riverPath(station, metal, 'mediciones')}
      place={
        <StationSelect
          compact
          station={station}
          onChange={(station) => choose({ station })}
        />
      }
      week={
        result && (
          <RiverWeek
            station={station}
            metal={metal}
            onMetalChange={(metal) => choose({ metal })}
            week={result.week}
            limits={result.limits}
          />
        )
      }
    />
  )
}
