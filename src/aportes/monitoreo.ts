import { chartPath } from './informe'
import { irrigationMaxima, limitLabel, num } from '../data'
import type { Display, Reading } from '../explorer/types'

// El archivo describe dónde y con qué frecuencia observar. Las cifras se
// resuelven sobre la serie SMA ya publicada, con sus registros originales.
export const monitoringSites = ['RM-LA', 'SF-PMS', 'SF-AYL']
export const monitoringTitle = 'Plan de monitoreo · Tres puntos'
export const archiveLabel = 'Archivos filtrados de Anglo American'
export const monitoringLabel = 'Plan filtrado de Anglo American'
export const monitoringNote =
  'Planilla interna 544889, Hoja1, fila 70. Mediciones del CEA publicadas en los anexos de Anglo en la SMA.'
export const agencyNote =
  'La planilla filtrada 544889 identifica Los Almendros. Las mediciones son de dos tomas independientes del CEA y la DGA.'
export const earlierDay = '2026-12-10'
export const agencyDay = '2026-12-17'
// Cada fecha conserva la campaña y el informe que le corresponden.
export const agencyDates = [
  { day: earlierDay, peer: 'dga' },
  { day: agencyDay, peer: 'nsca' },
]
export const agencyPath = (metal = 'mnd', day = agencyDay) => {
  const earlier = day === earlierDay && metal === 'mnd'
  return (
    chartPath +
    '?estudio=monitoreo&punto=RM-LA&parametro=' +
    encodeURIComponent(metal) +
    '&vista=comparar&con=' +
    (earlier ? 'dga' : 'nsca') +
    '&otro=RM-LA&fecha=' +
    (earlier ? earlierDay : agencyDay)
  )
}
export function agencyPair({
  primary,
  secondary,
  selected,
  monitoring,
}: Display) {
  if (primary.site !== 'RM-LA' || secondary?.site !== 'RM-LA') return false
  if (selected.day === earlierDay)
    return (
      !!monitoring &&
      selected.parameter === 'mnd' &&
      primary.study.id === 'sma' &&
      secondary.study.id === 'dga'
    )
  return (
    selected.day === agencyDay &&
    ((primary.study.id === 'sma' && secondary.study.id === 'nsca') ||
      (primary.study.id === 'nsca' && secondary.study.id === 'sma'))
  )
}
export const agencySource = (display: Display) =>
  agencyPair(display) ? agencyNote : monitoringNote
// El informe 423 separa las columnas disueltas. En las demás conserva el
// símbolo químico, sin escribir “total” como lo hace la planilla del CEA.
export const agencyColumn = (key: string) =>
  (
    ({
      as: 'As',
      cd: 'Cd',
      cu: 'Cu',
      fe: 'Fe',
      mn: 'Mn',
      mo: 'Mo',
      mnd: 'Mn disuelto',
    }) as Record<string, string>
  )[key]
export const unconfirmedFraction = (p: Reading) =>
  p.source === 'Informe DGA 423/26' &&
  p.study === 'nsca' &&
  ['as', 'cd', 'cu', 'fe', 'mn', 'mo'].includes(p.parameter)

export const agencyLabel = (display: Display) =>
  agencyPair(display)
    ? display.parameter.replace(/ total$/, '')
    : display.parameter
export function measurementDifference(display: Display) {
  if (!agencyPair(display)) return
  const a = display.selected
  const b = display.secondary?.points.find((p) => p.day === a.day)
  if (!b || a.value === null || b.value === null || a.parameter !== 'mnd')
    return
  return num(Math.abs(a.value - b.value)) + ' ' + display.unit
}
export const monitoringDates = (day: string) =>
  day >= '2026-12-09' && day <= '2026-12-23'
export const copperDay = '2026-12-19'
export const lastPlanDay = '2026-12-23'
export const monitoringPlaces: Record<string, string> = {
  'SF-PMS': 'Paso Marchant',
  'SF-AYL': 'Antes de Yerba Loca',
  'RM-LA': 'Los Almendros',
}
export const copperTitle =
  'Del 19 al 23 de diciembre, el cobre bajó más del 98 % en los tres puntos'
export const copperReference =
  'Las 45 tomas del 9 al 23 superaron el límite de riego de ' +
  limitLabel(irrigationMaxima.cu) +
  '.'
export const copperDecrease = (peak: number, last: number) =>
  'Bajó ' + num(Math.round(1000 * (1 - last / peak)) / 10, 1) + ' %'

export function monitoringPath(
  site = 'RM-LA',
  metal = 'cu',
  day?: string,
  peer?: string,
) {
  const params = new URLSearchParams({
    estudio: 'monitoreo',
    punto: site,
    parametro: metal,
  })
  if (peer) {
    params.set('vista', 'comparar')
    params.set('con', 'sma')
    params.set('otro', peer)
  }
  if (day && monitoringDates(day)) params.set('fecha', day)
  return chartPath + '?' + params
}
