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
  earlierDay,
  agencyPath,
  monitoringPlaces,
} from './monitoreo'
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
  const { comparison, copper, earlier } = facts ?? {}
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
      {(comparison || earlier) && (
        <Section
          className="broncesCheck"
          selection={selection}
          name="manganeso"
          label="Manganeso disuelto en Los Almendros"
        >
          <h4>
            {comparison && earlier
              ? 'El CEA midió más del doble de manganeso disuelto que la DGA en dos fechas'
              : 'El CEA midió más del doble de manganeso disuelto que la DGA'}
          </h4>
          <p>
            El Centro de Ecología Aplicada (CEA) y la Dirección General de Aguas
            (DGA) tomaron muestras distintas en Los Almendros y usaron métodos
            diferentes. No pudimos confirmar la misma coordenada. La diferencia
            por sí sola no demuestra un error.
          </p>
          {[
            { day: agencyDay, pair: comparison, minutes: 17 },
            { day: earlierDay, pair: earlier, minutes: 52 },
          ].map(
            ({ day, pair, minutes }) =>
              pair && (
                <a
                  className="broncesPair"
                  key={day}
                  href={agencyPath('mnd', day)}
                >
                  <strong>
                    {day.slice(-2)} dic 2026 · {minutes} minutos entre tomas
                  </strong>
                  <span>
                    CEA <b>{pair.cea} mg/L</b> a las {pair.time}
                  </span>
                  <span>
                    DGA <b>{pair.dga} mg/L</b> a las {pair.dgaTime}
                  </span>
                  <span>
                    Comparar en el gráfico <RiArrowRightLine aria-hidden />
                  </span>
                </a>
              ),
          )}
          <p>
            El límite de riego para el manganeso total no se aplica al manganeso
            disuelto.
          </p>
        </Section>
      )}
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
