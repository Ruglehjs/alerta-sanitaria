import { ArrowRight, Camera, Clock3, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { date, hour, photos, type Station } from '@/data'

const riverTitles = {
  mapocho: 'Río Mapocho',
  'yerba-loca': 'Estero Yerba Loca',
  'san-francisco': 'Estero San Francisco',
}
function RiverHeading({ id }: { id: keyof typeof riverTitles }) {
  return (
    <div className="riverHeading">
      {Object.entries(riverTitles).map(([key, title]) => {
        const active = key === id
        const Title = active ? 'h1' : 'div'
        return (
          <div key={key} aria-hidden={!active}>
            <Title
              className={
                key === 'mapocho' ? 'heroTitle' : 'heroTitle longTitle'
              }
            >
              {title}
            </Title>
            <p>
              {key === 'mapocho'
                ? '¿Qué muestran las mediciones del agua tras las descargas de la mina Los Bronces?'
                : 'Mediciones de agua superficial en la cuenca alta del Mapocho.'}
            </p>
          </div>
        )
      })}
    </div>
  )
}
function Photo({ id }: { id: keyof typeof riverTitles }) {
  const photo = photos[id]
  return (
    <div className="picture" key={id}>
      <picture>
        {id === 'mapocho' && (
          <source
            type="image/webp"
            srcSet="/photos/mapocho-680.webp 680w, /photos/mapocho.webp 1159w"
            sizes="(max-width: 640px) 100vw, 72vw"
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
  station,
  checkedAt,
  error,
}: {
  station: Station
  checkedAt?: string
  error: boolean
}) {
  const river =
    station === 'RM-LA'
      ? 'mapocho'
      : station === 'YL-ASF'
        ? 'yerba-loca'
        : 'san-francisco'

  return (
    <div className="hero" data-river={river}>
      <Photo id={river} />
      <div className="wrap">
        <div className="eyebrow">Monitoreo ciudadano · Santiago, Chile</div>
        <RiverHeading id={river} />
        <div className="heroActions">
          <a className="caseLink" href="/cronologia">
            Ver cronología <ArrowRight size={17} />
          </a>
          <div className="time">
            <Clock3 />{' '}
            {checkedAt ? (
              'Revisión de SNIFA · ' +
              date(checkedAt) +
              ' · ' +
              hour(checkedAt) +
              ' h'
            ) : error ? (
              'Revisión no disponible'
            ) : (
              <Skeleton className="w-48 h-4" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
