import { RiArrowRightLine } from '@remixicon/react'

const topics = [
  [
    '/mediciones',
    'Mediciones',
    'Agua y alimentos por fecha y lugar',
    'mediciones.webp',
  ],
  [
    '/cronologia',
    'Cronología',
    'Los hitos del caso Los Bronces',
    'los-bronces.webp',
  ],
] as const

export function Topics() {
  return (
    <section className="topics">
      <h2>¿Qué quieres consultar?</h2>
      <div className="shortcuts">
        {topics.map(([url, title, detail, photo]) => (
          <a href={url} key={url}>
            <img src={`/photos/${photo}`} alt="" loading="lazy" />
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
