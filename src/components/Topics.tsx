import { RiArrowRightLine } from '@remixicon/react'

const topics = [
  [
    '/potable',
    'Agua potable',
    'Controles de la red por comuna',
    'agua-potable',
  ],
  [
    '/alimentos',
    'Riego y alimentos',
    'Canales, captaciones y cultivos',
    'riego',
  ],
  [
    '/cronologia',
    'Caso Los Bronces',
    'Cronología, noticias y documentos',
    'los-bronces',
  ],
] as const

export function Topics() {
  return (
    <section className="topics">
      <h2>¿Qué quieres consultar?</h2>
      <div className="shortcuts">
        {topics.map(([url, title, detail, photo]) => (
          <a href={url} key={url}>
            <img src={`/photos/${photo}.webp`} alt="" loading="lazy" />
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
