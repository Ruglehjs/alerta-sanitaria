import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  MapPin,
  Camera,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Portrait, presidents } from './portraits'
import { events } from './events'
import rivers from '../public/geo/rios.json'
import { gauges } from './geo'

const places = [
  { label: 'Pérez Caldera 2', point: [-70.343229, -33.221139], step: 6 },
  { label: 'San Francisco', point: gauges['SF-AYL'], step: 7 },
  { label: 'Los Almendros', point: gauges['RM-LA'], step: 9 },
]
function project([x, y]: number[]) {
  return [Math.round((x + 70.78) * 940), Math.round((-33.135 - y) * 1126)]
}
function Basin({
  selected,
  go,
}: {
  selected: number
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
          {selected ? places[selected - 1].label : 'Norma nacional'}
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
export default function Timeline() {
  const [step, setStep] = useState(0)
  const item = events[step],
    person = presidents[item.president]
  function move(n: number) {
    setStep(n)
  }
  return (
    <section className="timeline">
      <div className="sectionIntro">
        <div className="eyebrow">Expediente Los Bronces · 2000 a 2026</div>
        <h2>Del permiso ambiental a la crisis del Mapocho</h2>
        <p>
          Recorre las decisiones y los reclamos por gobierno. Cada hito
          identifica a la autoridad que actuó y enlaza el documento o la
          declaración original.
        </p>
      </div>
      <div className="presidents" role="group" aria-label="Elegir gobierno">
        {presidents.map((p, i) => (
          <Button
            variant="ghost"
            key={p.id}
            title={p.name + ' · ' + p.period}
            aria-label={p.name + ' · ' + p.period}
            aria-pressed={i === item.president}
            onClick={() => move(events.findIndex((e) => e.president === i))}
          >
            <Portrait index={i} />
            <span>{p.name.split(' ').at(-1)}</span>
            <small>{p.period}</small>
          </Button>
        ))}
      </div>
      <div className="rail" aria-hidden="true">
        <div style={{ width: ((step + 1) / events.length) * 100 + '%' }} />
      </div>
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
        <span>
          Hito {step + 1} de {events.length}
        </span>
        <Button
          variant="outline"
          onClick={() => move(step === events.length - 1 ? 0 : step + 1)}
        >
          {step === events.length - 1 ? 'Reiniciar' : 'Siguiente'}
          <ArrowRight />
        </Button>
      </div>
      <div className="story" id="hito">
        <div aria-live="polite" aria-atomic="true">
          <article key={step}>
            <div className="byline">
              <time>{item.date}</time>
              <span>{person.name}</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" aria-label="Crédito del retrato">
                    <Camera />
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  Retrato de {person.name} · {person.author}. Recorte en blanco
                  y negro.{' '}
                  <a
                    className="link"
                    href={person.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver original y licencia <ArrowUpRight />
                  </a>
                </PopoverContent>
              </Popover>
            </div>
            <h3 className="historyTitle">{item.title}</h3>
            <p>{item.text}</p>
            <p>{item.scope}</p>
            <div className="citations">
              {item.refs.map(([title, url]) => (
                <a
                  className="link"
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {title}
                  <ArrowUpRight />
                </a>
              ))}
            </div>
          </article>
        </div>
        <Basin selected={item.place} go={move} />
      </div>
      <div className="eventIndex">
        <h3>Todos los hitos</h3>
        {events.map((e, i) => (
          <Button
            key={e.date}
            variant="ghost"
            aria-pressed={step === i}
            onClick={() => {
              move(i)
              document
                .querySelector('.storyControls')
                ?.scrollIntoView({ block: 'start' })
            }}
          >
            <span>{e.date}</span>
            <b>{e.title}</b>
            <ChevronRight />
          </Button>
        ))}
      </div>
    </section>
  )
}
