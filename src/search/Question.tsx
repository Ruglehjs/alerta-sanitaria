import { RiArrowUpLine } from '@remixicon/react'
import { openChat } from './conversation'
import { smaSites, type Station } from '../data'
import type { CoverReport } from '../hero'

export function AskMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 26v-9a12 12 0 1 1 6.5 10L4 29z" />
      <path d="M9 15q3-2 7 0t7 0M10 20q3-2 6 0t6 0" />
    </svg>
  )
}

export function Question({
  report,
  readingFirst,
}: {
  report: CoverReport
  readingFirst: boolean
}) {
  const station = Object.hasOwn(smaSites, report.station)
    ? smaSites[report.station as Station].split(' · ')[0]
    : undefined
  const place = station ?? report.place
  // Usar las fechas que se ven en el gráfico incluso cuando la serie lleva
  // varios días sin una muestra nueva. No tratar un «<» como un cero.
  const points = report.result?.week.filter((p) => p.top !== null) ?? []
  const calendar = (day: string) => day.split('-').reverse().join('/')
  const analysis =
    station && points.length > 1
      ? '¿Cómo cambió el ' +
        report.name.toLowerCase() +
        ' en ' +
        station +
        ' del ' +
        calendar(points[0].day) +
        ' al ' +
        calendar(points.at(-1)!.day) +
        ' en la serie de la SMA?'
      : undefined
  const sample =
    '¿Cuál fue la última medición de ' +
    report.name.toLowerCase() +
    ' en ' +
    place +
    '?'
  const topic =
    report.river === 'mapocho'
      ? '¿Qué pasó en Los Bronces?'
      : '¿Qué pasó en ' + report.title + '?'
  const topicLabel = report.river === 'mapocho' ? 'Los Bronces' : '¿Qué pasó?'
  return (
    <section
      className={readingFirst ? 'askBelow' : 'askCover'}
      aria-label="Preguntas con IA"
      data-context={[report.title, place, report.name, report.result?.day].join(
        ' · ',
      )}
      data-sample={sample}
      data-analysis={analysis}
      data-topic={topic}
      data-topic-label={topicLabel}
    >
      <button
        id="askWater"
        type="button"
        aria-haspopup="dialog"
        onClick={(event) => openChat(event.currentTarget, 'new')}
      >
        <AskMark />
        <span>
          Pregunta a la IA<span> sobre el agua</span>…
        </span>
        <span className="askArrow">
          <RiArrowUpLine size={23} aria-hidden />
        </span>
      </button>
    </section>
  )
}
