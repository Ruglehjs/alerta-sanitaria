import { RiArrowRightLine } from '@remixicon/react'
import { MeasurementArt, TimelineArt, ContributionsArt } from './TopicArt'

const topics = [
  [
    '/mediciones',
    'Mediciones',
    'Agua y alimentos por fecha y lugar',
    MeasurementArt,
  ],
  [
    '/cronologia',
    'Cronología',
    'Los hitos del caso Los\u00a0Bronces',
    TimelineArt,
  ],
  [
    '/aportes-ciudadanos',
    'Aportes ciudadanos',
    'Lecturas que comparte la comunidad',
    ContributionsArt,
  ],
] as const

export function Topics() {
  return (
    <section className="topics">
      <h2>¿Qué quieres consultar?</h2>
      <div className="shortcuts">
        {topics.map(([url, title, detail, Art]) => (
          <a href={url} key={url}>
            <Art />
            <div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </div>
            <RiArrowRightLine size={20} aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}
