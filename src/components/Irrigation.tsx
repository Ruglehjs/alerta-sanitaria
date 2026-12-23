import { ChevronDown, Download } from 'lucide-react'
import { Source } from '@/components/Source'
import { date } from '@/data'
import irrigation from '../../public/data/riego.json'

const { day, sites, source, parameters } = irrigation

export function Irrigation() {
  return (
    <section className="irrigation" aria-labelledby="irrigation-title">
      <div>
        <div className="eyebrow">
          Muestreo del <time dateTime={day}>{date(day)}</time>
        </div>
        <h3 id="irrigation-title">Agua de riego</h3>
        <p>
          ANAM analizó agua de cuatro canales por encargo de la Seremi de
          Agricultura de la Región Metropolitana. Las dos columnas muestran las
          tomas de la mañana y de la tarde, en hora de Chile continental.
        </p>
      </div>
      <div className="canals">
        {sites.map(({ code, name, samples }, index) => (
          <details key={code} open={index === 0}>
            <summary>
              {name} <span>{code}</span> <ChevronDown size={18} />
            </summary>
            <table>
              <caption className="sr-only">
                Agua de riego en {name} el {date(day)}, hora de Chile
                continental
              </caption>
              <thead>
                <tr>
                  <th scope="col">Parámetro</th>
                  {samples.map(({ time }) => (
                    <th scope="col" key={time}>
                      <time dateTime={day + 'T' + time}>{time}</time>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parameters.map(({ code, name, unit }, i) => (
                  <tr key={code}>
                    <th scope="row">
                      {name} {unit && <span>{unit}</span>}
                    </th>
                    {samples.map(({ time, values }) => (
                      <td key={time}>{values[i]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
      </div>
      <div>
        <p>
          La serie incluye solo mediciones de agua. Las estimaciones de ACHIPIA
          sobre alimentos y suelos quedan fuera. Estas tomas no acreditan la
          reapertura de bocatomas ni el cese de las descargas.
        </p>
        <p className="note">
          El signo «&lt;» indica un valor inferior al límite informado. La coma
          separa decimales y el punto separa miles.
        </p>
        <div className="grid justify-items-start">
          <Source href={source.pdf + '#page=9'}>
            ACHIPIA · Minuta 12 del {date(source.dated)} · p. 9
          </Source>
          <Source href={source.pdf + '#page=10'}>
            Tabla de la tarde · p. 10
          </Source>
          <a className="link py-2" href="/data/riego.json" download>
            <Download /> Descargar datos de riego (JSON)
          </a>
        </div>
      </div>
    </section>
  )
}
