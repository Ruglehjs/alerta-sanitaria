import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import {
  RiArrowDownLine,
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCheckLine,
  RiCloseLine,
  RiFocus3Line,
  RiListUnordered,
  RiShareLine,
} from '@remixicon/react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { riverPath, scopedPath } from '@/navigation'
import { date, type Station } from '@/data'
import { riverReport } from '@/riverReport'
import { sampleId } from '@/rios/model'
import { regionalReport } from '@/rios/cover'
import { Corriente, useFlow } from './Corriente'
import { Landscape } from './Landscape'
import { fragment, useItinerary } from './itinerario'
import { JumpToData, Opening } from './Apertura'
import { reading, Skip, toReading } from './Atajo'
import { stops, type Place, type Stop } from './tramos'
import type { Sector } from './geografia'
import type { TerritoryProps } from './Territory'

const total = stops.length
const indexOf = (id: Place) => stops.findIndex((s) => s.id === id)
const nextNumber = (i: number) => String(i + 1).padStart(2, '0')
const range = (i: number) => nextNumber(i) + ' / ' + total
const info = '/fuentes?seccion=recorrido-en-3d'

function CopyLink({ link, title }: { link: string; title: string }) {
  const [feedback, set] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function share() {
    const url = new URL(link, location.href).href
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      set('Enlace copiado')
    } catch {
      set(url)
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => set(''), 4500)
  }
  return (
    <div className="copyRoute">
      <button
        type="button"
        className="mapRound"
        aria-label="Compartir este lugar"
        title="Compartir este lugar"
        onClick={share}
      >
        {feedback === 'Enlace copiado' ? <RiCheckLine /> : <RiShareLine />}
      </button>
      <span role="status">
        {feedback.startsWith('http') ? (
          <input
            aria-label="Enlace a este lugar"
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            value={feedback}
          />
        ) : (
          feedback
        )}
      </span>
    </div>
  )
}

function Sources({
  stop,
  main,
  sector,
}: {
  stop: Stop
  main: boolean
  sector?: Sector
}) {
  return (
    <>
      <DialogTitle>
        {main ? stop.label : (sector?.site ?? 'Vista del río')}
      </DialogTitle>
      <DialogDescription>
        {main
          ? stop.more
          : 'La imagen muestra el entorno de la cuenca. La fecha y el lugar de la muestra se indican junto al resultado. El encuadre no identifica la estación.'}
      </DialogDescription>
      {main && (
        <a href={stop.link} target="_blank" rel="noreferrer" className="link">
          {stop.source}
          {stop.link.endsWith('9400') && ' · ZIP de 41 MB'}
        </a>
      )}
      {main && stop.id === 'neutralizacion' && (
        <>
          <p>
            El punto rojo marca el inicio de la conducción. La unión de los
            cauces es aproximada. El 3 de diciembre la SMA vio un muro de tierra
            y piedras que separaba La Disputada de la descarga y del estero.
          </p>
          <a
            className="link"
            target="_blank"
            rel="noreferrer"
            href="https://snifa.sma.gob.cl/General/Descargar/1107458100"
          >
            Planos entregados a la SMA, anexos 2 y 3, punto 2 · ZIP
          </a>
        </>
      )}
      {main && stop.id === 'perez-caldera' && (
        <a
          className="link"
          target="_blank"
          rel="noreferrer"
          href="https://snifa.sma.gob.cl/General/Descargar/2071200009400"
        >
          Entrada y salida del túnel, planilla 3.3, filas 14 y 17 · ZIP de 41 MB
        </a>
      )}
      <div className="terrainNotes">
        <h3>Cómo leer el mapa</h3>
        <p>
          El azul representa el cauce. El rojo indica un rebalse, una descarga
          informada o una muestra sobre su referencia. Cada aviso identifica el
          hecho. El color y la velocidad son ilustrativos. No muestran hasta
          dónde llegó la descarga.
        </p>
        <p>
          El relieve tiene unos 30 metros de resolución. La imagen satelital{' '}
          {main
            ? 'es del 28 nov 2026'
            : sector?.date
              ? 'es del ' + date(sector.date)
              : 'es de Sentinel-2'}{' '}
          y tiene otra fecha que el relieve.
        </p>
        {main && (
          <p>
            Las obras se reconstruyeron con planos e imágenes. Los volúmenes son
            aproximados. El rajo pudo cambiar entre las dos capturas.
          </p>
        )}
        <a className="link" href={info}>
          Fuentes, fechas y créditos del mapa
        </a>
      </div>
    </>
  )
}

