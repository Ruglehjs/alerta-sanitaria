import { useState } from 'react'
import {
  RiTriangleFill as Triangle,
  RiWaterFlashFill as Waves,
  RiArrowRightSLine as ChevronRight,
  RiArrowRightUpLine as ExternalLink,
} from '@remixicon/react'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'
import { ZoneMap } from '@/ZoneMap'
import { stationPath } from '@/navigation'
import { catastro } from '@/sources'
import {
  series,
  compare,
  sma,
  num,
  date,
  stations,
  value,
  type Snapshot,
  type Station,
} from '@/data'
import { distance, gauges, type Marker, type Place } from '@/geo'

const km = (n: number) => num(+n.toFixed(1)) + ' km'

export function Surroundings({
  geo,
  town,
  select,
  found,
  data,
}: Place & { data: Snapshot }) {
  const point = found?.point ?? geo.zones[town].center
  const nearest = geo.dams.reduce((best, d) =>
    distance(point, d.point) < distance(point, best.point) ? d : best,
  )
  const keys = (Object.keys(gauges) as Station[]).sort(
    (a, b) => distance(point, gauges[a]) - distance(point, gauges[b]),
  )
  const [gauge, pick] = useState(keys[0])
  const last = series(data, gauge).at(-1)
  const markers: Marker[] = [
    { id: 'home', name: found?.label ?? 'Referencia de ' + town, point },
    {
      id: 'dam',
      name: nearest.name + ' · ' + nearest.town,
      point: nearest.point,
    },
    ...keys.map((id) => ({ id, name: stations[id], point: gauges[id] })),
  ]
  return (
    <div className="zoneResults riverResults">
      <div className="answer">
        <p className="zoneScope">
          El análisis del río no describe el agua de la llave. Distancias en
          línea recta desde{' '}
          {found ? 'el punto consultado' : 'un punto de referencia en ' + town}.
        </p>
        <section>
          <h3>
            <Waves /> Estación del río
          </h3>
          <Select value={gauge} onValueChange={(v) => pick(v as Station)}>
            <SelectTrigger aria-label="Estación en mapa">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {keys.map((k) => (
                <SelectItem key={k} value={k}>
                  {stations[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div aria-live="polite">
            <p>
              {km(distance(point, gauges[gauge]))}
              {gauge === keys[0] ? ' · La más cercana de las cinco' : ''}
            </p>
            {last ? (
              <>
                <p>
                  <b>{value(last.results.mn)} mg/L</b> de manganeso total ·{' '}
                  {date(last.day)}
                  <br />
                  {compare('mn', last.results.mn).text}
                </p>
                <div className="zoneLinks">
                  <a
                    className="link"
                    href={sma + last.document}
                    target="_blank"
                    rel="noreferrer"
                  >
                    SMA · Anexo <ExternalLink />
                  </a>
                  <a className="link" href={stationPath(gauge)}>
                    Ver medición <ChevronRight />
                  </a>
                </div>
              </>
            ) : (
              <p>Sin medición disponible.</p>
            )}
          </div>
        </section>
        <section>
          <h3>
            <Triangle /> Tranque de relaves más cercano
          </h3>
          <p>
            <b>
              {nearest.name} · {km(distance(point, nearest.point))}
            </b>
            <br />
            {nearest.town} · {nearest.status}
          </p>
          <p>
            La cercanía no demuestra exposición ni conexión con la red de agua
            potable.
          </p>
          <a className="link" href={catastro} target="_blank" rel="noreferrer">
            Sernageomin · {nearest.id} <ExternalLink />
          </a>
        </section>
      </div>
      <ZoneMap
        geo={geo}
        town={town}
        select={select}
        river={{ markers, gauge, pick }}
      />
    </div>
  )
}
