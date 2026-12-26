import { RiArrowRightLine } from '@remixicon/react'
import { Section, type Selection } from './Desglose'
import { num } from '@/data'
import {
  monitoringPath,
  copperDay,
  copperDecrease,
  copperReference,
  copperTitle,
  agencyDay,
  monitoringPlaces,
} from './monitoreo'
import { Manganese } from './Manganeso'
import { Labels } from './Rotulos'
import { FieldReadings } from './Terreno'
import type { Comparisons } from './cotejo'

function CopperLinks({ rows }: { rows: NonNullable<Comparisons['copper']> }) {
  return (
    <details className="researchReadings">
      <summary>Ver las seis tomas del 19 y el 23</summary>
      <table>
        <caption>Cobre total en mg/L · Hora de Chile</caption>
        <thead>
          <tr>
            <th scope="col">Punto</th>
            <th scope="col">19 dic</th>
            <th scope="col">23 dic</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ site, peak, last }) => (
            <tr key={site}>
              <th scope="row">
                {monitoringPlaces[site]}{' '}
                <small>{copperDecrease(peak.value, last.value)}</small>
              </th>
              {[peak, last].map(({ day, value, time }) => (
                <td key={day}>
                  <a
                    href={monitoringPath(site, 'cu', day)}
                    aria-label={
                      monitoringPlaces[site] +
                      ', ' +
                      day.slice(-2) +
                      ' de diciembre, ' +
                      time +
                      ' h, ' +
                      num(value) +
                      ' mg/L. Ver serie.'
                    }
                  >
                    {num(value)}
                    <small>{time} h</small>
                  </a>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

export function MonitoringReport({
  facts,
  selection,
}: {
  facts?: Comparisons
  selection: Selection
}) {
  const { comparison, copper } = facts ?? {}
  return (
    <section className="broncesChecks" aria-labelledby="cross-title">
      <h3 id="cross-title">Qué muestran los informes públicos</h3>

      {comparison && (
        <div className="broncesCheck">
          <h4>Una muestra, dos horas distintas</h4>
          <p>
            En Los Almendros, el 17 de diciembre de 2026, la planilla de
            muestreo del Centro de Ecología Aplicada (CEA) indica las{' '}
            <strong>{comparison.sheetTime}</strong>. El acta de terreno y el
            certificado coinciden en las <strong>{comparison.time}</strong>, 22
            minutos después.
          </p>
          <a
            className="broncesGraph"
            href={monitoringPath('RM-LA', 'mnd', agencyDay)}
          >
            Ver la muestra del 17 de diciembre <RiArrowRightLine aria-hidden />
          </a>
        </div>
      )}
      {facts?.field && (
        <FieldReadings rows={facts.field} selection={selection} />
      )}
      {facts && <Manganese facts={facts} selection={selection} />}
      {facts?.labels && <Labels data={facts.labels} selection={selection} />}
      {copper && (
        <Section
          className="broncesCheck"
          selection={selection}
          name="cobre"
          label="Cobre en los tres puntos de control"
        >
          <h4>{copperTitle}</h4>
          <p>
            {copperReference} El 23, el cobre total seguía por encima de lo
            medido el 18 en cada lugar.
          </p>
          <a
            className="broncesGraph"
            href={monitoringPath('SF-PMS', 'cu', copperDay, 'RM-LA')}
          >
            Comparar el cobre en el gráfico <RiArrowRightLine aria-hidden />
          </a>
          <CopperLinks rows={copper} />
        </Section>
      )}
      <Section
        className="broncesCheck"
        selection={selection}
        name="unidad"
        label="Dos unidades de conductividad"
      >
        <p>
          Para la conductividad en los esteros San Francisco y Yerba Loca, la
          planilla 544889 dice <strong>pS/cm</strong> en la celda F962. La
          resolución ambiental usa <strong>µS/cm</strong>. Es otro programa de
          control. La diferencia de unidades no indica un cambio en la calidad
          del agua.
        </p>
      </Section>
    </section>
  )
}
