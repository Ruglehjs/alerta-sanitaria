import { useRef, useState, type CSSProperties } from 'react'
import {
  RiArrowDownLine as ArrowDown,
  RiArrowLeftLine as ArrowLeft,
  RiArrowRightLine as ArrowRight,
  RiArrowRightSLine as ChevronRight,
  RiMapPin2Fill as MapPin,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { Portrait, presidents } from '@/portraits'
import type { Event } from '@/events'
import { companyPhotos, minePhoto, type CompanyRecord } from '@/company'
import rivers from '../../public/geo/rios.json'
import { gauges } from '@/geo'

// El lector y el índice siguen el mismo orden, del presente al pasado.
function project([x, y]: number[]) {
  return [Math.round((x + 70.78) * 940), Math.round((-33.135 - y) * 1126)]
}
function Basin({
  selected,
  go,
  places,
}: {
  places: { label: string; point: number[]; step: number }[]
  selected: Event['place']
  go: (i: number) => void
}) {
  return (
    <figure className="basin">
      <div className="basinMap">
        <svg
          viewBox="0 0 530 380"
          aria-label="Cuenca alta del Mapocho. Norte arriba."
          role="img"
        >
          {rivers.map(({ name, points }, i) => (
            <polyline
              key={i}
              points={points.map((p) => project(p).join(',')).join(' ')}
              className={name === 'Río Mapocho' ? 'mainRiver' : ''}
            />
          ))}
          <text x="42" y="303">
            Río Mapocho
          </text>
          <text x="42" y="357">
            Santiago
          </text>
          <text x="425" y="184" transform="rotate(-55 425 184)">
            Yerba Loca
          </text>
          <text x="28" y="41">
            N ↑
          </text>
        </svg>
        {places.map((p, i) => {
          const [x, y] = project(p.point)
          return (
            <Button
              key={p.label}
              variant="ghost"
              className={'mapEvent spot' + i}
              aria-label={'Ir al hito de ' + p.label}
              aria-pressed={selected === i + 1}
              style={{
                left: (x / 530) * 100 + '%',
                top: (y / 380) * 100 + '%',
              }}
              onClick={() => go(p.step)}
            >
              <i />
              <span>{p.label}</span>
            </Button>
          )
        })}
        <span className="atlasLegend">
          <MapPin size={14} />{' '}
          {typeof selected === 'string'
            ? selected
            : selected
              ? places[selected - 1].label
              : 'Norma nacional'}
        </span>
      </div>
      <figcaption>
        Elige un punto para ver un hito. Ubicaciones de referencia, sin simular
        el recorrido del derrame. <a href="/fuentes">SMA y Sernageomin</a> ·{' '}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
      </figcaption>
    </figure>
  )
}

function Company({ record }: { record: CompanyRecord }) {
  const portrait = record.photo && companyPhotos[record.photo]
  const [photoStatus, setPhotoStatus] = useState<
    'loading' | 'loaded' | 'missing'
  >('loading')
  return (
    <section className="company" aria-label="Anglo American en este período">
      <div className="eyebrow">Anglo American</div>
      <div className="companyPerson">
        {portrait && (
          <div className="portraitFrame" data-photo={record.photo}>
            {photoStatus !== 'loaded' && (
              <span aria-hidden="true">
                {portrait.name
                  .split(' ')
                  .map((word) => word[0])
                  .join('')}
              </span>
            )}
            {photoStatus !== 'missing' && (
              <img
                data-ready={photoStatus === 'loaded'}
                src={portrait.image}
                alt={'Retrato de ' + portrait.name}
                width="118"
                height="110"
                referrerPolicy="no-referrer"
                onLoad={() => setPhotoStatus('loaded')}
                onError={() => setPhotoStatus('missing')}
              />
            )}
          </div>
        )}
        <div>
          <h4>{record.name}</h4>
          <span className="role">{record.role}</span>
        </div>
      </div>
      <p>{record.context}</p>
      <a
        className="link"
        href={record.source[1]}
        target="_blank"
        rel="noreferrer"
      >
        {record.source[0]}
      </a>
      {portrait && photoStatus === 'missing' && (
        <a
          className="link"
          href={portrait.page}
          target="_blank"
          rel="noreferrer"
        >
          Ver retrato de {portrait.name}
        </a>
      )}
    </section>
  )
}

function EventSources({ item }: { item: Event }) {
  return (
    <div className="citations">
      {item.refs.map(([title, url]) =>
        url.startsWith('/') ? (
          <a className="link" key={url} href={url}>
            {title} <ArrowRight />
          </a>
        ) : (
          <a
            className="link"
            key={url}
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            {title}
          </a>
        ),
      )}
    </div>
  )
}

function Governments({
  current,
  go,
  events,
}: {
  events: Event[]
  current: number
  go: (step: number) => void
}) {
  const select = (index: number) =>
    go(events.findIndex((e) => e.president === index))
  return (
    <div className="presidents" role="group" aria-label="Elegir gobierno">
      {presidents.map((p, i) => {
        const active = current === i
        // Cada retrato cede el mismo espacio al activo, sin alterar el orden
        // cronológico ni desplazar los controles de lectura.
        const shift =
          i < current
            ? -i - 0.5
            : i > current
              ? presidents.length - i - 0.5
              : (presidents.length - 1) / 2 - i
        return (
          <Button
            variant="ghost"
            key={p.id}
            style={{ '--shift': shift } as CSSProperties}
            title={p.name + ' · ' + p.period}
            aria-label={p.name + ' · ' + p.period}
            aria-pressed={active}
            aria-controls="hito"
            onClick={() => select(i)}
            onKeyDown={(event) => {
              const targets: Record<string, number> = {
                ArrowLeft: Math.max(0, i - 1),
                ArrowRight: Math.min(presidents.length - 1, i + 1),
                Home: 0,
                End: presidents.length - 1,
              }
              const next = targets[event.key]
              if (next === undefined) return
              event.preventDefault()
              select(next)
              const buttons =
                event.currentTarget.parentElement?.querySelectorAll('button')
              buttons?.[next]?.focus()
            }}
          >
            <span className="silhouette">
              <Portrait index={i} />
            </span>
            <span className="surname">{p.name.split(' ').at(-1)}</span>{' '}
            <small>{p.period}</small>
          </Button>
        )
      })}
    </div>
  )
}

export default function Timeline({
  timeline: history,
}: {
  timeline?: Event[]
}) {
  const events = history!.toReversed()
  const spill = events.findIndex((e) => e.anchor === 'spill')
  const charges = events.findIndex((e) => e.anchor === 'charges')
  const places = [
    { label: 'Pérez Caldera 2', point: [-70.343229, -33.221139], step: spill },
    {
      label: 'San Francisco',
      point: gauges['SF-AYL'],
      step: events.findLastIndex((e, i) => i < spill && e.place === 2),
    },
    {
      label: 'Los Almendros',
      point: gauges['RM-LA'],
      step: events.findLastIndex((e) => e.place === 3),
    },
  ]

  const [step, setStep] = useState(0)
  const reader = useRef<HTMLDivElement>(null)
  const item = events[step]
  const person = presidents[item.president]
  function move(i: number) {
    setStep(i)
    // Al elegir un gobierno conserva la fila de retratos junto al texto.
    if (
      reader.current &&
      Math.abs(reader.current.getBoundingClientRect().top - 8) > 12
    ) {
      reader.current.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    }
  }
  function jump(i: number) {
    reader.current?.focus({ preventScroll: true })
    move(i)
  }
  return (
    <section className="timeline">
      <div className="sectionIntro caseIntro">
        <img
          src="/photos/los-bronces.webp"
          alt={minePhoto.name}
          width="1240"
          height="886"
        />
        <div className="eyebrow">Cronología · 2026 — 2000</div>
        <h2>Los Bronces y la crisis del Mapocho</h2>
        <div className="caseLinks">
          <button onClick={() => jump(spill)}>
            Ir al derrame de 2026 <ArrowDown size={16} />
          </button>
          <button onClick={() => jump(charges)}>
            Ver los tres cargos <ArrowDown size={16} />
          </button>
        </div>
      </div>
      <div
        ref={reader}
        className="reader"
        tabIndex={-1}
        role="group"
        aria-label="Cronología por gobierno"
      >
        <Governments events={events} current={item.president} go={move} />
        <div className="storyControls">
          <Button
            variant="outline"
            aria-label="Hito anterior"
            disabled={!step}
            onClick={() => move(step - 1)}
          >
            <ArrowLeft />
            <span>Anterior</span>
          </Button>
          <div className="storyProgress">
            <span>
              Hito {step + 1} de {events.length}
            </span>
            <div className="rail" aria-hidden="true">
              <div
                style={{
                  transform: 'scaleX(' + (step + 1) / events.length + ')',
                }}
              />
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => move((step + 1) % events.length)}
          >
            {step === events.length - 1 ? 'Reiniciar' : 'Siguiente'}
            <ArrowRight />
          </Button>
        </div>
        <div id="hito" aria-live="polite" aria-atomic="true">
          <div className="story" key={step}>
            <article>
              <div className="byline">
                <time>{item.date}</time>
                <span>Gobierno de {person.name}</span>
              </div>
              <h3 className="historyTitle">{item.title}</h3>
              <p>{item.text}</p>
              {item.charges && (
                <dl
                  className="charges"
                  aria-label="Clasificación de los cargos según la SMA"
                >
                  {item.charges.map(({ severity, detail }) => (
                    <div key={detail}>
                      <dt>{severity}</dt>
                      <dd>{detail}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {item.company && (
                <>
                  <p className="scope">{item.scope}</p>
                  <EventSources item={item} />
                </>
              )}
            </article>
            {item.company ? (
              <Company record={item.company} />
            ) : (
              <aside className="studyPanel studyNotice">
                <div className="kicker">Alcance y fuentes</div>
                <p>{item.scope}</p>
                <EventSources item={item} />
              </aside>
            )}
          </div>
        </div>
        <p className="scopeNote">
          La presidencia indica en qué gobierno ocurrió cada hecho. La SMA
          formuló cargos contra Anglo American Sur S.A. Las funciones indicadas
          no implican responsabilidad personal.
        </p>
      </div>
      <div className="caseArchive">
        <div className="eventIndex">
          <h3>Todos los hitos</h3>
          {events.map((event, index) => (
            <Button
              key={event.title}
              variant="ghost"
              aria-pressed={step === index}
              onClick={() => jump(index)}
            >
              <span>{event.date}</span>
              <b>{event.title}</b>
              <ChevronRight />
            </Button>
          ))}
        </div>
        <div className="mapIndex">
          <h3>Cuenca alta del Mapocho</h3>
          <Basin places={places} selected={item.place} go={jump} />
          <a className="link" href="/rios">
            Hitos de otros ríos de Chile
          </a>
        </div>
      </div>
      <a className="link mt-6" href="/aportes-ciudadanos">
        Aportes ciudadanos sobre la historia de Los Bronces <ArrowRight />
      </a>
    </section>
  )
}
