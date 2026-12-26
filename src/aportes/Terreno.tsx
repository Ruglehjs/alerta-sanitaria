import { visit } from '@/navigation'
import type { Comparisons } from './cotejo'
import { Section, type Selection } from './Desglose'
import { Comparison } from './Ficha'
import { CeaFiles } from './FuentesMonitoreo'
import { fieldCases, fieldViews, findingPath } from './informe'
import { fieldSummary } from './resumen'

export function FieldReadings({
  rows,
  selection,
}: {
  rows: NonNullable<Comparisons['field']>
  selection: Selection
}) {
  const view = fieldViews.find((v) => v === selection.view) ?? 'terreno'
  const entry = rows[view]
  const card = fieldSummary(view, rows)
  return (
    <Section
      className="broncesCheck"
      name={view}
      selection={selection}
      label="Tres diferencias con las actas · pH y potencial redox"
    >
      <label className="broncesSector broncesField">
        Toma
        <select
          value={view}
          onChange={(event) => {
            const next = fieldViews.find((v) => v === event.target.value)
            if (next) visit(findingPath(selection.id, next))
          }}
        >
          {fieldViews.map((v) => (
            <option key={v} value={v}>
              {fieldCases[v].label}
            </option>
          ))}
        </select>
      </label>
      <div
        className="broncesContext broncesFieldValues"
        aria-live="polite"
        aria-atomic="true"
      >
        <div>
          <h4>{card.titulo}</h4>
          <p>
            <strong>
              {card.lugar} · <time dateTime={entry.fecha}>{card.fecha}</time>
            </strong>
          </p>
          <p>{card.resumen}</p>
        </div>
        <Comparison item={card} />
        <p>{card.alcance}</p>
      </div>
      <details key={view} className="researchReadings">
        <summary>Cómo identificamos la toma</summary>
        <p>
          En el punto {entry.punto}, el muestreo fue de {entry.inicio} a{' '}
          {entry.fin} h. El equipo registró la lectura a las {entry.lectura} h.
          El certificado del Centro de Ecología Aplicada (CEA) identifica el
          acta, el punto y la hora de inicio.
        </p>
        <p>
          En los anexos públicos de la SMA, la hoja DatosMonitoreo del día{' '}
          {entry.fecha.slice(-2)} indica la muestra {entry.muestra}. La planilla
          complementaria del 17 usa {entry.muestra.replace(/\.0$/, '')}. Solo
          cambia el sufijo.
        </p>
        <CeaFiles days={[entry.fecha, '2026-12-17']} />
        <a className="broncesGraph" href={findingPath(selection.id, 'fuentes')}>
          Ver fuentes y método
        </a>
      </details>
    </Section>
  )
}
