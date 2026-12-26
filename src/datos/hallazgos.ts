import type { Snapshot } from '../data'
import type { Result } from '../rios/model'
import type { Insight } from './model'
import { notice, concealment, offline, overflow } from './expedientes'
import { arsenic, copper, labs, molybdenum, pairedMetals } from './mediciones'
import { attribution, cadmium, dissolved, sulfate } from './riego'
import {
  alert,
  meter,
  monitoring,
  monitoringDelay,
  oxygen,
  releases,
  sluices,
} from './regiones'

// Selección editorial. Los casos que exigen una serie completa se retiran
// si una corrección cambia los datos que sustentan la conclusión revisada.
export function buildInsights(
  snapshot: Snapshot | undefined,
  samples: Result[],
): Insight[] {
  return [
    notice,
    concealment,
    dissolved(),
    molybdenum(snapshot),
    offline,
    labs(),
    alert,
    meter,
    copper(snapshot),
    arsenic(samples),
    oxygen,
    overflow,
    sulfate(),
    pairedMetals(snapshot),
    monitoringDelay,
    monitoring,
    releases,
    sluices,
    cadmium(),
    attribution,
  ].filter((item): item is Insight => !!item)
}
