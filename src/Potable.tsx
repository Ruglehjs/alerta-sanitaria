import { useState, useEffect } from 'react'
import { ArrowUpRight, MapPin } from 'lucide-react'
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
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Pages } from './Pages'
import { waterReport, waterSheet, siss } from './sources'
import { date, num, metals } from './data'
const keys = ['mn', 'as', 'cu'] as const
const refs = { mn: 0.1, as: 0.01, cu: 2 }
type Row = {
  town: string
  date: string
  metal: (typeof keys)[number]
  op: string
  value: number
  row: number
}
export function Potable() {
  const [rows, setRows] = useState<Row[]>()
  const [town, change] = useState('Las tres comunas')
  const [metal, select] = useState<(typeof keys)[number]>('mn')
  const [page, move] = useState(1)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/data/potable.json', { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.source !== waterSheet || d.readings?.length !== 622) throw Error()
        setRows(d.readings)
      })
      .catch(() => {
        if (!controller.signal.aborted) setRows([])
      })
    return () => controller.abort()
  }, [])
  const filtered = rows?.filter(
    (r) => town === 'Las tres comunas' || r.town === town,
  )
  const entries = filtered?.filter((r) => r.metal === metal)
  return (
    <section className="drinking">
      <div className="sectionIntro">
        <h2>Agua potable</h2>
        <p>
          El 21 de diciembre, la SISS informó que el agua distribuida en
          Santiago cumplía los estándares y que seguían cerradas las plantas que
          captan agua del Mapocho. La planilla publicada cubre Las Condes, Lo
          Barnechea y Vitacura.
        </p>
        <a className="link" href={waterReport} target="_blank" rel="noreferrer">
          Comunicado de la SISS · 21 dic 2026 <ArrowUpRight />
        </a>
      </div>
      <div className="station">
        <h3>Metales en el agua de la red</h3>
        <Select
          value={town}
          onValueChange={(v) => {
            change(v)
            move(1)
          }}
        >
          <SelectTrigger className="choose" aria-label="Comuna de la red">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {['Las tres comunas', 'Las Condes', 'Lo Barnechea', 'Vitacura'].map(
              (t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </div>
      <p className="note">
        La sanitaria encargó los controles a laboratorios acreditados y la SISS
        revisó los resultados. De 2.063 resultados en 541 muestras, aquí se
        muestran los 622 de estos tres metales. Se midieron entre noviembre y el
        19 de diciembre. El día 20 aún faltaban resultados de laboratorio.
      </p>
      {!rows ? (
        <Skeleton className="my-5 h-60" />
      ) : !rows.length ? (
        <p role="alert">
          No se pudo cargar la tabla. Consulta la fuente de la SISS.
        </p>
      ) : (
        <>
          <div className="tapMetals">
            {keys.map((k) => {
              const all = filtered!.filter((r) => r.metal === k)
              const values = all.filter((r) => r.op === '=').map((r) => r.value)
              const max = values.length ? Math.max(...values) : null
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
                  <b>{metals[k][1]}</b>
                  <span>
                    {all.length} resultados · {all.length - values.length} con
                    «&lt;»
                  </span>
                  <strong>
                    {max === null
                      ? 'Sin valor cuantificado'
                      : num(max) + ' mg/L'}
                  </strong>
                  <span>Máximo cuantificado</span>
                  <span className="track">
                    {max !== null && (
                      <i
                        style={{
                          width: Math.min(100, (max / refs[k]) * 100) + '%',
                        }}
                      />
                    )}
                  </span>
                  <span>Referencia SISS · {num(refs[k])} mg/L</span>
                </Button>
              )
            })}
          </div>
          <p className="note">
            Elige un metal para ver cada resultado. «&lt;» indica una cota
            superior. Los máximos solo consideran valores cuantificados. Cada
            barra tiene su propia referencia de agua potable. Estas muestras no
            identifican la calidad de una vivienda.
          </p>
          <Table className="tapTable">
            <TableHeader>
              <TableRow>
                <TableHead>Comuna</TableHead>
                <TableHead>Muestreo</TableHead>
                <TableHead>mg/L</TableHead>
                <TableHead>Fila</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries!.slice((page - 1) * 8, page * 8).map((r) => (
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
                      aria-label={'Detalle, fila ' + r.row}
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
            total={Math.ceil(entries!.length / 8)}
            change={move}
          />
        </>
      )}
      <div className="citations">
        <a className="link" href={waterSheet}>
          SISS · Planilla, hoja Detalle <ArrowUpRight />
        </a>
        <a className="link" href="/data/potable.json">
          Datos sin domicilios
        </a>
      </div>
      <div className="sectionIntro">
        <h3>¿De dónde viene el agua de mi casa?</h3>
        <p>
          La SISS informó el 14 de diciembre que Aguas Andinas usaba
          alternativas como el Maipo, aguas subterráneas y el estero Arrayán.
          Las fuentes pueden cambiar. Verifica la sanitaria en tu boleta y
          consulta con ella las captaciones en uso.
        </p>
        <div className="citations">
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
