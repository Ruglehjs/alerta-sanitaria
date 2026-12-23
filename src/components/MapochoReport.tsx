import { date, hour } from '@/data'
import { Source } from '@/components/Source'
import report from '../../public/data/reporte-mapocho.json'

const { day, intake, irrigation, drinkingWater } = report
const { time, value, unit, earlier } = intake

function ReportTime({ at }: { at: string }) {
  return <time dateTime={day + 'T' + at}>{at}</time>
}

export function IntakeReport() {
  return (
    <section className="intakeReport" aria-labelledby="intake-title">
      <div>
        <h2 id="intake-title">{intake.site}</h2>
        <p>{intake.matrix}</p>
      </div>
      <div>
        <p className="intakeReading">
          <strong>
            {value} {unit}
          </strong>{' '}
          de manganeso
        </p>
        <p>
          {intake.source} · {date(day)} · <ReportTime at={time} /> h
        </p>
      </div>
      <div>
        <p>
          Gob.cl cita un límite de {intake.intakeLimit} {unit} para esta
          captación. El reporte no precisa la fracción, el método ni el
          identificador de la muestra.
        </p>
        <Source href={report.url}>Reporte Mapocho · Gob.cl</Source>
      </div>
    </section>
  )
}

export function GatesReport() {
  return (
    <p>
      Según el balance de la DGA del {date(day)} a las{' '}
      <ReportTime at={irrigation.time} /> h, {irrigation.closed} de{' '}
      {irrigation.total} bocatomas seguían cerradas. La DGA llevaba{' '}
      {irrigation.campaigns} campañas de muestreo.
    </p>
  )
}

export function ReportDetails({ status }: { status: string }) {
  return (
    <>
      <p>
        Según la SISS, la lectura de las <ReportTime at={time} /> h fue de{' '}
        <strong>
          {value} {unit} de manganeso
        </strong>{' '}
        en agua cruda del río en la bocatoma San Enrique. El{' '}
        <a
          href={earlier.url}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          comunicado de Gob.cl
        </a>{' '}
        consigna {earlier.value} {unit} a las <ReportTime at={earlier.time} />{' '}
        h. El límite de {intake.intakeLimit} {unit} citado por el portal se
        refiere solo a esta captación.
      </p>
      <p>{status}</p>
      <GatesReport />
      <p>
        En la red de agua potable, el portal atribuye a la SISS{' '}
        {drinkingWater.analyses.toLocaleString('es-CL')} análisis sin
        incumplimientos. Es un balance agregado sin hora indicada.
      </p>
      <p className="note">
        Horas de Chile continental. Consulta del {date(report.checkedAt)} a las{' '}
        {hour(report.checkedAt)} h.
      </p>
    </>
  )
}
