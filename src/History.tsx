import { useEffect, useState } from 'react'
import { Archive, ExternalLink, FileSpreadsheet } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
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
import { Pages } from './Pages'
import municipal from '../public/data/lo-barnechea.json'
import {
  date,
  num,
  stations,
  metals,
  sma,
  gore,
  regionalPoints,
  type Station,
  type Metal,
} from './data'

type Archived = {
  at: string
  lab: string
  sample: string
  row: number
  op: '=' | '<'
  value: number
}
type File = {
  station: Station
  metal: Metal
  readings: Archived[]
  document: string
  published: string
  workbook: string
}
const print = (r: Archived) => (r.op === '<' ? '< ' : '') + num(r.value)
export function startDay(day: string, range: string) {
  const d = new Date(day + 'T00:00:00Z')
  if (range === '7') d.setUTCDate(d.getUTCDate() - 6)
  else {
    const n = d.getUTCDate()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() - (range === 'mes' ? 1 : 12))
    const end = new Date(d)
    end.setUTCMonth(end.getUTCMonth() + 1, 0)
    d.setUTCDate(Math.min(n, end.getUTCDate()))
  }
  return d.toISOString().slice(0, 10)
}
export function History({
  station,
  metal,
  start,
}: {
  station: Station
  metal: Metal
  start: string
}) {
  const [data, load] = useState<File>()
  const [failed, fail] = useState(false)
  const [lab, pick] = useState('')
  const [page, move] = useState(1)
  const [selected, open] = useState<Archived | null>(null)
  const url = '/data/archivo/' + station + '-' + metal + '.json'
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((r) => r.json())
      .then((f: File) => {
        if (
          f.station !== station ||
          f.metal !== metal ||
          f.document !== '2071200009393' ||
          !Array.isArray(f.readings)
        )
          throw Error()
        load(f)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [url, station, metal])
  if (failed)
    return (
      <p role="alert">
        Archivo no disponible.{' '}
        <a className="link" href={sma + '2071200009393'}>
          Consultar la planilla
        </a>
      </p>
    )
  if (!data) return <Skeleton className="w-full h-44" />
  const records = data.readings.filter((r) => r.at.slice(0, 10) >= start)
  const labs = [...new Set(records.map((r) => r.lab))]
  const active = lab || labs[0]
  const rows = records.filter((r) => r.lab === active)
  const max = Math.max(...rows.map((r) => (r.op === '=' ? r.value : 0)))
  if (!rows.length)
    return (
      <p className="note">
        Sin registros previos en la planilla para este período.
      </p>
    )
  return (
    <section id="historial" className="archive enter">
      <div className="station">
        <div>
          <h3>
            <Archive className="inline size-5" /> Archivo de{' '}
            {metals[metal][1].toLowerCase()}
          </h3>
        </div>
        <Select
          value={active}
          onValueChange={(v) => {
            pick(v)
            move(1)
          }}
        >
          <SelectTrigger aria-label="Laboratorio histórico">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {labs.map((l) => (
              <SelectItem key={l} value={l}>
                ETFA {l} · {records.filter((r) => r.lab === l).length} registros
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="note">
        {stations[station]} · {date(rows.at(-1)!.at.slice(0, 10))} al{' '}
        {date(rows[0].at.slice(0, 10))}. La planilla no indica el método
        analítico. Cada barra representa una muestra independiente, sin cotejo
        con su certificado. Los valores con «&lt;» se muestran sin barra.
      </p>
      <div className="archiveRows" aria-live="polite">
        {rows.slice((page - 1) * 7, page * 7).map((r) => (
          <Button variant="ghost" key={r.row} onClick={() => open(r)}>
            <span>
              {date(r.at.slice(0, 10), false)} · {r.at.slice(11)}
            </span>
            <span className="track">
              {r.op === '=' && (
                <i style={{ width: (100 * r.value) / max + '%' }} />
              )}
            </span>
            <b>{print(r)} mg/L</b>
            <FileSpreadsheet />
          </Button>
        ))}
      </div>
      <Pages
        label="Páginas del archivo"
        current={page}
        total={Math.ceil(rows.length / 7)}
        change={move}
      />
      <div className="flex flex-wrap gap-4">
        <a
          className="link"
          href={sma + data.document}
          target="_blank"
          rel="noreferrer"
        >
          Anexo 2 · SMA · {date(data.published)} <ExternalLink />
        </a>
        <a href={url} className="link">
          Datos del archivo
        </a>
      </div>
      <Dialog open={!!selected} onOpenChange={(v) => !v && open(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogTitle>
                {metals[metal][1]} · {print(selected)} mg/L
              </DialogTitle>
              <DialogDescription>
                {stations[station]} · Agua superficial ·{' '}
                {date(selected.at.slice(0, 10))} a las {selected.at.slice(11)} h
                de Chile
              </DialogDescription>
              <p>
                ETFA {selected.lab} · Muestra {selected.sample}
              </p>
              <p className="break-words">
                {data.workbook} · DatosMonitoreo · fila {selected.row}
              </p>
              <p className="note">
                Método sin especificar.{' '}
                {selected.op === '<'
                  ? 'El valor es una cota superior, no una concentración cuantificada.'
                  : ''}
              </p>
              <a href={sma + data.document} className="link">
                SNIFA · MP-016-2026 · {date(data.published)} <ExternalLink />
              </a>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
export function Regional() {
  return (
    <section className="extra regional">
      <h3>Otras mediciones del Mapocho</h3>
      <p>
        El Gobierno de Santiago publicó una muestra por punto. El informe no
        especifica hora ni fracción del manganeso. La marca indica la referencia
        de riego de 0,2 mg/L que cita el propio informe.
      </p>
      <div className="regionalGrid">
        {regionalPoints.map(({ station, value }) => (
          <figure key={station}>
            <h4>{station}</h4>
            <figcaption>Manganeso · 4 dic 2026</figcaption>
            <strong>{num(value)} mg/L</strong>
            <div
              className="barplot"
              role="img"
              aria-label={
                num(value) +
                ' mg/L, supera la referencia de riego citada por el GORE'
              }
            >
              <i style={{ width: (value / 20) * 100 + '%' }} />
              <span />
            </div>
            <div className="scale">
              <span>0</span>
              <span>10</span>
              <span>20 mg/L</span>
            </div>
            <a className="link" href={gore} target="_blank" rel="noreferrer">
              GORE Santiago · 15 dic 2026 <ExternalLink />
            </a>
          </figure>
        ))}
      </div>
      <div id="lo-barnechea" className="border-t pt-4">
        <h4>Monitoreo de Lo Barnechea · {date(municipal.day)}</h4>
        <p>
          El municipio encargó a {municipal.lab} el análisis de dos muestras del
          río San Francisco y una del Mapocho. El anexo municipal identifica
          cada punto y su informe, pero no indica el método de análisis.
        </p>
        <details className="mb-4 border-b">
          <summary className="cursor-pointer py-3 font-semibold">
            Ver ocho metales y pH en los tres puntos
          </summary>
          <ol className="space-y-2 py-2 text-sm">
            {municipal.points.map((p) => (
              <li key={p.report}>
                <b>
                  P{p.point} · {p.stream}
                </b>{' '}
                · {p.location}
                <br />
                {p.time} h · Informe {p.report}
              </li>
            ))}
          </ol>
          <table className="tabular-nums">
            <caption className="py-2 text-left">
              Metales totales en mg/L y pH sin unidad
            </caption>
            <thead className="bg-muted">
              <tr>
                <th scope="col">Parámetro</th>
                {municipal.points.map((p) => (
                  <th key={p.point} scope="col" className="text-right">
                    P{p.point}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {municipal.results.map(({ parameter, values }) => (
                <tr key={parameter} className="border-b">
                  <th scope="row">{parameter}</th>
                  {values.map((v, index) => (
                    <td className="text-right" key={index}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">«&lt;» significa menor que el límite indicado.</p>
        </details>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a
            className="link"
            href={municipal.source}
            target="_blank"
            rel="noreferrer"
          >
            Anexo municipal · {date(municipal.published)} <ExternalLink />
          </a>
          <a className="link" href="/data/lo-barnechea.json">
            Datos de Lo Barnechea · JSON
          </a>
        </div>
      </div>
    </section>
  )
}
