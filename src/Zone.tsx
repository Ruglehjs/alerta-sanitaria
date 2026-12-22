import { memo, useEffect, useRef, useState } from 'react'
import {
  LocateFixed,
  MapPin,
  Search,
  Plus,
  Minus,
  ExternalLink,
  Triangle,
  GlassWater,
  Info,
  ChevronRight,
} from 'lucide-react'
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  series,
  num,
  irrigation,
  date,
  stations,
  value,
  type Snapshot,
  type Station,
} from './data'
import {
  layer,
  distance,
  contains,
  gauges,
  lookup,
  normalize,
  type Geo,
  type Streets,
  type Coord,
  type Area,
  type Dam,
} from './geo'
import './zone.css'

const siss =
  'https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/SISS/MapServer/3'
const catastro = 'https://www.sernageomin.cl/catastro-relaves.html'
const comunas =
  'https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/DPA/MapServer/5'
const osm = 'https://www.openstreetmap.org/copyright'
const sit = 'https://sit.siss.gob.cl'
const labels = [
  'Maipú',
  'Santiago',
  'Las Condes',
  'Puente Alto',
  'Colina',
  'Melipilla',
  'Lampa',
  'La Florida',
  'Lo Barnechea',
  'San Bernardo',
  'Pudahuel',
  'Talagante',
  'Pirque',
  'Peñaflor',
  'Buin',
  'Paine',
  'Tiltil',
  'Curacaví',
]
const km = (n: number) => num(+n.toFixed(1)) + ' km'
type Result = { point: Coord; label: string; providers: string[] }

