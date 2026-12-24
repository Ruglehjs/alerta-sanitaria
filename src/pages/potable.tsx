import { useState } from 'react'
import {
  RiDownload2Fill,
  RiArrowRightUpLine as ArrowUpRight,
  RiCalendarScheduleFill as CalendarClock,
  RiMapPin2Fill as MapPin,
} from '@remixicon/react'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  TableCaption,
} from '@/components/ui/table'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Pages } from '@/Pages'
import { waterReport, waterSheet, waterCharts, siss } from '@/sources'
import { date, num } from '@/data'
import report from '../../public/data/resumen-potable.json'

import {
  usePotableRows,
  type Row,
  type Metal,
  keys,
  total,
} from '@/usePotableRows'

const allTowns = 'Las tres comunas'

// El resumen revisado está en el HTML inicial. Solo el filtro por comuna
// necesita recalcular máximos a partir del detalle sin domicilios.
function forTown(rows: Row[], metal: Metal) {
  const entries = rows.filter((r) => r.metal === metal)
  const values = entries.filter((r) => r.op === '=').map((r) => r.value)
  return {
    resultados: entries.length,
    conSignoMenor: entries.length - values.length,
    maximoCuantificado: values.length ? Math.max(...values) : null,
  }
}

export default function Potable() {
  const rows = usePotableRows()
  const [town, change] = useState(allTowns)
  const [metal, select] = useState<Metal>('mn')
  const [page, move] = useState(1)
  const filtered =
    town === allTowns ? rows : rows?.filter((r) => r.town === town)
  const entries = filtered?.filter((r) => r.metal === metal)
  return (
    <section className="drinking">
      <div className="sectionIntro potableIntro">
        <div>
          <h2>Agua potable</h2>
          <a
            className="link py-2"
            href={
              '/mediciones?estudio=red&parametro=' +
              metal +
              (town === allTowns ? '' : '&punto=' + encodeURIComponent(town))
            }
          >
            Ver gráfico por comuna y fecha <ArrowUpRight />
          </a>
          {' · '}
          <a
            className="link py-2"
            href="/data/resumen-potable.json"
            aria-label="Descargar resumen de agua potable de las tres comunas (JSON)"
            download
          >
            Descargar resumen (JSON) <RiDownload2Fill />
          </a>
          <p>
            La SISS revisó los controles que laboratorios acreditados realizaron
            para la sanitaria en Las Condes, Lo Barnechea y Vitacura. Informó
            que los resultados disponibles cumplían la norma de agua potable.
          </p>
          <a
            className="link"
            href={waterReport}
            target="_blank"
            rel="noreferrer"
          >
            Comunicado de la SISS · {date(report.publicacion)} <ArrowUpRight />
          </a>
        </div>
        <Alert role="note" className="waterCutoff">
          <CalendarClock />
          <AlertTitle className="line-clamp-none">
            Metales hasta el 21 de diciembre
          </AlertTitle>
          <AlertDescription>
            El 21 de diciembre, los siete resultados de manganeso total en la
            red de las tres comunas fueron inferiores a 0,016 mg/L.
          </AlertDescription>
        </Alert>
      </div>
      <div className="station">
        <h3>Metales en el agua de la red</h3>
        <Select
          value={town}
          disabled={!rows?.length}
          onValueChange={(v) => {
            change(v)
            move(1)
          }}
        >
          <SelectTrigger className="choose" aria-label="Comuna de la red">
            <SelectValue>{town}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[allTowns, ...report.comunas].map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="note waterScope">
        Del 1 de noviembre al 21 de diciembre de 2026, la planilla de las tres
        comunas reúne <strong>{num(report.resultados)} resultados</strong> de{' '}
        <strong>{num(report.muestras)} muestras</strong>. De ellos, {total}{' '}
        corresponden a estos tres metales.
      </p>
      <div className="tapMetals" key={town}>
        {keys.map((k) => {
          const item = report.metales[k]
          const stats =
            town === allTowns || !filtered ? item : forTown(filtered, k)
          const max = stats.maximoCuantificado
          return (
            <Button
              key={k}
              variant="ghost"
              aria-pressed={metal === k}
              onClick={() => {
                select(k)
                move(1)
              }}
            >
              <b>{item.nombre}</b>
              <span className="tapMeta">
                {stats.resultados} resultados ·{' '}
                <span className="whitespace-nowrap">
                  {stats.conSignoMenor} con «&lt;»
                </span>
              </span>
              {max === null ? (
                <strong className="noMax">Sin máximo cuantificado</strong>
              ) : (
                <>
                  <strong>{num(max)} mg/L</strong>
                  <span className="tapMeta">Máximo cuantificado</span>
                  <span className="track" aria-hidden="true">
                    <i
                      style={{
                        width:
                          Math.min(100, (max / item.referencia) * 100) + '%',
                      }}
                    />
                  </span>
                </>
              )}
              <span className="col-span-full">
                Referencia SISS ·{' '}
                <span className="whitespace-nowrap">
                  {num(item.referencia, k === 'mn' ? 2 : 0)} mg/L
                </span>
              </span>
            </Button>
          )
        })}
      </div>
      <p className="note">
        Elige un metal para ver el detalle. Cada barra compara su máximo con la
        referencia de agua potable. «&lt;» significa «menor que». Esos
        resultados se conservan y se excluyen del cálculo del máximo.
      </p>
      <div className="citations">
        <a className="link" href={waterSheet}>
          SISS · Planilla XLSX <ArrowUpRight />
        </a>
        <a className="link" href={waterCharts} target="_blank" rel="noreferrer">
          Gráficos de la SISS · PDF <ArrowUpRight />
        </a>
      </div>
      {!entries ? (
        <Skeleton className="my-5 h-60" />
      ) : !entries.length ? (
        <p role="alert" className="my-5">
          No se pudo cargar el detalle. Consulta la planilla de la SISS.
        </p>
      ) : (
        <>
          <h3 className="mt-6" aria-live="polite">
            {report.metales[metal].nombre} · {town}
          </h3>
          <p className="note mt-2">
            Las filas corresponden a {report.hoja} de la planilla publicada el{' '}
            {date(report.publicacion)}. Estas muestras no permiten determinar la
            calidad del agua de una vivienda en particular.
          </p>
          <Table className="tapTable">
            <TableCaption className="sr-only">
              {report.metales[metal].nombre} en la red de agua potable · {town}
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Comuna</TableHead>
                <TableHead>Muestreo</TableHead>
                <TableHead>mg/L</TableHead>
                <TableHead>Fila</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody key={town + metal + page}>
              {entries.slice((page - 1) * 8, page * 8).map((r) => (
                <TableRow key={r.row}>
                  <TableCell>{r.town}</TableCell>
                  <TableCell>
                    {date(r.date.slice(0, 10), false)} · {r.date.slice(11)}
                  </TableCell>
                  <TableCell>
                    {r.op === '<' ? '< ' : ''}
                    {num(r.value)}
                  </TableCell>
                  <TableCell>
                    <a
                      className="link"
                      aria-label={report.hoja + ', fila ' + r.row}
                      href={waterSheet}
                    >
                      {r.row}
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pages
            label="Resultados de la red"
            current={page}
            total={Math.ceil(entries.length / 8)}
            change={move}
          />
        </>
      )}
      <div className="citations">
        <a className="link" href="/data/resumen-potable.json">
          Resumen de las tres comunas · JSON
        </a>
        <a className="link" href="/data/potable.json">
          Detalle sin domicilios · JSON
        </a>
      </div>
      <div className="sectionIntro">
        <h3>¿De dónde viene el agua de mi casa?</h3>
        <p>
          El 22 de diciembre la SISS informó que las plantas que tratan agua del
          Mapocho seguían cerradas. El 14 de diciembre había indicado que Aguas
          Andinas usaba alternativas como el Maipo, aguas subterráneas y el
          estero Arrayán. Las captaciones pueden cambiar. Verifica la sanitaria
          en tu boleta y consulta con ella cuáles están en uso.
        </p>
        <div className="citations">
          <a
            className="link"
            href={waterReport}
            target="_blank"
            rel="noreferrer"
          >
            SISS · {date(report.publicacion)} <ArrowUpRight />
          </a>
          <a className="link" href={siss} target="_blank" rel="noreferrer">
            SISS · 14 dic 2026 <ArrowUpRight />
          </a>
          <a href="/zona" className="link">
            <MapPin /> Buscar mi sanitaria
          </a>
        </div>
      </div>
    </section>
  )
}