export default function Journey(props: TerritoryProps) {
  const { river, title, station, metal, search, data, rivers } = props
  const main = river === 'mapocho'
  const {
    track,
    stage,
    progress,
    current,
    paint,
    jump,
    tributary,
    chooseRiver,
  } = useItinerary(main, station, search)
  const [open, setOpen] = useState(false)
  const [free, setFree] = useState(false)
  const [attempt, retry] = useState(0)
  const { running, toggle } = useFlow()
  const [status, setStatus] = useState<'loading' | 'ready' | 'static'>(
    'loading',
  )
  const updateStatus = useCallback((value: typeof status) => {
    setStatus(value)
    if (value === 'static') setFree(false)
  }, [])
  const [sector, setSector] = useState<Sector>()
  const trigger = useRef<HTMLElement | null>(null)
  const explore = useRef<HTMLButtonElement>(null)
  const stop = stops[current]
  const pair = main && stop.id === 'yerba-loca'
  const second = pair && tributary
  const selected = second ? 'YL-ASF' : stop.station
  const i = current
  const incident =
    main && ['muro', 'camara', 'neutralizacion'].includes(stop.id)
  const report = useMemo(() => {
    if (main) return selected ? riverReport(selected, data, metal) : undefined
    const cover = rivers?.cover
    if (!rivers?.current || !cover?.length) return
    const selection = new URLSearchParams(search).get('lectura')
    const regionalSelection =
      cover.find(({ sample }) => sampleId(sample) === selection) ?? cover[0]
    return regionalReport(rivers.current, regionalSelection, cover)
  }, [data, main, metal, rivers, search, selected])
  const result = report?.result
  const adverse = result?.tone === 'high'
  const otherHigh =
    stop.id === 'camara' ||
    (pair &&
      riverReport(second ? 'SF-AYL' : 'YL-ASF', data, metal).result?.tone ===
        'high')
  const where = pair ? (second ? 'Yerba Loca' : 'San Francisco') : report?.place
  const when = result
    ? where + ' · ' + result.date
    : main
      ? stop.at
      : (sector?.site ?? 'Ríos de Chile')
  const end = i === total - 1
  const point = main
    ? second
      ? 'Yerba Loca'
      : stop.label.split(' · ')[0]
    : (sector?.site ?? title)
  const label = main ? stop.title : title
  const Title = main ? 'h2' : 'div'
  const jumpLink = main
    ? fragment(i, second)
    : scopedPath(river, 'rio') + (search ? '?' + search : '')
  const active = main && current !== 0
  const readingLink = (s: Station) =>
    s === station ? reading : riverPath(s, metal, 'mediciones')
  const [detail, setDetail] = useState(stop)
  function explain(target: Stop = stop) {
    trigger.current = document.activeElement as HTMLElement
    setDetail(target)
    setOpen(true)
  }
  function focusPin(
    secondary: boolean,
    event: React.MouseEvent<HTMLButtonElement>,
  ) {
    if (pair) return chooseRiver(secondary)
    if (secondary && stop.near) {
      if (stop.near.id !== stop.id) return jump(indexOf(stop.near.id))
      return explain({ ...stop, label: stop.near.label })
    }
    if (stop.station)
      return stop.station === station
        ? toReading(event)
        : location.assign(readingLink(stop.station))
    explain()
  }
  function keys(event: KeyboardEvent) {
    if (event.key === 'Escape' && free) {
      setFree(false)
      explore.current?.focus({ preventScroll: true })
    }
    if (
      !main ||
      status === 'loading' ||
      free ||
      event.target instanceof HTMLSelectElement ||
      event.target instanceof HTMLInputElement
    )
      return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      jump(i + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  function placeSelect() {
    return (
      <label className="choosePlace">
        <RiListUnordered size={20} aria-hidden />
        <span>Paradas</span>
        <small>{range(i)}</small>
        <RiArrowDownSLine size={18} aria-hidden />
        <select
          value={i}
          aria-label="Ir a una parada"
          onChange={(e) => jump(Number(e.target.value))}
        >
          {stops.map(({ id, title }, index) => (
            <option key={id} value={index}>
              {nextNumber(index)} · {title}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <div ref={track} className={main ? 'journeyTrack guided' : 'journeyTrack'}>
      <section
        ref={stage}
        className="journeyStage"
        data-opening={status === 'loading' || undefined}
        data-position={stop.id}
        data-secondary={second}
        data-alert={incident || adverse}
        data-running={running}
        data-mode={free ? 'libre' : 'relato'}
        onKeyDown={keys}
        aria-label={main ? 'De Los Bronces al Mapocho en 3D' : title + ' en 3D'}
      >
        <Landscape
          key={attempt}
          river={river}
          stop={stop}
          free={free}
          water={running}
          incident={incident}
          second={second}
          otherHigh={otherHigh}
          progress={progress}
          paint={paint}
          onSector={setSector}
          onReady={updateStatus}
          onPin={focusPin}
        />
        <Opening active={status === 'loading'} />
        <div className="wrap tourLayout">
          <div className="tourTop">
            {main ? (
              placeSelect()
            ) : (
              <a href={scopedPath(river, 'rios')} className="choosePlace">
                <RiListUnordered size={20} aria-hidden /> Ríos de Chile
              </a>
            )}
            <div className="tourShortcuts">
              <CopyLink title={label} link={jumpLink} />
              <JumpToData />
            </div>
          </div>
          {!free && (
            <div className="tourStory" aria-live="polite" aria-atomic="true">
              <div className="tourDate">
                <Corriente running={running} toggle={toggle} />
                {when}
              </div>
              <div className="storyWords" key={stop.id}>
                <Title className="journeyTitle">
                  {!active && main ? (
                    <>
                      De Los Bronces <br />
                      al Mapocho
                    </>
                  ) : (
                    label
                  )}
                </Title>
                {result ? (
                  <p className="tourReading">
                    <strong data-tone={result.tone}>{result.measured}</strong>{' '}
                    {result.caption}
                    {result.limit && ' (' + result.limit + ')'}.
                    {!main && report && 'note' in report && report.note && (
                      <> {report.note}</>
                    )}
                    {main &&
                      stop.id === 'mapocho' &&
                      ' Aquí se juntan el San Francisco y el Molina.'}
                    {main &&
                      stop.id === 'yerba-loca' &&
                      ' Cada estero se mide por separado.'}
                  </p>
                ) : (
                  <p>
                    {main
                      ? stop.text
                      : (rivers?.current?.pendiente ??
                        'Aquí puedes consultar las mediciones de esta cuenca.')}
                  </p>
                )}
                <div className="tourLinks">
                  {pair && (
                    <>
                      <button
                        type="button"
                        aria-pressed={!second}
                        onClick={() => chooseRiver(false)}
                      >
                        San Francisco
                      </button>
                      <button
                        type="button"
                        aria-pressed={second}
                        onClick={() => chooseRiver(true)}
                      >
                        Yerba Loca
                      </button>
                    </>
                  )}
                  {main && selected && selected !== station && !pair && (
                    <a className="sampleJump" href={readingLink(selected)}>
                      Ver medición
                    </a>
                  )}
                  {main && stop.id === 'san-enrique' && (
                    <>
                      <a className="sampleJump" href="/mediciones?estudio=siss">
                        Ver captación
                      </a>
                      <a href="/mediciones?estudio=red">Agua potable</a>
                    </>
                  )}
                  {pair && selected && selected !== station ? (
                    <a className="sampleJump" href={readingLink(selected)}>
                      Ver medición
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => explain()}
                      aria-haspopup="dialog"
                    >
                      {main ? 'Ver antecedentes' : 'Acerca del mapa'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="tourFloor">
            {!free ? (
              <div className="tourSteps">
                {main && i > 0 && (
                  <button
                    type="button"
                    className="mapRound"
                    aria-label="Parada anterior"
                    title="Parada anterior"
                    onClick={() => jump(i - 1)}
                  >
                    <RiArrowLeftSLine />
                  </button>
                )}
                {main && !end ? (
                  <button
                    type="button"
                    className="tourNext"
                    onClick={() => jump(i + 1)}
                    aria-label={'Siguiente parada · ' + stops[i + 1].title}
                  >
                    {i === 0 ? (
                      <>
                        Baja por el río <RiArrowDownLine />
                      </>
                    ) : (
                      <>
                        Siguiente <RiArrowRightSLine />
                      </>
                    )}
                  </button>
                ) : (
                  <Skip className="tourNext">
                    Ver datos del río <RiArrowDownLine />
                  </Skip>
                )}
              </div>
            ) : (
              <Corriente running={running} toggle={toggle} />
            )}
            {status === 'static' && (
              <button
                type="button"
                className="tourExplore"
                onClick={() => retry((v) => v + 1)}
              >
                Reintentar 3D
              </button>
            )}
            {status === 'ready' && (
              <button
                ref={explore}
                type="button"
                className="tourExplore"
                aria-pressed={free}
                onClick={() => setFree(!free)}
              >
                {free ? (
                  <>
                    <RiCloseLine /> Volver
                  </>
                ) : (
                  <>
                    <RiFocus3Line /> Explorar
                  </>
                )}
              </button>
            )}
          </div>
          {free && (
            <div className="tourFree">
              <strong>{point}</strong>
              <span>Arrastra o usa las flechas para girar e inclinar.</span>
            </div>
          )}
          {main && (
            <div className="tourProgress" aria-hidden="true">
              <i />
            </div>
          )}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            className="placeDetails"
            onCloseAutoFocus={(event) => {
              if (trigger.current?.isConnected) {
                event.preventDefault()
                trigger.current.focus({ preventScroll: true })
              }
            }}
          >
            <Sources stop={detail} main={main} sector={sector} />
          </DialogContent>
        </Dialog>
      </section>
    </div>
  )
}
