import { Badge } from '@/components/ui/badge'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { RiArrowRightUpLine as ExternalLink } from '@remixicon/react'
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

export function SampleDetail({ p, metal }: { p: Point; metal: Metal }) {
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
          NCh 1333 · Riego · {limitLabel(limits[metal]!)} <ExternalLink />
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
