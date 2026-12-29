import { plantUpdate } from '@/search/updates'
import { useEffect, useRef, useState } from 'react'
import {
  RiDownload2Fill,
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
import report from '../../public/data/resumen-potable.json' with { type: 'json' }

import { useNetworkPage } from '@/usePotableRows'
import {
  type Metal,
  allTowns,
  keys,
  pageSize,
  total,
  towns,
} from '@/networkPages'

export function NetworkDetails() {
  const section = useRef<HTMLElement>(null)
  const [active, activate] = useState(false)
  const [town, change] = useState(allTowns)
  const [metal, select] = useState<Metal>('mn')
  const [page, move] = useState(1)
  useEffect(() => {
    const details = section.current?.closest('details')
    if (!details || details.open) {
      activate(true)
      return
    }
    const opened = () => {
      if (details.open) activate(true)
    }
    details.addEventListener('toggle', opened)
    return () => details.removeEventListener('toggle', opened)
  }, [])
  const {
    current,
    stats: summary,
    busy,
    failed,
    retry,
  } = useNetworkPage(active, town, metal, page)
  const pages = Math.ceil((summary?.[metal].resultados ?? 0) / pageSize)
  return (
    <section ref={section} className="drinking" aria-busy={busy}>
      <div className="sectionIntro potableIntro">
        <div>
          <h3>Resumen de las tres comunas</h3>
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
            Comunicado de la SISS · {date(report.publicacion)}
          </a>
        </div>
        <Alert role="note" className="waterCutoff">
          <CalendarClock />
          <AlertTitle className="line-clamp-none">
            Metales hasta el 26 de diciembre
          </AlertTitle>
          <AlertDescription>
            El 26 de diciembre, los siete resultados de manganeso total en la
            red de las tres comunas fueron inferiores a 0,016 mg/L. El límite
            para agua potable es de 0,10 mg/L.
          </AlertDescription>
        </Alert>
      </div>
      <div className="station">
        <h3>Metales en el agua de la red</h3>
        <Select
          value={town}
          disabled={!summary}
          onValueChange={(v) => {
            change(v)
            move(1)
          }}
        >
          <SelectTrigger className="choose" aria-label="Comuna de la red">
            <SelectValue>{town}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {towns.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="note waterScope">
        Del 1 de noviembre al 26 de diciembre de 2026, la planilla de las tres
        comunas reúne <strong>{num(report.resultados)} resultados</strong> de{' '}
        <strong>{num(report.muestras)} muestras</strong>. De ellos, {total}{' '}
        corresponden a estos tres metales. El 27 de diciembre la SISS agregó 21
        resultados del día 26 y cuatro de manganeso de los días 24 y 25. Son
        datos preliminares de la red de agua potable.
      </p>
      <div className="tapMetals" key={town}>
        {keys.map((k) => {
          const item = report.metales[k]
          const stats = summary?.[k] ?? item
          const max = stats.maximoCuantificado
          const high = max !== null && max > item.referencia
          return (
            <Button
              key={k}
              variant="ghost"
              data-level={high ? 'high' : undefined}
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
                  <span className="tapMeta tapMaximum">
                    Máximo cuantificado{high && ' · Sobre el límite'}
                  </span>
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
          SISS · Planilla XLSX
        </a>
        <a className="link" href={waterCharts} target="_blank" rel="noreferrer">
          Gráficos de la SISS · PDF
        </a>
      </div>
      {failed ? (
        <p role="alert" className="my-5">
          No se pudo cargar el detalle. Consulta la planilla de la SISS.{' '}
          <button className="link" onClick={retry}>
            Reintentar
          </button>
        </p>
      ) : !current ? (
        <Skeleton
          className="my-5 h-60"
          role="status"
          aria-label="Cargando resultados de la red"
        />
      ) : !current.rows.length ? (
        <p role="status" className="my-5">
          La planilla no registra este metal en {town}.
        </p>
      ) : (
        <>
          <h3 className="mt-6" aria-live="polite">
            {report.metales[metal].nombre} · {town}
            <span className="sr-only">
              {' '}
              · Página {current.page} de {pages}
            </span>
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
            <TableBody key={town + metal + current.page}>
              {current.rows.map((r) => {
                const high =
                  r.op === '=' && r.value > report.metales[r.metal].referencia
                return (
                  <TableRow key={r.row}>
                    <TableCell>{r.town}</TableCell>
                    <TableCell>
                      {date(r.date.slice(0, 10), false)} · {r.date.slice(11)}
                    </TableCell>
                    <TableCell data-level={high ? 'high' : undefined}>
                      {r.op === '<' ? '< ' : ''}
                      {num(r.value)}
                      {high && <small className="block">Sobre el límite</small>}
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
                )
              })}
            </TableBody>
          </Table>
          <Pages
            label="Resultados de la red"
            current={current.page}
            total={pages}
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
          {plantUpdate} El 14 de diciembre había indicado que Aguas Andinas
          usaba alternativas como el Maipo, aguas subterráneas y el estero
          Arrayán. Las captaciones pueden cambiar. Verifica la sanitaria en tu
          boleta y consulta con ella cuáles están en uso.
        </p>
        <div className="citations">
          <a
            className="link"
            href={waterReport}
            target="_blank"
            rel="noreferrer"
          >
            SISS · {date(report.publicacion)}
          </a>
          <a className="link" href={siss} target="_blank" rel="noreferrer">
            SISS · 14 dic 2026
          </a>
          <a href="/zona" className="link">
            <MapPin /> Buscar mi sanitaria
          </a>
        </div>
      </div>
    </section>
  )
}
