import { date, hour } from '@/data'
import { Source } from '@/components/Source'
import current from '@/explorer/data/gob-2026-12-24.json'
import previous from '../../public/data/reporte-mapocho.json'

// La edición del 23 permanece disponible con su noticia y su descarga original.
const { day, intake, irrigation, drinkingWater } = previous
const { time, value, unit, earlier } = intake

export const mapocho = {
  day: current.intake.day,
  time: current.intake.time,
  checkedAt: '2026-12-24T16:26:00-03:00',
  reading: current.intake.value,
  peak: current.peak.values['2026-12-24'],
  gates: { time: '12:00', closed: 18, total: 19, campaigns: 14 },
  url: current.url,
  chart: current.peak.url,
  balance:
    'https://www.gob.cl/noticias/los-bronces-gobierno-presenta-querella-contra-anglo-american-y-o/',
}

const { gates } = mapocho

function ReportTime({ at, on = day }: { at: string; on?: string }) {
  return <time dateTime={on + 'T' + at}>{at}</time>
}

export function IntakeReport() {
  const measured = Number(mapocho.reading.replace(',', '.'))
  const limit = Number(intake.intakeLimit.replace(',', '.'))
  const status =
    measured > limit
      ? 'Sobre el límite'
      : measured < limit
        ? 'Bajo el límite'
        : measured === limit
          ? 'En el límite'
          : 'Límite'
  return (
    <section className="intakeReport" aria-labelledby="intake-title">
      <div>
        <h2 id="intake-title">{intake.site}</h2>
        <p>{intake.matrix}, antes de tratarla.</p>
        <p>{date(mapocho.day)} · Manganeso</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          <a className="link" href="/mediciones?estudio=peak">
            Ver máximos diarios
          </a>
          <a className="link" href="/mediciones?estudio=siss">
            Lecturas de la SISS
          </a>
        </div>
      </div>
      <div>
        <p className="intakeReading">
          <strong>
            {mapocho.reading} {unit}
          </strong>
        </p>
        <p>
          SISS · Lectura puntual a las{' '}
          <ReportTime on={mapocho.day} at={mapocho.time} /> h
        </p>
        <details>
          <summary>Máximo de la jornada</summary>
          <p className="intakeReading">
            <strong>
              {mapocho.peak} {unit}
            </strong>
          </p>
          <p>
            Aguas Andinas · Máximo hasta las{' '}
            <ReportTime on={current.peak.partialDay} at={current.peak.until} />{' '}
            h
          </p>
        </details>
      </div>
      <div>
        <p>
          <strong className="text-foreground">
            {status} de {intake.intakeLimit} {unit}
          </strong>
          <br />
          Esta referencia solo vale para la captación.
        </p>
        <details>
          <summary>Lectura anterior y fuentes</summary>
          <p>
            El {date(day, false)} a las <ReportTime at={time} /> h, la SISS
            informó{' '}
            <span className="whitespace-nowrap">
              {value} {unit}
            </span>
            .
          </p>
          <p>
            Consulta del {date(mapocho.checkedAt, false)} a las{' '}
            {hour(mapocho.checkedAt)} h de Chile.
          </p>
          <div className="flex flex-wrap gap-x-4">
            <Source href={mapocho.url}>Reporte Mapocho · Gob.cl</Source>
            <Source href={mapocho.chart}>Gráfico original</Source>
          </div>
        </details>
      </div>
      <aside
        aria-label="Estado del riego"
        className="col-span-full flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t pt-3"
      >
        <strong className="text-foreground">
          Riego · {gates.closed} de {gates.total} bocatomas cerradas
        </strong>
        <span>
          El Minsal autorizó reabrir Mallarauco. DGA · Corte del{' '}
          {date(mapocho.day, false)} a las{' '}
          <ReportTime on={mapocho.day} at={gates.time} /> h.
        </span>
        <a className="link" href="/alimentos?tab=captaciones">
          Ver captaciones y fuentes
        </a>
      </aside>
    </section>
  )
}

export function GatesReport() {
  return (
    <>
      <p>
        Al {date(mapocho.day)} a las{' '}
        <ReportTime on={mapocho.day} at={gates.time} /> h, la DGA informó que{' '}
        <strong>
          {gates.closed} de {gates.total} bocatomas seguían cerradas
        </strong>{' '}
        y que llevaba {gates.campaigns} campañas de muestreo. El Minsal autorizó
        reabrir Mallarauco tras cuatro días consecutivos bajo los límites de
        riego.
      </p>
      <p>
        La hora del reporte corresponde al corte de la información. Queda por
        confirmar cuándo comenzó a circular el agua por el canal. El{' '}
        {date(day, false)} a las <ReportTime at={irrigation.time} /> h seguían
        cerradas las {irrigation.closed} bocatomas.
      </p>
    </>
  )
}

function PreviousGatesReport() {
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
      <PreviousGatesReport />
      <p>
        En la red de agua potable, el portal atribuye a la SISS{' '}
        {drinkingWater.analyses.toLocaleString('es-CL')} análisis sin
        incumplimientos. Es un balance agregado sin hora indicada.
      </p>
      <p className="note">
        Horas de Chile continental. Consulta del {date(previous.checkedAt)} a
        las {hour(previous.checkedAt)} h.
      </p>
    </>
  )
}
