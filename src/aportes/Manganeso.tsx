import { RiArrowRightLine } from '@remixicon/react'
import { visit } from '@/navigation'
import { studyURL } from '@/explorer/model'
import { Section, type Selection } from './Desglose'
import { findingPath, tributaries, type Tributary } from './informe'
import { agencyDay, earlierDay, agencyPath } from './monitoreo'
import type { Comparisons } from './cotejo'

type Sector = 'manganeso' | Tributary

function Upstream({
  sector,
  rows,
}: {
  sector: Tributary
  rows: NonNullable<Comparisons[Tributary]>
}) {
  const site = tributaries[sector]
  return (
    <>
      <h4>
        En los dos días, el CEA tomó la muestra antes y registró más manganeso
        disuelto
      </h4>
      <p>
        En {site.place}, los laboratorios usaron métodos distintos y no se
        confirmó la misma coordenada. La diferencia por sí sola no demuestra un
        error.
      </p>
      <div className="researchReadings">
        <table>
          <caption>Manganeso disuelto en mg/L · Hora de Chile</caption>
          <thead>
            <tr>
              <th scope="col">Diciembre de 2026</th>
              <th scope="col">CEA</th>
              <th scope="col">DGA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.day}>
                <th scope="row">
                  {row.day.slice(-2)} dic<small>DGA {row.report}</small>
                </th>
                {(['cea', 'dga'] as const).map((lab) => {
                  const time = lab === 'cea' ? row.time : row.dgaTime
                  const href = studyURL(
                    lab === 'cea' ? 'sma' : 'dga',
                    site[lab],
                    'mnd',
                  )
                  return (
                    <td key={lab}>
                      <a
                        href={href + '&fecha=' + row.day}
                        aria-label={
                          lab.toUpperCase() +
                          ', ' +
                          row.day.slice(-2) +
                          ' de diciembre a las ' +
                          time +
                          ', ' +
                          row[lab] +
                          ' mg/L. Ver en Mediciones.'
                        }
                      >
                        {row[lab]}
                        <small>{time} h</small>
                      </a>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Cada valor abre su gráfico en Mediciones. La cifra de la DGA del 10
        también aparece bajo níquel en otro informe.
      </p>
      <a className="broncesGraph" href={findingPath('monitoreo', 'rotulos')}>
        Ver qué dicen los dos informes <RiArrowRightLine aria-hidden />
      </a>
    </>
  )
}

export function Manganese({
  facts,
  selection,
}: {
  facts: Comparisons
  selection: Selection
}) {
  const { comparison, earlier } = facts
  const sectors: [Sector, string][] = []
  if (comparison || earlier) sectors.push(['manganeso', 'Los Almendros'])
  if (facts['san-francisco'])
    sectors.push(['san-francisco', tributaries['san-francisco'].name])
  if (facts['yerba-loca'])
    sectors.push(['yerba-loca', tributaries['yerba-loca'].name])
  if (!sectors.length) return null
  const sector = (sectors.find(([key]) => key === selection.view) ??
    sectors[0])[0]
  const rows = sector === 'manganeso' ? undefined : facts[sector]
  return (
    <Section
      className="broncesCheck"
      selection={selection}
      name={sector}
      label={
        sectors.length === 3
          ? 'Manganeso disuelto en tres sectores'
          : 'Manganeso disuelto'
      }
    >
      {sectors.length > 1 && (
        <label className="broncesSector">
          Sector
          <select
            value={sector}
            onChange={(event) => {
              const choice = sectors.find(([key]) => key === event.target.value)
              if (choice) visit(findingPath(selection.id, choice[0]))
            }}
          >
            {sectors.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div key={sector} aria-live="polite">
        {sector !== 'manganeso' && rows ? (
          <Upstream sector={sector} rows={rows} />
        ) : (
          <>
            <h4>
              {comparison && earlier
                ? 'El CEA midió más del doble de manganeso disuelto que la DGA en dos fechas'
                : 'El CEA midió más del doble de manganeso disuelto que la DGA'}
            </h4>
            <p>
              El Centro de Ecología Aplicada (CEA) y la Dirección General de
              Aguas (DGA) tomaron muestras distintas en Los Almendros y usaron
              métodos diferentes. No pudimos confirmar la misma coordenada. La
              diferencia por sí sola no demuestra un error.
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
          </>
        )}
        <p>
          El límite de riego para el manganeso total no se aplica al manganeso
          disuelto.
        </p>
      </div>
    </Section>
  )
}
