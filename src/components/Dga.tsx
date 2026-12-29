import { useState } from 'react'
import { date } from '@/data'
import { dgaLab } from '@/sources'
import { referenceFor } from '@/irrigation'
import { IrrigationCell } from './IrrigationCell'
import archive from '../../public/data/dga.json'

const parameters = {
  Mn: 'Manganeso total',
  'Mn-d': 'Manganeso disuelto',
  Cu: 'Cobre total',
  'Cu-d': 'Cobre disuelto',
  Cd: 'Cadmio total',
  As: 'Arsénico total',
  Fe: 'Hierro total',
  Mo: 'Molibdeno total',
  ph: 'pH a 25 °C',
}
type Parameter = keyof typeof parameters
const samples = archive.reports.flatMap(({ day, samples }) =>
  samples.map((sample) => ({ ...sample, day })),
)
const almendros = samples.find((s) => /Los Almendros/i.test(s.station))!

export function Dga() {
  const [parameter, select] = useState<Parameter>('Mn')
  const guide = referenceFor({
    code: parameter,
    unit: parameter === 'ph' ? '' : archive.metalUnit,
  })
  return (
    <section className="extra regional" id="dga">
      <h3>Mediciones de la Dirección General de Aguas</h3>
      <p>
        La muestra del Mapocho tomada en Los Almendros el {date(almendros.day)}{' '}
        a las {almendros.time} h registró{' '}
        <b>{almendros.values.Mn} mg/L de manganeso total</b>. Estos controles
        del Laboratorio Ambiental de la DGA se muestran aparte de los análisis
        que entregó Anglo American.
      </p>
      <details className="my-4 border-y">
        <summary className="cursor-pointer py-3 font-semibold">
          Ver {samples.length} muestras de ríos, esteros y canales
        </summary>
        <label className="flex flex-wrap items-center gap-3 py-2 text-sm">
          Parámetro de la DGA
          <select
            className="rounded-md border bg-background p-2 font-medium"
            value={parameter}
            onChange={(event) => select(event.target.value as Parameter)}
          >
            {Object.entries(parameters).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p className="note">
          Riego · {guide.label}.{' '}
          {parameter === 'ph'
            ? 'Medición en terreno, sin unidad.'
            : 'Resultados en mg/L. «<» significa que la concentración es inferior al límite indicado.'}
          {parameter === 'As' &&
            ' El informe 397/26 no da una cifra para dos muestras. En el 407/26 el análisis seguía pendiente.'}
        </p>
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">{parameters[parameter]} · DGA</caption>
          <thead>
            <tr>
              <th scope="col" className="py-2">
                Punto de muestreo
              </th>
              <th scope="col" className="px-2">
                Hora
              </th>
              <th scope="col" className="text-right">
                {parameter === 'ph' ? 'pH' : 'mg/L'}
              </th>
            </tr>
          </thead>
          {archive.reports.map((report) => (
            <tbody key={parameter + report.report}>
              <tr className="bg-muted">
                <th scope="rowgroup" colSpan={3} className="p-2">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span>{date(report.day)}</span>
                    <a
                      className="link"
                      href={report.pdf}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Informe {report.report} · PDF
                    </a>
                  </div>
                </th>
              </tr>
              {report.samples.map((sample) => (
                <tr key={sample.number} className="border-b">
                  <td className="py-2">{sample.station}</td>
                  <td className="px-2">{sample.time}</td>
                  <IrrigationCell code={parameter} value={sample.values[parameter]} />
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </details>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <a className="link" href={dgaLab} target="_blank" rel="noreferrer">
          Laboratorio Ambiental · DGA
        </a>
        <a className="link" href="/data/dga.json">
          Descargar datos de la DGA · JSON
        </a>
      </div>
    </section>
  )
}
