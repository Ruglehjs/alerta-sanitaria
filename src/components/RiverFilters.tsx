import { RiMapPin2Fill, RiFlaskFill } from '@remixicon/react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { stations, metals, type Station, type Metal } from '@/data'

export function StationSelect({
  station,
  onChange,
  compact,
}: {
  station: Station
  onChange: (station: Station) => void
  compact?: boolean
}) {
  return (
    <Select value={station} onValueChange={(v) => onChange(v as Station)}>
      <SelectTrigger aria-label="Estación de monitoreo" className="choose">
        <RiMapPin2Fill />
        <SelectValue>
          {compact ? stations[station].split(' · ')[1] : stations[station]}
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" collisionPadding={10}>
        {Object.entries(stations).map(([k, v]) => (
          <SelectItem value={k} key={k} className="min-h-11">
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function MetalSelect({
  metal,
  onChange,
}: {
  metal: Metal
  onChange: (metal: Metal) => void
}) {
  return (
    <Select value={metal} onValueChange={(v) => onChange(v as Metal)}>
      <SelectTrigger aria-label="Parámetro del río">
        <RiFlaskFill />
        <SelectValue>{metals[metal][1]}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper">
        {Object.entries(metals).map(([k, [, name]]) => (
          <SelectItem key={k} value={k} className="min-h-11">
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
