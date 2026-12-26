import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowRightLine,
  RiDownload2Line,
  RiShareFill,
} from '@remixicon/react'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { ImageActions } from '@/components/ImageActions'
import { num } from '@/data'
import { Plot } from '@/explorer/Plot'
import { visit } from '@/navigation'
import { findingPath } from './informe'
import recordUrl from '../explorer/data/colina-2019.json?url'
import {
  clockAt,
  colinaPath,
  crossing,
  describe,
  duration,
  exportColina,
  format,
  isComplete,
  type Moment,
  type Record2019,
} from './colina'
import './colina.css'

export function useColina(active: boolean) {
  const [data, setData] = useState<Record2019 | null>()
  useEffect(() => {
    if (!active || data !== undefined) return
    const controller = new AbortController()
    fetch(recordUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('Registro no disponible')
        return response.json()
      })
      .then((rows) => {
        if (!controller.signal.aborted) setData(isComplete(rows) ? rows : null)
      })
      .catch(() => {
        if (!controller.signal.aborted) setData(null)
      })
    return () => controller.abort()
  }, [active, data])
  return { data, again: () => setData(undefined) }
}

type Props = { at: Moment; data: Record2019 }

export function ShareColina({ at, data }: Props) {
  const { when, result, detail } = describe(data, at)
  const path = colinaPath(at)
  const makeImage = useCallback(async () => {
    const { colinaImage } = await import('./colinaImage')
    return colinaImage(data, at)
  }, [at, data])
  return (
    <Dialog>
      <DialogTrigger className="explorerShare">
        <RiShareFill aria-hidden="true" /> Compartir
      </DialogTrigger>
      <DialogContent className="shareSheet explorerShareSheet">
        <DialogTitle>Compartir el registro de Colina</DialogTitle>
        <ImageActions
          label={'Colina · ' + when}
          url={
            typeof window === 'undefined'
              ? path
              : new URL(path, location.origin).href
          }
          text={[
            'Archivos filtrados de Anglo American · Colina',
            when,
            result,
            detail,
            'Agua de proceso. Se desconoce cuánto llegó al río.',
          ].join(' · ')}
          name={
            'colina-2019-' + (at.flow ? 'caudales-' : 'volumen-') + at.second
          }
          makeImage={makeImage}
        />
      </DialogContent>
    </Dialog>
  )
}

