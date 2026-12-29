import { RiArrowRightLine } from '@remixicon/react'
import { riverPath } from '@/navigation'
import { Badge } from '@/components/ui/badge'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  stations,
  metals,
  date,
  hour,
  num,
  limitLabel,
  value,
  sma,
  ficha,
  limits,
  standard,
  compare,
  type Point,
  type Metal,
} from '@/data'

type Sample = { p: Point; metal: Metal }

export function SampleDetail({ p, metal, preview = false }: Sample & { preview?: boolean }) {
  const r = p.results[metal]
  const status = compare(metal, r)
  const limit = limits[metal]
  const path = riverPath(p.station, metal, 'mediciones')
  return (
    <>
      <DialogTitle>
        {metals[metal][1]} · <span className="sampleValue whitespace-nowrap" data-level={status.state}>{value(r)} mg/L</span>
      </DialogTitle>
      <DialogDescription>
        {stations[p.station]} ({p.station}) · Agua superficial cruda
      </DialogDescription>
      <Badge
        variant="secondary"
        data-level={status.state}
        className="statusTag"
      >
        {status.text}
      </Badge>
      {preview ? (
        <>
          <p className="sampleWhen">
            <time dateTime={p.sampledAt}>{date(p.day)} · {hour(p.sampledAt)} h</time> en Chile
          </p>
          {limit !== undefined && <p>Límite de riego · <b>{limitLabel(limit)}</b></p>}
          <p className="sampleExplanation">Esta muestra es del cauce. No indica la calidad del agua de la llave.</p>
          <a className="openReading" href={path + (path.includes('?') ? '&' : '?') + 'fecha=' + p.day}>
            Ver y compartir esta toma <RiArrowRightLine aria-hidden />
          </a>
          <details className="sampleMethods">
            <summary>Método, certificado y fuentes</summary>
            <div><Certificate p={p} metal={metal} /></div>
          </details>
        </>
      ) : <Certificate p={p} metal={metal} />}
    </>
  )
}

function Certificate({ p, metal }: Sample) {
  const r = p.results[metal]
  return (
    <>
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
          NCh 1333 · Riego · {limitLabel(limits[metal]!)}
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
        Abrir anexo de la SMA (ZIP)
      </a>
      <a className="link" href={ficha} target="_blank" rel="noreferrer">
        Expediente MP-016-2026
      </a>
    </>
  )
}
