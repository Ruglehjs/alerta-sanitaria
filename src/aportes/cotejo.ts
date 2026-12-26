import { hour, irrigationMaxima, num, type Snapshot } from '../data'
import earlierReports from '../../public/data/dga.json'
import waterReports from '../explorer/data/dga-2026-12-22.json'
import {
  agencyDay,
  earlierDay,
  copperDay,
  lastPlanDay,
  monitoringDates,
  monitoringSites,
} from './monitoreo'

// Validamos el período antes de mostrar la conclusión. Las lecturas se
// consultan en el gráfico del estudio, sin duplicar la serie del río.
export function copperReadings(data: Snapshot) {
  const period = data.batches
    .filter((batch) => monitoringDates(batch.day))
    .sort((a, b) => a.day.localeCompare(b.day))
  if (period.length !== 15 || new Set(period.map((b) => b.day)).size !== 15)
    return
  const rows = []
  for (const site of monitoringSites) {
    const readings: { day: string; value: number; time: string }[] = []
    for (const batch of period) {
      const samples = batch.samples.filter((s) => s.station === site)
      if (samples.length !== 1) return
      const { sampledAt, results } = samples[0]
      if (
        results.cu?.op !== '=' ||
        !Number.isFinite(results.cu.value) ||
        results.cu.value <= irrigationMaxima.cu
      )
        return
      readings.push({
        day: batch.day,
        value: results.cu.value,
        time: hour(sampledAt),
      })
    }
    const peak = readings.find((p) => p.day === copperDay)
    const previous = readings.find((p) => p.day === '2026-12-18')
    const last = readings.at(-1)!
    if (
      !peak ||
      !previous ||
      last.day !== lastPlanDay ||
      readings.some(
        (r, i) =>
          r.value > peak.value ||
          (r.day > copperDay && r.value >= readings[i - 1].value),
      ) ||
      last.value <= previous.value ||
      last.value >= peak.value * 0.02
    )
      return
    rows.push({ site, peak, last })
  }
  return rows.sort((a, b) => b.peak.value - a.peak.value)
}

// Para comparar concentraciones debe coincidir la fracción. Ambos
// documentos identifican expresamente el manganeso disuelto.
function samplePair(data: Snapshot, day: string) {
  const early = day === earlierDay
  const batches = data.batches.filter((b) => b.day === day)
  const rows = batches[0]?.samples.filter((s) => s.station === 'RM-LA') ?? []
  if (batches.length !== 1 || rows.length !== 1) return
  const cea = rows[0]
  const report = (early ? earlierReports.reports : waterReports).find(
    (r) => r.report === (early ? '411-A/26' : '423/26') && r.day === day,
  )
  const dga = report?.samples.find(
    (s) => s.number === 1 && s.station.includes('LOS ALMENDROS'),
  )
  if (
    batches[0].document !== (early ? '2072100009375' : '2071200009393') ||
    cea.sample !== (early ? '69315-1/2026.0' : '71674-1/2026.0') ||
    cea.results.mnd?.op !== '=' ||
    cea.results.mnd.row !== (early ? 70 : 182) ||
    cea.results.mnd.value !== (early ? 3.17 : 2.05) ||
    hour(cea.sampledAt) !== (early ? '10:43' : '10:48') ||
    hour(cea.sheetAt) !== (early ? '10:43' : '10:26') ||
    (!early && !cea.fieldReport) ||
    dga?.time !== (early ? '11:35' : '11:05') ||
    dga.values['Mn-d'] !== (early ? '1,340' : '0,898')
  )
    return
  return {
    cea: num(cea.results.mnd.value),
    time: hour(cea.sampledAt),
    sheetTime: hour(cea.sheetAt),
    dga: dga.values['Mn-d'],
    dgaTime: dga.time,
  }
}
export function compareReports(data: Snapshot) {
  return {
    copper: copperReadings(data),
    comparison: samplePair(data, agencyDay),
    earlier: samplePair(data, earlierDay),
  }
}
export type Comparisons = ReturnType<typeof compareReports>
