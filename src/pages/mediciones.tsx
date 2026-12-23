import { StationSelect, MetalSelect } from '@/components/RiverFilters'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  RiWaterFlashFill,
  RiBookOpenFill,
  RiDownload2Fill,
} from '@remixicon/react'
import { SampleDetail } from '@/components/SampleDetail'
import { Dga } from '@/components/Dga'
import { letter21 } from '@/sources'
import { visit, riverPath } from '@/navigation'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { History, Regional, startDay } from '@/History'
import { Pages } from '@/Pages'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import {
  RiArrowRightSLine as ChevronRight,
  RiArrowRightUpLine as ArrowUpRight,
  RiArrowRightDownLine as ArrowDownRight,
  RiTableFill as Table2,
  RiLineChartFill as ChartNoAxesCombined,
  RiFlaskFill as FlaskConical,
  RiFolder3Fill as FileText,
  RiArrowRightUpLine as ExternalLink,
  RiInformationFill as Info,
  RiCalendarEventFill as CalendarDays,
} from '@remixicon/react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import {
  stations,
  metals,
  series,
  date,
  hour,
  num,
  limitLabel,
  value,
  age,
  sma,
  ficha,
  limits,
  standard,
  compare,
  type Snapshot,
  type Station,
  type Metal,
  type Point,
} from '@/data'

const Chart = lazy(() => import('@/Chart'))