const MapView = memo(function MapView({
  geo,
  town,
  select,
  point,
  dam,
  data,
}: {
  geo: Geo
  town: string
  select: (v: string) => void
  point: Coord
  dam: Dam
  data: Snapshot
}) {
  const [zoom, setZoom] = useState(1)
  const [gauge, pick] = useState<Station>('RM-LA')
  const div = useRef<HTMLDivElement>(null)
  const [dim, size] = useState([600, 350])
  useEffect(() => {
    const obs = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      size([r.width, r.height])
    })
    obs.observe(div.current!)
    return () => obs.disconnect()
  }, [])
  const [w, h] = dim
  const locations = [dam.point, point, ...Object.values(gauges)]
  const xs = locations.map((p) => p[0]),
    ys = locations.map((p) => p[1])
  const left = Math.min(...xs),
    right = Math.max(...xs),
    bottom = Math.min(...ys),
    top = Math.max(...ys)
  const dx = (right - left) * 0.835,
    dy = top - bottom
  const scale =
    Math.min(w / Math.max(0.4, dx * 1.42), h / Math.max(0.41, dy * 1.46)) * zoom
  const center = zoom > 1.5 ? point : [(left + right) / 2, (top + bottom) / 2]
  function project([lon, lat]: Coord): Coord {
    return [
      w / 2 + (lon - center[0]) * 0.835 * scale,
      h / 2 - (lat - center[1]) * scale,
    ]
  }
  const [x, y] = project(point),
    [tx, ty] = project(dam.point)
  const taken = [
    [x, y + 22],
    [tx, ty - 18],
    ...Object.values(gauges).map(project),
  ]
  const last = series(data, gauge).at(-1)
  function level(station: Station) {
    const mn = series(data, station).at(-1)?.results.mn
    return !mn || mn.op !== '=' ? 'unknown' : mn.value > 0.2 ? 'over' : 'under'
  }
  return (
    <Card className="mapCard">
      <div className="map" ref={div}>
        <svg
          width="100%"
          height="100%"
          role="img"
          aria-label={'Mapa de ' + town + ' y tranques de relaves registrados'}
        >
          {Object.entries(geo.zones).map(([name, z]) => (
            <path
              key={name}
              className={name === town ? 'selected' : ''}
              fillRule="evenodd"
              onClick={() => select(name)}
              d={z.polygons
                .flatMap((poly) =>
                  poly.map(
                    (ring) =>
                      'M' +
                      ring
                        .map((c) =>
                          project(c)
                            .map((n) => n.toFixed(1))
                            .join(','),
                        )
                        .join(' ') +
                      'Z',
                  ),
                )
                .join('')}
            >
              <title>{name}</title>
            </path>
          ))}
          {labels
            .filter((n) => n !== town)
            .map((n) => {
              const [cx, cy] = project(geo.zones[n].center)
              if (
                cx < 35 ||
                cx > w - 35 ||
                cy < 16 ||
                cy > h - 15 ||
                taken.some(
                  ([a, b]) => Math.abs(a - cx) < 96 && Math.abs(b - cy) < 30,
                )
              )
                return null
              taken.push([cx, cy])
              return (
                <text key={n} x={cx} y={cy}>
                  {n}
                </text>
              )
            })}
          {geo.dams.map((d) => {
            const [a, b] = project(d.point)
            return (
              <polygon
                key={d.id}
                points={
                  a +
                  ',' +
                  (b - 6) +
                  ' ' +
                  (a - 6) +
                  ',' +
                  (b + 4) +
                  ' ' +
                  (a + 6) +
                  ',' +
                  (b + 4)
                }
              >
                <title>
                  {d.name} · {d.town}
                </title>
              </polygon>
            )
          })}
          <line
            x1={x}
            y1={y}
            x2={tx}
            y2={ty}
            stroke="#425270"
            strokeDasharray="4 4"
          />
        </svg>
        <span className="myPin" style={{ left: x, top: y }}>
          <MapPin />
          {town}
        </span>
        <span
          className="damPin"
          style={{ left: Math.max(56, Math.min(w - 56, tx)), top: ty }}
        >
          {dam.name.length < 21 ? dam.name : dam.id}
        </span>
        {(Object.keys(gauges) as Station[]).map((k) => {
          const [a, b] = project(gauges[k])
          const offset = k === 'YL-ASF' ? 12 : k === 'SF-AYL' ? -12 : 0
          return a < 0 || a > w || b < 0 || b > h ? null : (
            <Button
              variant="ghost"
              key={k}
              title={stations[k]}
              aria-label={stations[k]}
              aria-pressed={k === gauge}
              className={'gauge ' + level(k)}
              style={{ left: a + offset, top: b }}
              onClick={() => pick(k)}
            >
              <i />
            </Button>
          )
        })}
        <div className="zoom">
          {[1, -1].map((d) => (
            <Button
              variant="ghost"
              key={d}
              aria-label={d > 0 ? 'Acercar' : 'Alejar'}
              disabled={d === 1 ? zoom >= 4 : zoom <= 0.5}
              onClick={() => setZoom(zoom * 2)}
            >
              {d > 0 ? <Plus /> : <Minus />}
            </Button>
          ))}
        </div>
        <div className="attribution">
          <a href={comunas} target="_blank" rel="noreferrer">
            MINVU
          </a>{' '}
          ·{' '}
          <a href={catastro} target="_blank" rel="noreferrer">
            Sernageomin
          </a>
        </div>
      </div>
      <div className="mapInfo">
        <div className="mapKey">
          <span>
            <Triangle /> Tranque
          </span>
          <span className="over">
            <i /> Sobre límite de riego
          </span>
          <span className="under">
            <i /> Dentro del límite
          </span>
        </div>
        {last && (
          <div className="gaugeReading" aria-live="polite">
            <Select value={gauge} onValueChange={(v) => pick(v as Station)}>
              <SelectTrigger aria-label="Estación en mapa">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {Object.entries(stations).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p>
              <b className={level(gauge)}>{value(last.results.mn)} mg/L</b> de
              manganeso total · {date(last.day)}
              <br />
              {level(gauge) === 'over'
                ? 'Sobre el límite para riego'
                : level(gauge) === 'under'
                  ? 'Dentro del límite para riego'
                  : 'Sin clasificación'}
            </p>
            <a
              className="link"
              href={irrigation}
              target="_blank"
              rel="noreferrer"
            >
              Referencia de riego · 0,2 mg/L <ExternalLink />
            </a>
            <a className="link" href={'/rio/' + gauge}>
              Ver medición y fuente <ChevronRight />
            </a>
          </div>
        )}
      </div>
    </Card>
  )
})

