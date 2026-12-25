import { date, hour } from '@/data'
import { Source } from '@/components/Source'
import december24 from '@/explorer/data/gob-2026-12-24.json'
import current from '@/explorer/data/gob-2026-12-25.json'
import previous from '../../public/data/reporte-mapocho.json'

// La edición del 23 permanece disponible con su noticia y su descarga original.
const { day, intake, irrigation, drinkingWater } = previous
const { time, value, unit, earlier } = intake

export const mapocho = {
  day: current.intake.day,
  time: current.intake.time,
  checkedAt: '2026-12-25T11:33:52-03:00',
  reading: current.intake.value,
  // En el gráfico del 25, los puntos del 23 al 25 son lecturas de las 07:00.
  morning: current.previous,
  noon: december24.intake,
  peak: december24.peak.values['2026-12-24'],
  peakDay: december24.peak.partialDay,
  peakUntil: december24.peak.until,
  gates: {
    day: '2026-12-24',
    time: '12:00',
    closed: 18,
    total: 19,
    campaigns: 14,
  },
  url: current.url,
  chart: december24.peak.url,
  figure: current.figure,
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
            Lecturas puntuales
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
          <summary>Máximo parcial del {date(mapocho.peakDay, false)}</summary>
          <p className="intakeReading">
            <strong>
              {mapocho.peak} {unit}
            </strong>
          </p>
          <p>
            Aguas Andinas · Máximo hasta las{' '}
            <ReportTime on={mapocho.peakDay} at={mapocho.peakUntil} /> h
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
          <summary>Lecturas anteriores y fuentes</summary>
          <p>
            El {date(mapocho.noon.day, false)}, Aguas Andinas registró{' '}
            {mapocho.morning.value} {unit} a las{' '}
            <ReportTime on={mapocho.morning.day} at={mapocho.morning.time} /> h.
            La SISS informó {mapocho.noon.value} {unit} a las{' '}
            <ReportTime on={mapocho.noon.day} at={mapocho.noon.time} /> h.
          </p>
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
            <Source href={mapocho.figure}>Lecturas de las 07:00</Source>
            <Source href={mapocho.chart}>Máximos hasta el 24 dic</Source>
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
          Mallarauco reabrió el 24 dic. Corte de la DGA del{' '}
          {date(gates.day, false)} a las{' '}
          <ReportTime on={gates.day} at={gates.time} /> h.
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
        Al {date(gates.day)} a las <ReportTime on={gates.day} at={gates.time} />{' '}
        h, la DGA informó que{' '}
        <strong>
          {gates.closed} de {gates.total} bocatomas seguían cerradas
        </strong>{' '}
        y que llevaba {gates.campaigns} campañas de muestreo. El Minsal autorizó
        reabrir Mallarauco tras cuatro días consecutivos bajo los límites de
        riego.
      </p>
      <p>
        El 25 de diciembre, el Gobierno confirmó que Mallarauco reabrió el 24 y
        que aún no se autorizaban otras reaperturas. La DGA indicó la hora del
        reporte. Quedan por confirmar la hora de apertura y el inicio del riego.
      </p>
      <p>
        El {date(day, false)} a las <ReportTime at={irrigation.time} /> h
        seguían cerradas las {irrigation.closed} bocatomas.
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
