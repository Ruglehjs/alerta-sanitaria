import {
  ArrowDown,
  ArrowRight,
  Camera,
  ExternalLink,
  MapPin,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { ficha, photos } from '@/data'
import type { RiverReport } from '@/riverReport'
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
          {id === 'mapocho' && (
            <p className="text-xs mb-2">
              Encuadre adaptado ·{' '}
              <a
                className="link"
                href="https://creativecommons.org/licenses/by/2.0/"
                target="_blank"
                rel="noreferrer"
              >
                Licencia CC BY 2.0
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
  const { river, title, place, result } = report
  const length = result ? (result.factor ?? result.measured).length : 0
  return (
    <div className="hero" data-river={river}>
      <Photo id={river} />
      <div className="wrap">
        <div className="riverHeading">
          <div className="samplePlace">
            <MapPin aria-hidden="true" />
            {place}
            {result && <time dateTime={result.day}>{result.date}</time>}
          </div>
          <h1
            className={
              river === 'mapocho' ? 'heroTitle' : 'heroTitle longTitle'
            }
          >
            {title}
          </h1>
        </div>
        {result ? (
          <>
            <div className="heroReading">
              <strong
                className="heroNumber"
                style={
                  length > 6
                    ? { fontSize: `calc(var(--reading-size) * 6 / ${length})` }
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
                  result.measured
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
                Límite de riego <b>{result.limit}</b>
              </div>
            </div>
            <RiverWeek week={result.week} />
          </>
        ) : loading ? (
          <>
            <Skeleton className="coverLoading" />
            <Skeleton className="weekLoading" />
          </>
        ) : (
          <div className="heroMessage">
            Consulta los informes de agua superficial de esta estación en la
            SMA.
          </div>
        )}
        <div className="heroActions">
          {result || loading ? (
            <a className="dataLink" href="#mediciones">
              Ver mediciones <ArrowDown />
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
          <a className="caseLink" href="/cronologia">
            Cronología del caso <ArrowRight />
          </a>
        </div>
      </div>
    </div>
  )
}