function SearchZone({ geo, data }: { geo: Geo; data: Snapshot }) {
  const [town, setTown] = useState('Santiago')
  const [query, type] = useState('')
  const [found, setFound] = useState<Result>()
  const [streets, setStreets] = useState<Streets>()
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const seq = useRef(0)
  const zone = geo.zones[town]
  function select(name: string) {
    ++seq.current
    setTown(name)
    setStreets(undefined)
    type('')
    setFound(undefined)
    say('')
    wait(false)
  }
  useEffect(() => {
    if (!zone.indexed) return
    let active = true
    layer<Streets>('streets/' + zone.code)
      .then((v) => {
        if (active) setStreets(v)
      })
      .catch(() => {
        if (active)
          say(
            'No se cargó el índice de calles. Usa tu ubicación o vuelve a intentar.',
          )
      })
    return () => {
      active = false
    }
  }, [zone])
  async function resolve(device: boolean) {
    const id = ++seq.current
    wait(true)
    say('')
    setFound(undefined)
    try {
      let point: Coord | undefined, label: string
      if (device) {
        const position = await new Promise<GeolocationPosition>((ok, fail) =>
          navigator.geolocation.getCurrentPosition(ok, fail, {
            timeout: 10000,
            maximumAge: 60000,
          }),
        )
        point = [position.coords.longitude, position.coords.latitude]
        label =
          'Ubicación aproximada · ±' +
          Math.ceil(position.coords.accuracy) +
          ' m'
      } else {
        point = lookup(
          query,
          streets ?? (await layer<Streets>('streets/' + zone.code)),
        )
        label = query.trim()
      }
      if (seq.current !== id) return
      if (!point) {
        say(
          'No hay una coincidencia única para esa calle y número. Prueba otra dirección o usa tu ubicación.',
        )
        return
      }
      const location = Object.keys(geo.zones).find((k) =>
        contains(point!, geo.zones[k].polygons),
      )
      if (!location) {
        say('El punto está fuera de la cobertura de la Región Metropolitana.')
        return
      }
      const areas = await layer<Record<string, Area>>('water')
      if (seq.current !== id) return
      if (device && location !== town) {
        setTown(location)
        setStreets(undefined)
      }
      if (device) type('')
      const providers = Object.keys(areas).filter((k) =>
        contains(point!, areas[k]),
      )
      setFound({ point, label, providers })
    } catch (e) {
      if (seq.current === id)
        say(
          device && !(e instanceof Error)
            ? 'No se obtuvo tu ubicación. Puedes buscar por comuna o dirección.'
            : 'No se pudo consultar el punto. Prueba con otra opción o vuelve a intentar.',
        )
    } finally {
      if (seq.current === id) wait(false)
    }
  }
  const point = found?.point ?? zone.center
  const dam = geo.dams.reduce((best, d) =>
    distance(point, d.point) < distance(point, best.point) ? d : best,
  )
  const providers = found?.providers ?? zone.providers
  const hints =
    query.trim().length > 1 && streets
      ? Object.keys(streets)
          .filter((k) => normalize(k).includes(normalize(query)))
          .slice(0, 8)
      : []
  return (
    <>
      <section className="station sectionIntro zoneIntro">
        <div>
          <h2>¿Qué sanitaria abastece mi zona?</h2>
          <p>
            Elige tu comuna para ver las empresas de agua potable y el tranque
            de relaves más cercano. Usa tu dirección para precisar la búsqueda.
          </p>
        </div>
        <Button
          variant="outline"
          className="locate"
          disabled={busy}
          onClick={() => resolve(true)}
        >
          <LocateFixed /> Usar mi ubicación
        </Button>
      </section>
      <div className="zoneGrid">
        <Card className="panel searchZone">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              resolve(false)
            }}
          >
            <div>
              <Label htmlFor="town">Comuna</Label>
              <Select value={town} onValueChange={select}>
                <SelectTrigger id="town" aria-label="Comuna">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {Object.keys(geo.zones)
                    .sort((a, b) => a.localeCompare(b, 'es'))
                    .map((n) => (
                      <SelectItem key={n} value={n}>
                        {n}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            {zone.indexed ? (
              <div>
                <Label htmlFor="address">
                  Calle y número <span>Opcional</span>
                </Label>
                <div className="searchBox">
                  <Input
                    id="address"
                    type="text"
                    autoComplete="off"
                    list="streets"
                    placeholder="Ej. Moneda 1137"
                    value={query}
                    onChange={(e) => {
                      type(e.target.value)
                      say('')
                      setFound(undefined)
                      ++seq.current
                      wait(false)
                    }}
                  />
                  <datalist id="streets">
                    {hints.map((h) => (
                      <option key={h} value={h} />
                    ))}
                  </datalist>
                  <Button
                    aria-label="Buscar dirección"
                    disabled={!query.trim() || busy}
                  >
                    <Search />
                  </Button>
                </div>
              </div>
            ) : (
              <p>
                Sin índice de calles para esta comuna. Puedes usar tu ubicación.
              </p>
            )}
          </form>
          <p role="status" className={message ? 'warning' : ''}>
            {busy
              ? 'Buscando la ubicación…'
              : message ||
                'La dirección y el GPS se procesan en tu dispositivo.'}
          </p>
          <div aria-live="polite" className="answer">
            <strong>
              <MapPin />
              {found ? found.label : 'Punto de referencia en ' + town}
            </strong>
            <h3>
              <GlassWater />
              {found ? 'Sanitaria según la SISS' : 'Sanitarias en la comuna'}
            </h3>
            <p>
              {providers.length
                ? providers.join(' · ')
                : 'Sin cobertura identificada en esta capa.'}
            </p>
            <p>
              Confirma la empresa en tu boleta. La captación puede cambiar y la
              SISS no identifica qué mezcla llega a la llave de tu casa.
            </p>
            <a className="link" href="/potable">
              Origen del agua potable <ChevronRight />
            </a>
            {' · '}
            <a className="link" href={sit} target="_blank" rel="noreferrer">
              Ver territorio en la SISS <ExternalLink />
            </a>
            <h3>
              <Triangle /> Tranque de relaves más cercano
            </h3>
            <p>
              {dam.name} · {dam.town} · {dam.status}{' '}
              <b>{km(distance(point, dam.point))}</b>
            </p>
            <p className="text-xs text-muted-foreground">
              Distancia en línea recta. Un tranque almacena residuos mineros. Su
              cercanía no identifica tu fuente de agua ni mide exposición.
            </p>
            <a
              className="link"
              href={catastro}
              target="_blank"
              rel="noreferrer"
            >
              Sernageomin · {dam.id} <ExternalLink />
            </a>
          </div>
        </Card>
        <MapView
          key={town + point.join()}
          geo={geo}
          point={point}
          dam={dam}
          town={town}
          select={select}
          data={data}
        />
      </div>
      <div className="provenance">
        <Info />
        <p>
          Los colores describen el manganeso en puntos del río para riego. El
          gris indica que no hay una clasificación de peligro por comuna. La
          distancia en línea recta a un tranque no indica exposición ni el
          origen del agua de la llave.
        </p>
      </div>
      <Accordion className="note" type="single" collapsible>
        <AccordionItem value="geo">
          <AccordionTrigger>
            Cómo se determina mi zona y qué datos se usan
          </AccordionTrigger>
          <AccordionContent>
            <p>
              Capas consultadas el 21 dic 2026. Sin dirección se usa un punto
              representativo del área con servicio de la comuna. Se incluyen
              territorios con al menos unas 4 hectáreas en la comuna. Con
              dirección o GPS consultamos el punto aproximado en la{' '}
              <a href={siss}>capa SISS 2026 del MINVU</a>. Los límites son
              orientativos. Confirma la empresa en tu boleta. La fuente de
              captación y las plantas en uso pueden cambiar. Esta capa no
              identifica la mezcla de agua de una vivienda.
            </p>
            <p>
              Se compara la distancia al punto de cada instalación clasificada
              como tranque de relave en el <a href={catastro}>catastro 2026</a>{' '}
              de la RM y su entorno, incluidos los inactivos. La línea punteada
              representa distancia, sin indicar flujo de agua. Se separan
              ligeramente los símbolos de estaciones contiguas.
            </p>
            <p>
              Límites del <a href={comunas}>MINVU</a>. Direcciones de{' '}
              <a href={osm}>© colaboradores de OpenStreetMap, ODbL</a> vía{' '}
              <a href="https://download.bbbike.org/osm/bbbike/Santiago/">
                BBBike Santiago
              </a>{' '}
              del 19 dic 2026. Cobertura parcial. Solo se descarga el índice de
              la comuna seleccionada. Los datos derivados de direcciones se
              ofrecen bajo ODbL 1.0.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </>
  )
}

export default function Zone({ data }: { data: Snapshot }) {
  const [geo, setGeo] = useState<Geo>()
  const [fail, error] = useState(false)
  useEffect(() => {
    layer<Geo>('map')
      .then(setGeo)
      .catch(() => error(true))
  }, [])
  return geo ? (
    <SearchZone data={data} geo={geo} />
  ) : (
    <div role="status" className="notice">
      {fail ? (
        <>
          No se pudo abrir el mapa.{' '}
          <a className="link" href={sit}>
            Consultar la SISS
          </a>
        </>
      ) : (
        <Skeleton className="w-full h-96" />
      )}
    </div>
  )
}
