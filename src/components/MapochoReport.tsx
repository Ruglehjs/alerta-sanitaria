import { gateUpdate } from '@/search/updates'
import { date, hour } from '@/data'
import { Source } from '@/components/Source'
import december24 from '@/explorer/data/gob-2026-12-24.json'
import december25 from '@/explorer/data/gob-2026-12-25.json'
import december26 from '@/explorer/data/gob-2026-12-26.json' with { type: 'json' }
import december27 from '@/explorer/data/gob-2026-12-27.json' with { type: 'json' }
import december28 from '@/explorer/data/gob-2026-12-28.json' with { type: 'json' }
import current from '@/explorer/data/gob-2026-12-29.json' with { type: 'json' }
import previous from '../../public/data/reporte-mapocho.json'

// La edición del 23 permanece disponible con su noticia y su descarga original.
const { day, intake, irrigation, drinkingWater } = previous
const { time, value, unit, earlier } = intake

export const mapocho = {
  day: current.intake.day,
  time: current.intake.time,
  checkedAt: current.checkedAt,
  reading: current.intake.value,
  evening: december25.evening,
  yesterday: december25.intake,
  morning: december25.previous,
  noon: december24.intake,
  peak: december24.peak.values['2026-12-24'],
  peakDay: december24.peak.partialDay,
  peakUntil: december24.peak.until,
  gates: december26.irrigation,
  earlierGates: {
    day: '2026-12-24',
    time: '12:00',
    closed: 18,
    total: 19,
    campaigns: 14,
  },
  url: current.url,
  chart: december24.peak.url,
  figure: december25.figure,
  figure26: december26.figure,
  provider: current.provider,
  figure29: current.figure,
  figure28: december28.figure,
  balance28: current.previousBulletin,
  intake27: december27.intake,
  figure27: december27.figure,
  balance27: december27.bulletin,
  intake26: december26.intake,
  balance:
    'https://www.gob.cl/noticias/los-bronces-gobierno-presenta-querella-contra-anglo-american-y-o/',
}

const { gates, earlierGates } = mapocho

function ReportTime({ at, on = day }: { at: string; on?: string }) {
  return <time dateTime={on + 'T' + at}>{at}</time>
}

export function IntakeReport() {
  const measured = Number(mapocho.reading.replace(',', '.'))
  const peak = Number(mapocho.peak.replace(',', '.'))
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
        <p
          className="intakeReading"
          data-level={measured > limit ? 'high' : undefined}
        >
          <strong>
            {mapocho.reading} {unit}
          </strong>
        </p>
        <p>
          {mapocho.provider} · Lectura puntual a las{' '}
          <ReportTime on={mapocho.day} at={mapocho.time} /> h
        </p>
        <details>
          <summary>Máximo parcial del {date(mapocho.peakDay, false)}</summary>
          <p
            className="intakeReading"
            data-level={peak > limit ? 'high' : undefined}
          >
            <strong>
              {mapocho.peak} {unit}
            </strong>
            {peak > limit && 'Sobre el límite de captación'}
          </p>
          <p>
            Aguas Andinas · Máximo hasta las{' '}
            <ReportTime on={mapocho.peakDay} at={mapocho.peakUntil} /> h
          </p>
        </details>
      </div>
      <div>
        <p>
          <strong
            className="text-foreground"
            data-level={measured > limit ? 'high' : undefined}
          >
            {status} de {intake.intakeLimit} {unit}
          </strong>
          <br />
          Para captar, el manganeso debe mantenerse bajo ese límite operativo.
          Una lectura aislada no confirma la reanudación.
        </p>
        <details>
          <summary>Lecturas anteriores y fuentes</summary>
          <p>{mapocho.balance28.note}</p>
          <p>
            El {date(mapocho.intake27.day, false)} a las {mapocho.intake27.time}{' '}
            h, la SISS informó {mapocho.intake27.value} {unit}.
          </p>
          <p>
            El {date(mapocho.intake26.day, false)} a las{' '}
            <ReportTime on={mapocho.intake26.day} at={mapocho.intake26.time} />{' '}
            h, la SISS informó {mapocho.intake26.value} {unit}.
          </p>
          <p>
            El {date(mapocho.evening.day, false)}, la SISS informó{' '}
            {mapocho.evening.value} {unit} a las{' '}
            <ReportTime on={mapocho.evening.day} at={mapocho.evening.time} /> h.
            A las{' '}
            <ReportTime
              on={mapocho.yesterday.day}
              at={mapocho.yesterday.time}
            />{' '}
            h había informado {mapocho.yesterday.value} {unit}.
          </p>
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
            <Source href={mapocho.figure29}>Gráfico del 29 dic</Source>
            <Source href={mapocho.balance28.url}>
              Gobierno · Balance del 28 dic
            </Source>
            <Source href={mapocho.figure28}>Gráfico del 28 dic · 07:00</Source>
            <Source href={mapocho.balance27}>Gobierno · 27 dic, 07:00</Source>
            <Source href={mapocho.figure27}>Gráfico del 27 dic</Source>
            <Source href={december26.bulletin}>Gobierno · 26 dic, 07:00</Source>
            <Source href={mapocho.figure26}>Gráfico del 26 dic</Source>
            <Source href={mapocho.figure}>Gráfico del 25 dic</Source>
            <Source href={mapocho.chart}>Máximos hasta el 24 dic</Source>
          </div>
        </details>
      </div>
      <aside
        aria-label="Estado del riego"
        className="col-span-full flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t pt-3"
      >
        <strong className="text-foreground">
          Riego · {gates.open} de {gates.total} bocatomas abiertas
        </strong>
        <span>
          Según el Gobierno, la DGA confirmó la reapertura el{' '}
          {date(gates.confirmed, false)}.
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
        <strong>{gateUpdate(gates.open)}</strong> Según el Gobierno, la DGA
        confirmó la reapertura el {date(gates.confirmed)}. La apertura comenzó
        el 25 de diciembre a las{' '}
        <time dateTime={gates.started}>{hour(gates.started)}</time> h. El
        balance no detalla la hora de cada bocatoma.
      </p>
      <p>
        El {date(earlierGates.day)} a las{' '}
        <ReportTime on={earlierGates.day} at={earlierGates.time} /> h, la DGA
        informó que{' '}
        <strong>
          {earlierGates.closed} de {earlierGates.total} bocatomas seguían
          cerradas
        </strong>{' '}
        y que llevaba {earlierGates.campaigns} campañas de muestreo. El Minsal
        autorizó reabrir Mallarauco tras cuatro días consecutivos bajo los
        límites de riego.
      </p>
      <p>
        El 25 de diciembre, el Gobierno confirmó que Mallarauco reabrió el 24 y
        que las demás seguían cerradas en ese momento. La autorización para
        abrirlas llegó esa noche.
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
