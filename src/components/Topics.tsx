import { RiArrowRightLine } from '@remixicon/react'
import { MeasurementArt, TimelineArt, ContributionsArt } from './TopicArt'

import { presidentAt } from '@/portraits'
import type { RiverCase } from '@/rios/model'
import { scopedPath } from '@/navigation'

const topics = [
  [
    'mediciones',
    'Mediciones',
    'Agua y alimentos por fecha y lugar',
    MeasurementArt,
  ],
  [
    'cronologia',
    'Cronología',
    'Los hitos del caso Los\u00a0Bronces',
    TimelineArt,
  ],
  [
    'aportes-ciudadanos',
    'Aportes ciudadanos',
    'Lecturas que comparte la comunidad',
    ContributionsArt,
  ],
] as const

export function Topics({ river }: { river?: RiverCase }) {
  const terms =
    river &&
    Array.from(new Set(river.hitos.map((h) => presidentAt(h.fecha))))
      .filter((index) => index >= 0)
      .slice(0, 5)
      .reverse()
  const descriptions = {
    mediciones: 'Resultados por lugar y fecha',
    cronologia: 'Qué pasó y quién intervino',
    'aportes-ciudadanos': 'Comparte documentos y antecedentes',
  }
  return (
    <section className="topics">
      <h2>¿Qué quieres consultar?</h2>
      <div className="shortcuts">
        {topics.map(([url, title, detail, Art]) => (
          <a href={scopedPath(river?.id ?? 'mapocho', url)} key={url}>
            {url === 'cronologia' ? <TimelineArt terms={terms} /> : <Art />}
            <div>
              <h3>{title}</h3>
              <p>{river ? descriptions[url] : detail}</p>
            </div>
            <RiArrowRightLine size={20} aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}
