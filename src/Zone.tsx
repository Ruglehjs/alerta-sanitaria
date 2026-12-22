import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LocateFixed,
  MapPin,
  Search,
  X,
  ExternalLink,
  Triangle,
  GlassWater,
  Waves,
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ZoneMap, providerColor, comunas, osm } from './ZoneMap'
import { waterReport, waterSheet } from './sources'
import { usePotableRows } from './usePotableRows'
import { stationPath } from './navigation'
import report from '../public/data/resumen-potable.json'
import {
  series,
  compare,
  sma,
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
  type Marker,
} from './geo'
import './zone.css'

const siss =
  'https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/SISS/MapServer/3'
const catastro = 'https://www.sernageomin.cl/catastro-relaves.html'
const sit = 'https://sit.siss.gob.cl'
const km = (n: number) => num(+n.toFixed(1)) + ' km'
type Result = { point: Coord; label: string; providers: string[] }

type Place = {
  geo: Geo
  town: string
  select: (town: string) => void
  found?: Result
}

function TapReading({ town }: { town: string }) {
  const rows = usePotableRows()
  if (!rows) return <p role="status">Cargando análisis de la red…</p>
  const manganese = rows.filter(
    (row) => row.town === town && row.metal === 'mn',
  )
  const day = manganese
    .map((row) => row.date.slice(0, 10))
    .sort()
    .at(-1)
  if (!day)
    return (
      <p>
        No se pudo consultar el detalle de {town}. Revisa la planilla de la
        SISS.
      </p>
    )
  const latest = manganese.filter((row) => row.date.startsWith(day))
  const readings = [
    ...new Set(
      latest.map(
        (row) => (row.op === '<' ? 'menos de ' : '') + num(row.value) + ' mg/L',
      ),
    ),
  ]
  return (
    <p>
      <b>Manganeso total · {new Intl.ListFormat('es-CL').format(readings)}</b>
      <br />
      {latest.length === 1 ? '1 resultado' : latest.length + ' resultados'} en
      {town} el {date(day)}. La medición es de la red comunal.
    </p>
  )
}

