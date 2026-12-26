import { Section, type Selection } from './Desglose'
import type { Comparisons } from './cotejo'

export function Labels({
  data,
  selection,
}: {
  data: NonNullable<Comparisons['labels']>
  selection: Selection
}) {
  const { filas, seguimiento, observacion } = data
  const first = filas[0]
  return (
    <Section
      className="broncesCheck"
      selection={selection}
      name="rotulos"
      label="Manganeso y níquel en dos informes de la DGA"
    >
      <h4>Seis cifras se repiten bajo metales distintos</h4>
      <p>
        El 10 de diciembre de 2026, dos informes de la DGA registran{' '}
        <strong>{first.mnDisuelto} mg/L</strong> en San Francisco antes de Yerba
        Loca. El 412-A/26 dice <strong>manganeso disuelto</strong> y el 412/26,{' '}
        <strong>níquel disuelto</strong>. Para el níquel disuelto, el 412-A/26
        indica {first.niDisuelto} mg/L.
      </p>
      <p>
        También hay coincidencias en Yerba Loca y el río Molina. No se confirmó
        que se analizara la misma muestra.
        <strong> Falta una aclaración de la DGA.</strong>
      </p>
      <details className="researchReadings broncesLabels">
        <summary>Revisar las cifras de los tres lugares</summary>
        <p>
          Mn significa manganeso y Ni, níquel. Conservamos los nombres de las
          columnas originales. «No figura» indica que el informe no incluye esa
          columna. El signo «&lt;» indica un valor inferior al umbral informado.
        </p>
        {filas.map((row) => (
          <table key={row.numero}>
            <caption>
              {row.numero}. {row.punto.replace(/^Rio /, 'Río ')} · {row.hora} h
              · mg/L
            </caption>
            <thead>
              <tr>
                <th scope="col">Columna</th>
                <th scope="col">412-A/26</th>
                <th scope="col">412/26</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Mn</th>
                <td>
                  <strong>{row.mn}</strong>
                </td>
                <td>
                  <small>No figura</small>
                </td>
              </tr>
              <tr>
                <th scope="row">Ni</th>
                <td>{row.ni}</td>
                <td>
                  <strong>{row.niObservacion}</strong>
                </td>
              </tr>
              <tr>
                <th scope="row">Mn disuelto</th>
                <td>
                  <strong>{row.mnDisuelto}</strong>
                </td>
                <td>
                  <small>No figura</small>
                </td>
              </tr>
              <tr>
                <th scope="row">Ni disuelto</th>
                <td>{row.niDisuelto}</td>
                <td>
                  <strong>{row.niDisueltoObservacion}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        ))}
      </details>
      <p>
        La DGA emitió el 412-A/26 el 17 de diciembre para el seguimiento del
        derrame y el 412/26 el 22 para la observación del Maipo. Ambos
        identifican los puntos y las horas en la página 1.
      </p>
      <div className="broncesSourcesList ex-links">
        <a href={seguimiento.url + '#page=3'} target="_blank" rel="noreferrer">
          412-A/26 · Manganeso, pág. 3
        </a>
        <a href={observacion.url + '#page=2'} target="_blank" rel="noreferrer">
          412/26 · Níquel, pág. 2
        </a>
        <a href={seguimiento.url + '#page=4'} target="_blank" rel="noreferrer">
          412-A/26 · Níquel, pág. 4
        </a>
      </div>
    </Section>
  )
}
