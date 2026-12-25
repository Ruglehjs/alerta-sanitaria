import { portraitCredits } from '@/portraits'
import { Source } from './Source'

export function PortraitCredits() {
  return (
    <>
      <p>
        Los retratos presidenciales de la portada y de la cronología se
        recortaron y se pasaron a blanco y negro. Se usan bajo la{' '}
        <a
          className="link"
          href="https://creativecommons.org/licenses/by/3.0/cl/deed.es"
        >
          licencia CC BY 3.0 Chile
        </a>
        .
      </p>
      {portraitCredits.map((p) => (
        <div key={p.id}>
          <Source href={p.url}>
            {p.name} · {p.period} · {p.author}
          </Source>
        </div>
      ))}
    </>
  )
}
