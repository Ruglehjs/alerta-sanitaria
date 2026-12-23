import {
  RiArrowRightLine,
  RiCameraFill as Camera,
  RiArrowRightUpLine as ExternalLink,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { ficha, photos } from '@/data'
import type { RiverReport } from '@/riverReport'
import { RiverShare } from './RiverShare'
import { riverPath, visit } from '@/navigation'
import { StationSelect } from './RiverFilters'
import { RiverWeek } from './RiverWeek'

function Photo({ id }: { id: keyof typeof photos }) {
  const photo = photos[id]
  return (
    <div className="picture" key={id}>
      <picture>
        {id === 'mapocho' && (
          <source
            type="image/webp"
            srcSet="/photos/mapocho-680.webp 680w, /photos/mapocho.webp 1159w"
            sizes="(max-width: 819px) 100vw, 57vw"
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
      <Popover>
        <PopoverTrigger asChild>
          <Button
            className="credit"
            aria-label={'Fuente de la fotografía · ' + photo.by}
          >
            <Camera />
            <span>{photo.by}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end">
          <p className="text-sm mb-2">Foto de contexto · {photo.name}</p>
          {photo.license && (
            <p className="text-xs mb-2">
              Encuadre adaptado ·{' '}
              <a
                className="link"
                href={photo.license}
                target="_blank"
                rel="noreferrer"
              >
                {id === 'mapocho'
                  ? 'Licencia CC BY 2.0'
                  : 'Licencia CC BY-SA 3.0'}
              </a>
            </p>
          )}
          <a className="link" href={photo.url} target="_blank" rel="noreferrer">
            {photo.by} <ExternalLink />
          </a>
        </PopoverContent>
      </Popover>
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
  const { river, title, station, metal, result } = report
  const length = result
    ? (result.factor?.length ?? result.amount.length + 2)
    : 0
  return (
    <div className="hero" data-river={river}>
      <Photo id={river} />
      <div className="wrap">
        <div className="riverHeading">
          <div className="samplePlace">
            <StationSelect
              compact
              station={station}
              onChange={(next) => visit(riverPath(next, metal))}
            />
            {result && <time dateTime={result.day}>{result.date}</time>}
          </div>
          <h1
            key={river}
            className={
              river === 'mapocho' ? 'heroTitle' : 'heroTitle longTitle'
            }
          >
            {title}
          </h1>
        </div>
        {result ? (
          <>
            <div aria-live="polite" aria-atomic="true">
              <div className="heroReading" key={station + metal}>
                <span className="sr-only">{report.name}</span>
                <strong
                  className="heroNumber"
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
                      <small> mg/L</small>
                    </>
                  )}
                </strong>
                <div className="heroCaption">{result.caption}</div>
                <div className="heroReference">
                  {result.factor && (
                    <>
                      {river === 'mapocho' ? 'En el río' : 'Muestra'}{' '}
                      <b>{result.measured}</b>
                      <i />
                    </>
                  )}
                  {result.limit ? (
                    <>
                      Límite de riego <b>{result.limit}</b>
                    </>
                  ) : (
                    report.name + ' · Agua superficial'
                  )}
                </div>
              </div>
            </div>
            <RiverWeek station={station} metal={metal} week={result.week} />
          </>
        ) : loading ? (
          <>
            <Skeleton className="coverLoading" />
            <Skeleton className="weekLoading" />
          </>
        ) : (
          <div className="heroMessage">
            Sin mediciones disponibles para esta estación.
          </div>
        )}
        <div className="heroActions">
          {result && <RiverShare key={station + metal} report={report} />}
          {result || loading ? (
            <a
              className="dataLink"
              href={riverPath(station, metal, 'mediciones')}
            >
              Ver mediciones <RiArrowRightLine />
            </a>
          ) : (
            <a
              className="dataLink"
              href={ficha}
              target="_blank"
              rel="noreferrer"
            >
              Consultar SMA <ExternalLink />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