function Network({
  geo,
  town,
  select,
  found,
  areas,
  locate,
}: Place & {
  areas?: Record<string, Area> | null
  locate: (point: Coord) => void
}) {
  const providers = found?.providers ?? geo.zones[town].providers
  const covered = report.comunas.includes(town)
  return (
    <div className="zoneResults">
      <div className="answer" aria-live="polite">
        <section>
          <h3>
            {found
              ? 'Sanitaria según la SISS'
              : (providers.length === 1 ? 'Sanitaria en ' : 'Sanitarias en ') +
                town}
          </h3>
          {providers.length ? (
            <ul className="providers">
              {providers.map((name) => (
                <li key={name}>
                  {areas && (
                    <i
                      style={{
                        background: providerColor(
                          geo.zones[town].providers,
                          name,
                        ),
                      }}
                    />
                  )}
                  {name}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              La SISS no identifica una sanitaria{' '}
              {found ? 'en este punto' : 'en esta comuna'} en la capa
              consultada.
            </p>
          )}
          <p>
            {found || providers.length <= 1 || !geo.zones[town].indexed
              ? 'Confirma la empresa en tu boleta de agua.'
              : 'Ingresa tu dirección para precisar cuál te abastece.'}
          </p>
          <a className="link" href={sit} target="_blank" rel="noreferrer">
            Territorios de la SISS · 2026 <ExternalLink />
          </a>
        </section>
        <section>
          <h3>Mediciones de la red</h3>
          {covered ? (
            <TapReading town={town} />
          ) : (
            <p>
              El informe de la SISS no incluye resultados de {town}. Solo cubre{' '}
              {new Intl.ListFormat('es-CL').format(report.comunas)}.
            </p>
          )}
          <div className="zoneLinks">
            <a
              className="link"
              href={covered ? waterSheet : waterReport}
              target="_blank"
              rel="noreferrer"
            >
              SISS {covered && '· XLSX '}· {date(report.publicacion)}{' '}
              <ExternalLink />
            </a>
            <a className="link" href="/potable">
              {covered ? 'Ver análisis de la red' : 'Ver las 3 comunas'}{' '}
              <ChevronRight />
            </a>
          </div>
        </section>
      </div>
      <ZoneMap
        key={town + (found?.point.join() ?? '')}
        geo={geo}
        town={town}
        select={select}
        point={found?.point}
        water={{ areas: areas ?? undefined, providers, locate }}
      />
    </div>
  )
}

function Surroundings({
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

function SearchZone({ geo, data }: { geo: Geo; data: Snapshot }) {
  const [town, setTown] = useState('Santiago')
  const [query, type] = useState('')
  const [found, setFound] = useState<Result>()
  const [streets, setStreets] = useState<Streets>()
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const [areas, setAreas] = useState<Record<string, Area> | null>()
  useEffect(() => {
    layer<Record<string, Area>>('water')
      .then(setAreas)
      .catch(() => setAreas(null))
  }, [])
  const seq = useRef(0)
  const zone = geo.zones[town]
  const select = useCallback(
    (name: string) => {
      ++seq.current
      if (name !== town) setStreets(undefined)
      setTown(name)
      type('')
      setFound(undefined)
      say('')
      wait(false)
    },
    [town],
  )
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
  async function resolve(method: 'gps' | 'address' | Coord) {
    const device = method === 'gps'
    const id = ++seq.current
    wait(true)
    say('')
    setFound(undefined)
    try {
      let point: Coord | undefined, label: string
      if (Array.isArray(method)) {
        point = method
        label = 'Punto elegido en el mapa'
      } else if (device) {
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
      const coverage = areas ?? (await layer<Record<string, Area>>('water'))
      if (seq.current !== id) return
      setAreas(coverage)
      if (location !== town) {
        setTown(location)
        setStreets(undefined)
      }
      if (method !== 'address') type('')
      const providers = Object.keys(coverage).filter((k) =>
        contains(point!, coverage[k]),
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
  const hints =
    query.trim().length > 1 && streets
      ? Object.keys(streets)
          .filter((k) => normalize(k).includes(normalize(query)))
          .slice(0, 8)
      : []
  return (
    <>
      <section className="zoneSearch">
        <div className="zoneHeading">
          <h2>Agua en mi zona</h2>
          <Button
            variant="outline"
            className="locate"
            disabled={busy}
            onClick={() => resolve('gps')}
          >
            <LocateFixed /> Usar mi ubicación
          </Button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            resolve('address')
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
                  placeholder={
                    town === 'Santiago' ? 'Ej. Moneda 1137' : 'Calle y número'
                  }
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
              Sin índice de calles para esta comuna. Usa tu ubicación para
              precisar la búsqueda.
            </p>
          )}
        </form>
        <p role="status" className={message ? 'warning' : ''}>
          {busy
            ? 'Buscando la ubicación…'
            : message || 'La dirección y el GPS se procesan en tu dispositivo.'}
        </p>

        {found && (
          <div className="resolved">
            <MapPin />
            {found.label}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Volver a la comuna"
              onClick={() => select(town)}
            >
              <X />
            </Button>
          </div>
        )}
        {areas === null && (
          <p role="alert">
            No se cargaron los territorios. Se muestra el límite comunal.{' '}
            <button className="link" onClick={() => location.reload()}>
              Reintentar
            </button>
          </p>
        )}
      </section>
      <Tabs defaultValue="red" className="zoneViews">
        <TabsList variant="line" aria-label="Información de mi zona">
          <TabsTrigger value="red">
            <GlassWater />
            Agua potable
          </TabsTrigger>
          <TabsTrigger value="rio">
            <Waves />
            Río y relaves
          </TabsTrigger>
        </TabsList>
        <TabsContent value="red">
          <Network
            geo={geo}
            town={town}
            select={select}
            found={found}
            locate={resolve}
            areas={areas}
          />
        </TabsContent>
        <TabsContent value="rio">
          <Surroundings
            key={town + (found?.point.join() ?? '')}
            geo={geo}
            town={town}
            select={select}
            found={found}
            data={data}
          />
        </TabsContent>
      </Tabs>
      <Accordion className="note" type="single" collapsible>
        <AccordionItem value="geo">
          <AccordionTrigger>Fuentes y límites del mapa</AccordionTrigger>
          <AccordionContent>
            <p>
              Capas consultadas el 21 dic 2026. Los colores indican los
              territorios de las sanitarias dentro de la comuna. Se incluyen
              territorios con al menos unas 4 hectáreas en la comuna. Al elegir
              un punto, usar una dirección o activar el GPS, consultamos el
              punto aproximado en la <a href={siss}>capa SISS 2026 del MINVU</a>
              . Los límites son orientativos. Confirma la empresa en tu boleta.
              La fuente de captación y las plantas en uso pueden cambiar. Esta
              capa no identifica la mezcla de agua de una vivienda.
            </p>
            <p>
              Se compara la distancia al punto de cada instalación clasificada
              como tranque de relave en el <a href={catastro}>catastro 2026</a>{' '}
              de la RM y su entorno, incluidos los inactivos y abandonados. Solo
              se muestra el más cercano. Si solo eliges la comuna, las
              distancias se calculan desde un punto representativo de la comuna.
            </p>
            <p>
              Los círculos con números agrupan puntos cercanos. Las coordenadas
              de las estaciones provienen del{' '}
              <a href={sma + '2071200009400'}>anexo de la SMA del 20 dic</a>. La{' '}
              <a href={irrigation}>referencia de manganeso para riego</a> es de
              0,2 mg/L.
            </p>
            <p>
              Límites del <a href={comunas}>MINVU</a>. Direcciones y trazados de
              ríos de <a href={osm}>© colaboradores de OpenStreetMap, ODbL</a>{' '}
              vía{' '}
              <a href="https://download.bbbike.org/osm/bbbike/Santiago/">
                BBBike Santiago
              </a>{' '}
              del 19 dic 2026 y Overpass del 21 dic. Cobertura parcial. Solo se
              descarga el índice de la comuna seleccionada. Los datos derivados
              de direcciones se ofrecen bajo ODbL 1.0.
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
          <Button variant="outline" onClick={() => location.reload()}>
            Reintentar
          </Button>{' '}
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