function SamplePicker({
  points,
  latest,
  change,
}: {
  points: Point[]
  latest: Point
  change: (id: string) => void
}) {
  const recent = points.toReversed()
  const months = [...new Set(recent.map(({ day }) => day.slice(0, 7)))]
  const month = latest.day.slice(0, 7)
  const longSeries = recent.length > 31 && months.length > 1
  const options = longSeries
    ? recent.filter((p) => p.day.startsWith(month))
    : recent
  return (
    <>
      {longSeries && (
        <Select
          value={month}
          onValueChange={(m) =>
            change(recent.find((p) => p.day.startsWith(m))!.sample)
          }
        >
          <SelectTrigger aria-label="Mes de muestreo">
            <CalendarDays />
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {months.map((m) => (
              <SelectItem key={m} value={m}>
                {new Intl.DateTimeFormat('es-CL', {
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                }).format(new Date(m + '-01'))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select value={latest.sample} onValueChange={change}>
        <SelectTrigger aria-label="Fecha de muestra">
          <CalendarDays />
          <SelectValue>
            {date(latest.day)} · {hour(latest.sampledAt)} h
          </SelectValue>
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((p) => (
            <SelectItem value={p.sample} key={p.sample}>
              {date(p.day)} · {hour(p.sampledAt)} h
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}

export default function Measurements({
  data,
  clock,
  station,
  metal,
}: {
  data: Snapshot
  clock: number
  station: Station
  metal: Metal
}) {
  const evolution = useRef<HTMLButtonElement>(null)
  const panels = useRef<HTMLDivElement>(null)
  const [fold, show] = useState('results')
  const [sampleId, choose] = useState('')
  useEffect(() => {
    function reveal() {
      if (['#lo-barnechea', '#dga'].includes(location.hash)) {
        show('studies')
      }
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])
  useEffect(() => {
    if (fold !== 'studies') return
    const link = location.hash.slice(1)
    if (!['dga', 'lo-barnechea'].includes(link)) return
    // Al abrir un enlace antiguo se mueven dos paneles antes de quedar en su lugar.
    let active = true
    const frame = requestAnimationFrame(async () => {
      const motions = panels.current?.getAnimations({ subtree: true }) ?? []
      await Promise.allSettled(
        motions
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished),
      )
      if (active && location.hash.slice(1) === link)
        document.getElementById(link)?.scrollIntoView()
    })
    return () => {
      active = false
      cancelAnimationFrame(frame)
    }
  }, [fold])
  const [range, period] = useState('7')
  const [page, move] = useState(1)
  function setMetal(next: Metal) {
    if (next !== metal) visit(riverPath(station, next, 'mediciones'))
    move(1)
  }
  const [detail, setDetail] = useState<Point | null>(null)
  const [table, setTable] = useState(false)
  const points = series(data, station),
    latest = points.find((p) => p.sample === sampleId) ?? points.at(-1)
  const filters = (
    <div className="measureHead">
      <div>
        <div className="kicker">
          <RiWaterFlashFill /> Agua superficial
        </div>
        <h1>Mediciones por estación</h1>
        <p>
          Consulta los metales del Mapocho y sus afluentes. Elige un parámetro
          en la tabla para ver su evolución.
        </p>
      </div>
      <div className="measureFilters">
        <StationSelect
          station={station}
          onChange={(next) => {
            choose('')
            move(1)
            setDetail(null)
            visit(riverPath(next, metal, 'mediciones'))
          }}
        />
        {latest && (
          <SamplePicker
            points={points}
            latest={latest}
            change={(id) => {
              choose(id)
              move(1)
            }}
          />
        )}
      </div>
      {latest && (
        <div className="sampleSummary">
          <span>
            {points.length}{' '}
            {points.length === 1
              ? 'muestra disponible'
              : 'muestras disponibles'}
          </span>
          {latest === points.at(-1) ? (
            <span>Última muestra</span>
          ) : (
            <button
              className="link"
              onClick={() => {
                choose('')
                move(1)
              }}
            >
              Ir a la última
            </button>
          )}
        </div>
      )}
    </div>
  )
  if (!latest)
    return (
      <section className="measures">
        {filters}
        <div className="notice">
          Sin mediciones disponibles.{' '}
          <a className="link" href={ficha}>
            Consultar SNIFA
          </a>
        </div>
      </section>
    )
  const start = startDay(latest.day, range)
  const through = points.slice(0, points.indexOf(latest) + 1)
  const shown = through.filter((p) => p.day >= start)
  const r = latest.results[metal],
    last = through.at(-2)?.results[metal],
    diff =
      last?.op === '=' && last.value > 0 && r.op === '='
        ? (r.value / last.value - 1) * 100
        : null
  return (
    <>
      <section className="measures" id="mediciones" tabIndex={-1}>
        {filters}
        <Accordion
          ref={panels}
          className="measureData"
          type="single"
          collapsible
          value={fold}
          onValueChange={show}
        >
          <AccordionItem value="results">
            <AccordionTrigger>
              <FlaskConical />
              Resultados de la muestra
              <small>{Object.keys(latest.results).length} parámetros</small>
            </AccordionTrigger>
            <AccordionContent>
              <Table aria-label="Resultados de la muestra">
                <TableHeader>
                  <TableRow>
                    <TableHead>Parámetro</TableHead>
                    <TableHead>mg/L</TableHead>
                    <TableHead>Referencia de riego</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody key={station + latest.sample + metal + range + page}>
                  {(Object.keys(metals) as Metal[]).map((k) => {
                    const reading = latest.results[k]
                    const comp = compare(k, reading)
                    return (
                      <TableRow key={k} data-selected={metal === k}>
                        <TableCell>
                          <button
                            className="parameter"
                            onClick={() => {
                              setMetal(k)
                              show('evolution')
                              evolution.current?.focus({ preventScroll: true })
                              panels.current?.scrollIntoView({
                                block: 'nearest',
                                behavior: matchMedia(
                                  '(prefers-reduced-motion: reduce)',
                                ).matches
                                  ? 'instant'
                                  : 'smooth',
                              })
                            }}
                            title="Ver evolución"
                          >
                            {metals[k][1]} <ChevronRight size={16} />
                          </button>
                        </TableCell>
                        <TableCell>{value(reading)}</TableCell>
                        <TableCell data-level={comp.state}>
                          {comp.factor ? (
                            <>
                              <span className="sr-only">{comp.text}</span>
                              <span aria-hidden="true">
                                Sobre · {comp.factor}×
                              </span>
                            </>
                          ) : comp.state === 'within' ? (
                            'Dentro del límite'
                          ) : reading.op === '<' ? (
                            'Sin cuantificar'
                          ) : (
                            'Sin referencia'
                          )}
                          {limits[k] !== undefined && (
                            <small className="measureLimit">
                              Máx. {limitLabel(limits[k]!)}
                            </small>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <div className="measureLinks">
                <a
                  className="link"
                  href={standard}
                  target="_blank"
                  rel="noreferrer"
                >
                  NCh 1333 · Riego <ExternalLink />
                </a>
                <Button variant="ghost" onClick={() => setDetail(latest)}>
                  Ver ficha de la muestra <ChevronRight />
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="evolution">
            <AccordionTrigger ref={evolution}>
              <ChartNoAxesCombined />
              Evolución por parámetro
              <small>
                {fold === 'evolution' ? date(latest.day) : metals[metal][1]}
              </small>
            </AccordionTrigger>
            <AccordionContent>
              <Card
                className="panel evolution"
                data-level={compare(metal, r).state}
              >
                <div className="chartTools">
                  <MetalSelect metal={metal} onChange={setMetal} />
                  <Button
                    variant="outline"
                    className="view"
                    onClick={() => setTable(!table)}
                  >
                    {table ? <ChartNoAxesCombined /> : <Table2 />}
                    {table ? 'Gráfico' : 'Tabla'}
                  </Button>
                </div>
                <div
                  className="reading"
                  key={station + metal + latest.sample}
                  aria-live="polite"
                >
                  <strong data-level={compare(metal, r).state}>
                    {value(r)}
                  </strong>
                  <span>mg/L</span>
                  {diff !== null && (
                    <div className="diff">
                      <b>
                        {diff > 0 ? (
                          <ArrowUpRight />
                        ) : diff < 0 ? (
                          <ArrowDownRight />
                        ) : null}
                        {num(+Math.abs(diff).toFixed(2))} %
                      </b>{' '}
                      vs. {date(through.at(-2)!.day, false)}
                    </div>
                  )}
                </div>
                <Badge
                  variant="secondary"
                  data-level={compare(metal, r).state}
                  className="statusTag"
                >
                  {compare(metal, r).text}
                </Badge>
                <Button
                  variant="ghost"
                  className="small-link"
                  onClick={() => setDetail(latest)}
                >
                  Muestra del {date(latest.day)} · {hour(latest.sampledAt)} h{' '}
                  <ChevronRight />
                </Button>
                <div className="range">
                  <ToggleGroup
                    type="single"
                    value={range}
                    onValueChange={(v) => {
                      if (v) {
                        period(v)
                        move(1)
                      }
                    }}
                    aria-label="Período de mediciones"
                  >
                    {Object.entries({
                      '7': '7 días',
                      mes: '1 mes',
                      anual: '1 año',
                    }).map(([v, t]) => (
                      <ToggleGroupItem key={v} value={v}>
                        {t}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <span>
                    {shown.length} {shown.length === 1 ? 'muestra' : 'muestras'}{' '}
                    con certificado
                  </span>
                </div>
                {range !== '7' && (
                  <p className="note mb-2">
                    Curva del {date(shown[0].day, false)} al {date(latest.day)}.{' '}
                    {start < '2026-12-09' && (
                      <a href="#historial" className="link">
                        Ver registros anteriores
                      </a>
                    )}
                  </p>
                )}
                {table ? (
                  <div className="tablewrap">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Muestreo</TableHead>
                          <TableHead>mg/L</TableHead>
                          <TableHead>Fuente</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody
                        key={station + latest.sample + metal + range + page}
                      >
                        {shown
                          .toReversed()
                          .slice((page - 1) * 7, page * 7)
                          .map((p) => (
                            <TableRow key={p.sample}>
                              <TableCell>
                                {date(p.day)} · {hour(p.sampledAt)}
                              </TableCell>
                              <TableCell
                                data-level={
                                  compare(metal, p.results[metal]).state
                                }
                              >
                                {value(p.results[metal])}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="link"
                                  className="link"
                                  onClick={() => setDetail(p)}
                                >
                                  Ficha <ChevronRight />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                    <Pages
                      current={page}
                      total={Math.ceil(shown.length / 7)}
                      change={move}
                      label="Muestras certificadas"
                    />
                  </div>
                ) : (
                  <Suspense fallback={<Skeleton className="chart" />}>
                    <Chart
                      key={station + metal + latest.sample + range}
                      points={shown}
                      metal={metal}
                      open={setDetail}
                    />
                  </Suspense>
                )}
                {shown.some((p) => p.results[metal].op === '<') && (
                  <p className="note mb-2">
                    «&lt;» indica un resultado bajo el límite de cuantificación.
                    No se representa como cero.
                  </p>
                )}
                {limits[metal] !== undefined ? (
                  <a
                    href={standard}
                    target="_blank"
                    rel="noreferrer"
                    className="reference"
                  >
                    <i /> Límite para riego · {limitLabel(limits[metal]!)}{' '}
                    <span>NCh 1333</span>
                    <ExternalLink />
                  </a>
                ) : (
                  <p className="reference">
                    <Info /> La referencia de riego del manganeso total no se
                    aplica a esta fracción.
                  </p>
                )}
              </Card>
              {start < '2026-12-09' && (
                <History
                  key={start + metal + station}
                  station={station}
                  metal={metal}
                  start={start}
                />
              )}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="file">
            <AccordionTrigger>
              <FileText />
              Ficha y descargas<small>Certificado y CSV</small>
            </AccordionTrigger>
            <AccordionContent>
              <p>
                {stations[station]} · {date(latest.day)} ·{' '}
                {hour(latest.sampledAt)} h · {age(latest.sampledAt, clock)}
              </p>
              <div className="measureLinks">
                <Button variant="outline" onClick={() => setDetail(latest)}>
                  Muestra {latest.sample}
                  <ChevronRight />
                </Button>
                <a className="link" href={sma + latest.document}>
                  Anexo de la SMA (ZIP) <ExternalLink />
                </a>
                <a
                  className="link"
                  href="/data/mediciones.csv"
                  download
                  aria-label="Descargar mediciones CSV del río y sus afluentes"
                >
                  <RiDownload2Fill /> Descargar CSV
                </a>
              </div>
              <div className="provenance">
                <Info />
                <p>
                  Laboratorio acreditado ETFA 017-01. Anglo American reportó
                  estos análisis a la SMA. Publicados el{' '}
                  {date(latest.published)}.{' '}
                  <a
                    href={ficha}
                    className="link"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver expediente <ExternalLink />
                  </a>
                  {points.at(-1)?.day === '2026-12-20' &&
                    latest.day === '2026-12-20' && (
                      <span className="mt-2 block">
                        La{' '}
                        <a
                          className="link"
                          href={letter21}
                          target="_blank"
                          rel="noreferrer"
                        >
                          carta del 21 de diciembre
                        </a>{' '}
                        menciona los anexos, pero no incluye cifras.
                      </span>
                    )}
                </p>
              </div>
              <a className="link" href="/fuentes">
                Conoce cómo verificamos las mediciones <ChevronRight />
              </a>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="studies">
            <AccordionTrigger>
              <RiBookOpenFill />
              Otros estudios de la cuenca
              <small>DGA, Gobierno de Santiago y Lo Barnechea</small>
            </AccordionTrigger>
            <AccordionContent>
              <Dga />
              <Regional />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {detail && <SampleDetail p={detail} metal={metal} />}
        </DialogContent>
      </Dialog>
    </>
  )
}
