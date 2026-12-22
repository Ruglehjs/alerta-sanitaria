import { visit, stationPath } from './navigation'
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
import { History, Regional, startDay } from './History'
import { Pages } from './Pages'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useState, useEffect, lazy, Suspense } from 'react'
import {
  MapPin,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Table2,
  ChartNoAxesCombined,
  FlaskConical,
  FileText,
  ExternalLink,
  Info,
  CalendarDays,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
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
} from './data'

const Chart = lazy(() => import('./Chart'))

function Detail({ p, metal }: { p: Point; metal: Metal }) {
  const r = p.results[metal]
  return (
    <>
      <DialogTitle>
        {metals[metal][1]} · {value(r)} mg/L
      </DialogTitle>
      <DialogDescription>
        {stations[p.station]} ({p.station}) · Agua superficial cruda
      </DialogDescription>
      <Badge
        variant="secondary"
        data-level={compare(metal, r).state}
        className="statusTag"
      >
        {compare(metal, r).text}
      </Badge>
      <dl className="rows">
        {[
          ['Muestreo en Chile', date(p.day) + ' · ' + hour(p.sampledAt) + ' h'],
          ['Publicación en SMA', date(p.published)],
          ['Muestra', p.sample],
          ['Método', 'DI-212 v2 · ICP-MS'],
          ['Límite de detección', num(r.ld) + ' mg/L'],
          ['Límite de cuantificación', num(r.lq) + ' mg/L'],
          ['Planilla 3.3 · Anexo 2', 'DatosMonitoreo · fila ' + r.row],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {p.fieldReport && (
        <p className="note">
          La planilla indica {hour(p.sheetAt)} h. El certificado y el informe de
          terreno {p.fieldReport} coinciden en las {hour(p.sampledAt)} h.
        </p>
      )}
      {limits[metal] !== undefined && (
        <a className="link" href={standard} target="_blank" rel="noreferrer">
          NCh 1333 · Riego · {num(limits[metal]!)} mg/L <ExternalLink />
        </a>
      )}
      <p className="text-sm">
        Certificado en el ZIP oficial
        <br />
        <b className="break-words">
          Informe de Análisis - EFTA -{' '}
          {p.sample.replace('/', '-').replace('.', '_')}.pdf
        </b>
      </p>
      <a
        className="link"
        href={sma + p.document}
        target="_blank"
        rel="noreferrer"
      >
        Abrir anexo de la SMA (ZIP) <ExternalLink />
      </a>
      <a className="link" href={ficha} target="_blank" rel="noreferrer">
        Expediente MP-016-2026 <ExternalLink />
      </a>
    </>
  )
}

export function River({
  data,
  clock,
  station,
}: {
  data: Snapshot
  clock: number
  station: Station
}) {
  const [mounted, mount] = useState(false)
  useEffect(() => mount(true), [])
  const [range, period] = useState('7')
  const [page, move] = useState(1)
  const [metal, setMetal] = useState<Metal>('mn')
  const [detail, setDetail] = useState<Point | null>(null)
  const [table, setTable] = useState(false)
  const points = series(data, station),
    latest = points.at(-1)
  if (!latest)
    return (
      <div className="notice">
        Sin mediciones disponibles.{' '}
        <a className="link" href={ficha}>
          Consultar SNIFA
        </a>
      </div>
    )
  const start = startDay(latest.day, range)
  const shown = points.filter((p) => p.day >= start)
  const r = latest.results[metal],
    last = points.at(-2)?.results[metal],
    diff =
      last?.op === '=' && r.op === '=' ? (r.value / last.value - 1) * 100 : null
  return (
    <>
      <section className="station">
        <div>
          <h2>Río y afluentes</h2>
          <p>Agua superficial cruda</p>
        </div>
        <Select
          value={station}
          onValueChange={(v) => {
            visit(stationPath(v))
          }}
        >
          <SelectTrigger aria-label="Estación de monitoreo" className="choose">
            <MapPin className="text-primary size-4.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {Object.entries(stations).map(([k, v]) => (
              <SelectItem value={k} key={k} className="min-h-11">
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>
      <div className="dashboard">
        <Card className="panel evolution" data-level={compare(metal, r).state}>
          <div className="flex justify-between items-center gap-2">
            <h3 className="flex items-center gap-2">
              <span className="legend" data-level={compare(metal, r).state} />
              {metals[metal][1]}
            </h3>
            <Button
              variant="outline"
              className="view"
              onClick={() => setTable(!table)}
            >
              {table ? <ChartNoAxesCombined /> : <Table2 />}
              {table ? 'Gráfico' : 'Tabla'}
            </Button>
          </div>
          <div className="reading" aria-live="polite">
            <strong data-level={compare(metal, r).state}>{value(r)}</strong>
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
                vs. {date(points.at(-2)!.day, false)}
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
            <span>{shown.length} muestras con certificado</span>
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
                <TableBody>
                  {shown
                    .toReversed()
                    .slice((page - 1) * 7, page * 7)
                    .map((p) => (
                      <TableRow key={p.sample}>
                        <TableCell>
                          {date(p.day)} · {hour(p.sampledAt)}
                        </TableCell>
                        <TableCell
                          data-level={compare(metal, p.results[metal]).state}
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
          ) : !mounted ? (
            <Skeleton className="chart" />
          ) : (
            <Suspense fallback={<Skeleton className="chart" />}>
              <Chart
                key={station + metal}
                points={shown}
                metal={metal}
                open={setDetail}
              />
            </Suspense>
          )}
          {shown.some((p) => p.results[metal].op === '<') && (
            <p className="note mb-2">
              «&lt;» indica un resultado bajo el límite de cuantificación. No se
              representa como cero.
            </p>
          )}
          {limits[metal] !== undefined ? (
            <a
              href={standard}
              target="_blank"
              rel="noreferrer"
              className="reference"
            >
              <i /> Límite para riego · {num(limits[metal]!)} mg/L{' '}
              <span>NCh 1333</span>
              <ExternalLink />
            </a>
          ) : (
            <p className="reference">
              <Info />{' '}
              {points.some((p) => p.results[metal].op === '<')
                ? '«<» indica un valor bajo el límite de cuantificación. Se omite de la línea.'
                : 'La referencia de riego del manganeso total no se aplica a esta fracción.'}
            </p>
          )}
        </Card>
        <Card className="panel results">
          <h3>
            <FlaskConical className="size-5 text-primary" /> Última muestra
          </h3>
          <p className="meta">
            <CalendarDays />
            {date(latest.day)} · {hour(latest.sampledAt)} h ·{' '}
            {age(latest.sampledAt, clock)}
          </p>
          <div
            className="list"
            aria-label="Elige un parámetro para ver su evolución"
          >
            {(Object.keys(metals) as Metal[]).map((k) => (
              <Button
                variant="ghost"
                key={k}
                aria-pressed={k === metal}
                onClick={() => setMetal(k)}
              >
                <span>{metals[k][0]}</span>
                {metals[k][1]}
                <b
                  data-level={compare(k, latest.results[k]).state}
                  title={compare(k, latest.results[k]).text}
                >
                  <span className="sr-only">
                    {compare(k, latest.results[k]).text}
                  </span>
                  {value(latest.results[k])} <small>mg/L</small>
                </b>
                <ChevronRight />
              </Button>
            ))}
          </div>
          <Button
            variant="link"
            className="link source"
            onClick={() => setDetail(latest)}
          >
            <FileText /> Ver ficha de la muestra <ChevronRight />
          </Button>
        </Card>
      </div>
      <div className="provenance">
        <Info />
        <p>
          Laboratorio acreditado ETFA 017-01. Anglo American reportó estos
          análisis a la SMA. Publicados el {date(latest.published)}.{' '}
          <a href={ficha} className="link" target="_blank" rel="noreferrer">
            Ver expediente <ExternalLink />
          </a>
        </p>
      </div>
      {start < '2026-12-09' && (
        <History
          key={start + metal + station}
          station={station}
          metal={metal}
          start={start}
        />
      )}
      <Regional />
      <section className="sectionIntro">
        <h2>¿Cuánto manganeso se midió en esta estación?</h2>
        <p>
          El <time dateTime={latest.day}>{date(latest.day)}</time>, la muestra
          de agua superficial de {stations[station]} registró{' '}
          <strong>{value(latest.results.mn)} mg/L de manganeso total</strong>.{' '}
          <a className="link" href={sma + latest.document}>
            Ver anexo de la SMA (ZIP)
          </a>
        </p>
        <p>
          El límite de referencia es para riego. Los análisis de la red de{' '}
          <a className="link" href="/potable">
            agua potable
          </a>{' '}
          y la información sobre{' '}
          <a className="link" href="/alimentos">
            riego y alimentos
          </a>{' '}
          se publican por separado.
        </p>
        <h3 className="mt-5 mb-3">Otras estaciones de la cuenca</h3>
        <ul className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {Object.entries(stations).map(([key, name]) =>
            key === station ? null : (
              <li key={key}>
                <a className="link" href={stationPath(key)}>
                  {name}
                </a>
              </li>
            ),
          )}
        </ul>
      </section>
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {detail && <Detail p={detail} metal={metal} />}
        </DialogContent>
      </Dialog>
    </>
  )
}