function RecordChart({
  data,
  at,
  onPick,
}: Props & { onPick: (at: Moment) => void }) {
  const [preview, setPreview] = useState<number>()
  const second = preview ?? at.second
  const { when, readings, result, detail, unit } = describe(data, {
    ...at,
    second,
  })
  // El archivo guarda milésimas de m³ y de L/s. El eje usa las unidades originales.
  const series = useMemo(
    () =>
      (at.flow ? [data.entrada, data.salida] : [data.acumulado]).map((v) =>
        v.map((n) => n / 1000),
      ),
    [at.flow, data],
  )
  const pick = (n: number) => {
    setPreview(undefined)
    if (at.second !== n) onPick({ ...at, second: n })
  }
  return (
    <div className="ex-graph archivePlot">
      <div className="ex-split archiveStep">
        <div role="group" aria-label="Dato de la presentación">
          {['Volumen', 'Caudales'].map((name, i) => (
            <button
              key={name}
              aria-pressed={at.flow === !!i}
              onClick={() => {
                if (at.flow !== !!i) onPick({ ...at, flow: !!i })
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="ex-step">
          <button
            aria-label="Segundo anterior"
            disabled={!second}
            onClick={() => pick(second - 1)}
          >
            <RiArrowLeftSLine />
          </button>
          <span>{when}</span>
          <button
            aria-label="Segundo siguiente"
            disabled={second === duration}
            onClick={() => pick(second + 1)}
          >
            <RiArrowRightSLine />
          </button>
        </div>
      </div>
      <div className="archiveValues" aria-live="polite" aria-atomic="true">
        {readings.map(({ name, value }) => (
          <div key={name}>
            <span>{name}</span>
            <strong>
              {format(value)} <small>{unit}</small>
            </strong>
          </div>
        ))}
        {!at.flow && <p>{detail}.</p>}
      </div>
      <Plot
        className="archiveDraw"
        seriesKey={at.flow ? 'caudales' : 'volumen'}
        series={series}
        second={second}
        clock={(n) => clockAt(data, n).time.slice(0, 5)}
        reference={at.flow ? undefined : data.capacidad}
        slider={{
          'aria-label': 'Recorrer el registro de Colina por segundo',
          'aria-valuetext': when + ' · ' + result,
          onChange: (e) => setPreview(e.target.valueAsNumber),
          onPointerDown: (e) => e.currentTarget.setPointerCapture(e.pointerId),
          onPointerUp: (e) => pick(e.currentTarget.valueAsNumber),
          onPointerCancel: () => setPreview(undefined),
          onKeyUp: (e) => pick(e.currentTarget.valueAsNumber),
          onBlur: (e) => pick(e.currentTarget.valueAsNumber),
        }}
        legend={
          at.flow ? (
            <>
              <span className="archiveEntry">
                <i />
                Entrada · L/s
              </span>
              <span className="archiveExit">
                <i />
                Salida · L/s
              </span>
            </>
          ) : (
            <span>
              <i />
              Capacidad del pretil · {num(data.capacidad)} m³
            </span>
          )
        }
      />
      <div className="archiveJumps">
        {[
          [0, 'Inicio'],
          [crossing, 'Supera la capacidad'],
          [duration, 'Fin'],
        ].map(([n, label]) => (
          <button
            key={n}
            aria-pressed={second === n}
            onClick={() => pick(Number(n))}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ColinaStudy({
  at,
  state,
}: {
  at: Moment
  state: ReturnType<typeof useColina>
}) {
  const { data, again } = state
  const select = (next: Moment) => visit(colinaPath(next))
  return (
    <section className="archiveStudy" aria-labelledby="archive-heading">
      <div className="researchSource">
        <span className="researchTag">
          Archivos filtrados de Anglo American
        </span>
      </div>
      <h2 id="archive-heading">Rebalse en Colina</h2>
      <p>
        {at.flow
          ? 'El gráfico muestra cuánta agua entró y salió del estanque por segundo.'
          : 'La barrera podía retener 428,7 m³. Se desconoce cuánto llegó al río.'}
      </p>
      {data ? (
        <RecordChart at={at} data={data} onPick={select} />
      ) : data === null ? (
        <p role="alert">
          No se pudo cargar la serie.{' '}
          <button className="ex-link" onClick={again}>
            Reintentar
          </button>
        </p>
      ) : (
        <p role="status">Cargando los registros de la presentación…</p>
      )}
      <p>
        Registro de la presentación 50, lámina 10. La copia no tiene
        certificación independiente.
      </p>
      <a className="ex-link archiveMore" href={findingPath('colina')}>
        Qué describen las cifras de 260 y 408 m³{' '}
        <RiArrowRightLine aria-hidden />
      </a>
      <details open={at.sources} className="ex-fold archiveSources">
        <summary
          onClick={(e) => {
            e.preventDefault()
            select({ ...at, sources: !at.sources })
          }}
        >
          Cómo se calculó y descarga
        </summary>
        <p>
          La presentación interna 50, láminas 9 y 10, muestra la capacidad del
          pretil y el volumen acumulado del rebalse en la estación SAR 2. El
          pretil es la barrera que retiene el líquido. Su capacidad es una
          referencia física.
        </p>
        <p>
          Los registros van de las 23:30 del 1 de enero a las 00:15 del 2. El
          archivo no indica zona horaria. Conservamos los 2.701 registros, uno
          por segundo, y redondeamos a tres decimales al final del cálculo.
        </p>
        <p>
          Durante los 1.406 segundos en que el acumulado aumentó, entraron
          1.137,744 m³ y salieron 300,537 m³. El saldo fue de 837,207 m³. Al
          descontar 428,7 m³ de contención quedan 408,507 m³ teóricos. La
          presentación informa 408 m³.
        </p>
        <p>
          Dos documentos del ZIP describen el mismo incidente. La planilla 46,
          hoja 2019, fila 8, informa 260 m³ como cantidad derramada o afectada y
          menciona el suelo. La presentación 50 estima el volumen que superó la
          contención. La procedencia de las copias no tiene certificación
          independiente.
        </p>
        <div className="ex-links">
          <a href={findingPath('colina', 'fuentes')}>
            Ver la planilla y las láminas consultadas
          </a>
          {data && (
            <button className="ex-action" onClick={() => exportColina(data)}>
              <RiDownload2Line aria-hidden />
              Descargar 2.701 registros (CSV)
            </button>
          )}
        </div>
      </details>
    </section>
  )
}
