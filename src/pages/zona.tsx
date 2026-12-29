import { SectionArt } from '@/components/TopicArt'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  RiFocus3Line as LocateFixed,
  RiMapPin2Fill as MapPin,
  RiSearchLine as Search,
  RiCloseLine as X,
  RiDropFill as GlassWater,
  RiWaterFlashFill as Waves,
} from '@remixicon/react'
import { Network } from '@/components/zone/Network'
import { Surroundings } from '@/components/zone/Surroundings'
import { comunas, osm } from '@/ZoneMap'
import { sit, catastro } from '@/sources'
import { date, hour, ficha, sma, irrigation, type Snapshot } from '@/data'
import {
  layer,
  contains,
  lookup,
  normalize,
  type Geo,
  type Streets,
  type Coord,
  type Area,
  type ZoneResult,
} from '@/geo'
import '@/zone.css'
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

const siss =
  'https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/SISS/MapServer/3'

function SearchZone({
  initialTown,
  geo,
  data,
  clock,
}: {
  initialTown: string
  geo: Geo
  data: Snapshot
  clock: number
}) {
  const [town, setTown] = useState(initialTown)
  const [query, type] = useState('')
  const [found, setFound] = useState<ZoneResult>()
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
          <div className="illustratedIntro">
            <SectionArt name="comuna" />
            <div className="kicker">Región Metropolitana</div>
            <h2>El agua en tu comuna</h2>
          </div>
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
                <MapPin />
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
          {data.checkedAt &&
            clock - Date.parse(data.checkedAt) > 12 * 3600000 && (
              <p className="note mb-4" role="note">
                <strong>Revisión pendiente del río</strong> · Última consulta a
                SNIFA el {date(data.checkedAt)} a las {hour(data.checkedAt)} h.
                Puede haber nuevos informes en el{' '}
                <a
                  className="link"
                  href={ficha}
                  target="_blank"
                  rel="noreferrer"
                >
                  expediente
                </a>
                .
              </p>
            )}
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

export default function Zone({
  data,
  clock,
  search,
}: {
  search?: string
  data: Snapshot
  clock: number
}) {
  const [geo, setGeo] = useState<Geo>()
  const [fail, error] = useState(false)
  useEffect(() => {
    layer<Geo>('map')
      .then(setGeo)
      .catch(() => error(true))
  }, [])
  const selected = new URLSearchParams(search).get('comuna')
  const town =
    geo && selected && Object.hasOwn(geo.zones, selected)
      ? selected
      : 'Santiago'
  return geo ? (
    <SearchZone
      key={town}
      initialTown={town}
      data={data}
      geo={geo}
      clock={clock}
    />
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
