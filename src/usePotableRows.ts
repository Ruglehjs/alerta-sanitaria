import { useEffect, useState } from 'react'
import { waterSheet } from './sources'
import report from '../public/data/resumen-potable.json'

export type Metal = keyof typeof report.metales
export type Row = {
  town: string
  date: string
  metal: Metal
  op: '<' | '='
  value: number
  row: number
}
export const keys = Object.keys(report.metales) as Metal[]
export const total = keys.reduce((n, k) => n + report.metales[k].resultados, 0)

export function usePotableRows() {
  const [rows, setRows] = useState<Row[]>()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/data/potable.json', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((d) => {
        if (
          d.source !== waterSheet ||
          d.published !== report.publicacion ||
          d.unit !== report.unidad ||
          d.sheet !== report.hoja ||
          !Array.isArray(d.readings) ||
          d.readings.length !== total ||
          d.readings.some((r: Row) => {
            const day = r.date.slice(0, 10)
            return day < report.inicio || day > report.ultimoMuestreoMetales
          })
        )
          throw Error()
        setRows(d.readings)
      })
      .catch(() => {
        if (!controller.signal.aborted) setRows([])
      })
    return () => controller.abort()
  }, [])
  return rows
}
