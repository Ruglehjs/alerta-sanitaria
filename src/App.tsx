import { Repository } from './Repository'
import type { NewsPage } from './reports'
import { useEffect, useState, lazy, Suspense } from 'react'
import {
  Sprout,
  History,
  Mail,
  BookOpen,
  Camera,
  Clock3,
  Download,
  ExternalLink,
  GlassWater,
  MapPinned,
  Newspaper,
  TriangleAlert,
  Waves,
  Sun,
  Moon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuLink,
} from '@/components/ui/navigation-menu'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { River } from './River'

import {
  date,
  hour,
  health,
  ficha,
  photos,
  type Snapshot,
  type Station,
  stations,
} from './data'
import './index.css'

import InfoPage from './Info'
import Timeline from './Timeline'
import Contact from './Contact'
const Zone = lazy(() => import('./Zone'))
const links = [
  ['rio', 'Río y afluentes', 'Río', Waves],
  ['zona', 'Mi zona', 'Mi zona', MapPinned],
  ['potable', 'Agua potable', 'Potable', GlassWater],
  ['alimentos', 'Alimentos', 'Alimentos', Sprout],
  ['cronologia', 'Cronología', 'Cronología', History],
  ['noticias', 'Noticias', 'Noticias', Newspaper],
  ['fuentes', 'Fuentes', 'Fuentes', BookOpen],
  ['contacto', 'Contacto', 'Contacto', Mail],
] as const

function Header({ page }: { page: string }) {
  const [dark, setDark] = useState(false)
  useEffect(
    () => setDark(document.documentElement.classList.contains('dark')),
    [],
  )
  function theme(on: boolean) {
    document.documentElement.classList.toggle('dark', on)
    setDark(on)
    try {
      localStorage.setItem('tema', on ? 'dark' : 'light')
    } catch {
      /* Private browsing */
    }
  }
  return (
    <header>
      <div className="wrap bar">
        <a className="brand" href="/">
          <img src="/gota.svg" alt="" />
          Alerta Sanitaria
        </a>
        <NavigationMenu aria-label="Secciones" viewport={false}>
          <NavigationMenuList>
            {links.map(([key, label, short, Icon]) => (
              <NavigationMenuItem key={key}>
                <NavigationMenuLink asChild active={page === key}>
                  <a href={key === 'rio' ? '/' : '/' + key} aria-label={label}>
                    <Icon />
                    <span className="long">{label}</span>
                    <span className="short">{short}</span>
                  </a>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <div className="flex items-center gap-3">
          <Label className="theme" title="Modo oscuro">
            {dark ? <Moon /> : <Sun />}
            <Switch
              aria-label="Modo oscuro"
              checked={dark}
              onCheckedChange={theme}
            />
          </Label>
          <Button variant="outline" asChild className="download">
            <a
              href="/data/mediciones.csv"
              download
              aria-label="Descargar mediciones CSV"
            >
              <Download />
              <span>Datos CSV</span>
            </a>
          </Button>
        </div>
      </div>
    </header>
  )
}
function Photo({ station }: { station: Station }) {
  const id =
    station === 'RM-LA'
      ? 'mapocho'
      : station === 'YL-ASF'
        ? 'yerba-loca'
        : 'san-francisco'
  const photo = photos[id]
  return (
    <div className="picture" key={id}>
      <img
        src={'/photos/' + id + '.jpg'}
        alt={photo.name}
        fetchPriority="high"
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button
            className="credit"
            aria-label={'Fuente de la fotografía · ' + photo.by}
          >
            <Camera />
            <span>{photo.by}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end">
          <p className="text-sm mb-2">Foto de contexto · {photo.name}</p>
          {id === 'mapocho' && (
            <p className="text-xs mb-2">
              Encuadre adaptado ·{' '}
              <a
                className="link"
                href="https://creativecommons.org/licenses/by/2.0/"
                target="_blank"
                rel="noreferrer"
              >
                Licencia CC BY 2.0
              </a>
            </p>
          )}
          <a className="link" href={photo.url} target="_blank" rel="noreferrer">
            {photo.by} <ExternalLink />
          </a>
        </PopoverContent>
      </Popover>
    </div>
  )
}
export function Loading() {
  return (
    <div role="status" aria-label="Cargando información">
      <Skeleton className="h-10 mb-4 w-2/3" />
      <div className="dashboard">
        {[1, 2].map((i) => (
          <Card className="panel gap-5" key={i}>
            <Skeleton className="w-1/2 h-6" />
            <Skeleton className="w-1/3 h-10" />
            <Skeleton className="w-full h-56" />
          </Card>
        ))}
      </div>
    </div>
  )
}
export function route(path: string) {
  const [key, station] = path.slice(1).split('/')
  return {
    page: links.some((l) => l[0] === key) ? key : 'rio',
    station: (Object.hasOwn(stations, station) ? station : 'RM-LA') as Station,
  }
}
export type Initial = {
  path: string
  news?: NewsPage
  clock: number
  data?: Snapshot
}
export function App({ initial }: { initial: Initial }) {
  const { page, station } = route(initial.path)
  const [fallback, receive] = useState<Snapshot>()
  const data = initial.data ?? fallback
  const [error, fail] = useState(false)
  const [mounted, mount] = useState(false)
  const [clock, tick] = useState(initial.clock)
  useEffect(() => {
    mount(true)
    const timer = setInterval(() => tick(Date.now()), 60000)
    if (initial.data || fallback || !['rio', 'zona', 'fuentes'].includes(page))
      return () => clearInterval(timer)
    Promise.all(
      ['snapshot', 'revision'].map(async (f) => {
        const res = await fetch('/data/' + f + '.json')
        if (!res.ok) throw Error()
        return res.text()
      }),
    )
      .then(async ([raw, revision]) => {
        const snap = JSON.parse(raw),
          rev = JSON.parse(revision)
        if (snap.batches?.length && crypto.subtle) {
          const hash = await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(raw),
          )
          const actual = Array.from(new Uint8Array(hash), (v) =>
            v.toString(16).padStart(2, '0'),
          ).join('')
          if (actual !== rev.version) throw Error('Revisión inconsistente')
        }
        if (
          snap.version !== 1 ||
          !Array.isArray(snap.batches) ||
          !Date.parse(rev.checkedAt)
        )
          throw Error()
        receive({ ...snap, checkedAt: rev.checkedAt })
      })
      .catch(() => fail(true))
    return () => {
      clearInterval(timer)
    }
  }, [page, initial.data, fallback])
  return (
    <>
      <a
        className="skip"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <Header page={page} />
      <main
        className={page === 'rio' ? '' : 'sectionPage'}
        id="contenido"
        tabIndex={-1}
      >
        {page === 'rio' ? (
          <div className="hero">
            <Photo station={station} />
            <div className="wrap">
              <div className="eyebrow">Investigación ciudadana</div>
              <h1 className={station === 'RM-LA' ? '' : 'longTitle'}>
                {station === 'RM-LA'
                  ? 'Río Mapocho'
                  : station === 'YL-ASF'
                    ? 'Estero Yerba Loca'
                    : 'Estero San Francisco'}
              </h1>
              <p>
                {station === 'RM-LA'
                  ? 'Las descargas de Los Bronces y la calidad del agua en la cuenca de Santiago.'
                  : 'Cuenca del Mapocho · Seguimiento de Los Bronces'}
              </p>
              <div className="time">
                <Clock3 />{' '}
                {data ? (
                  'Revisión de SNIFA · ' +
                  date(data.checkedAt) +
                  ' · ' +
                  hour(data.checkedAt) +
                  ' h'
                ) : error ? (
                  'Revisión no disponible'
                ) : (
                  <Skeleton className="w-48 h-4" />
                )}
              </div>
            </div>
          </div>
        ) : (
          <h1 className="sr-only">
            {links.find((l) => l[0] === page)?.[1]} · Río Mapocho
          </h1>
        )}
        <div className="wrap">
          {data && clock - Date.parse(data.checkedAt) > 12 * 3600000 && (
            <Alert className="mt-4" role="note">
              <Clock3 />
              <AlertTitle>Revisión pendiente</AlertTitle>
              <AlertDescription>
                Última consulta guardada de SNIFA el {date(data.checkedAt)} a
                las {hour(data.checkedAt)} h. Puede haber nuevos informes en el{' '}
                <a
                  className="link"
                  href={ficha}
                  target="_blank"
                  rel="noreferrer"
                >
                  expediente
                </a>
                .
              </AlertDescription>
            </Alert>
          )}
          {page !== 'contacto' && (
            <Alert className="alert" role="note">
              <TriangleAlert />
              <AlertTitle>
                Alerta sanitaria en la Región Metropolitana
              </AlertTitle>
              <AlertDescription>Minsal · 19 dic 2026</AlertDescription>
              <Button variant="link" asChild>
                <a href={health} target="_blank" rel="noreferrer">
                  Ver comunicado <ExternalLink />
                </a>
              </Button>
            </Alert>
          )}
          {page === 'cronologia' ? (
            <Timeline />
          ) : page === 'contacto' ? (
            <Contact />
          ) : !['rio', 'zona', 'fuentes'].includes(page) ? (
            <InfoPage
              page={page}
              news={initial.news}
              data={data ?? { batches: [], checkedAt: '' }}
              clock={clock}
            />
          ) : error ? (
            <Alert className="my-8">
              <AlertTitle>No pudimos cargar las mediciones.</AlertTitle>
              <AlertDescription>
                <Button onClick={() => location.reload()}>Reintentar</Button>
                <a className="link" href={ficha}>
                  Abrir SNIFA
                </a>
              </AlertDescription>
            </Alert>
          ) : !data ? (
            <Loading />
          ) : (
            <div className="enter" key={page}>
              <Suspense fallback={<Loading />}>
                {page === 'rio' ? (
                  <River station={station} data={data} clock={clock} />
                ) : page === 'zona' ? (
                  mounted ? (
                    <Zone data={data} />
                  ) : (
                    <Loading />
                  )
                ) : (
                  <InfoPage page={page} data={data} clock={clock} />
                )}
              </Suspense>
            </div>
          )}
        </div>
      </main>
      <footer className="wrap">
        <Separator />
        <div>
          <span>
            Alerta Sanitaria · Proyecto ciudadano independiente · Hora de
            Santiago, Chile
          </span>
          <div className="footerLinks">
            <a
              href="https://www.instagram.com/elrulodev/"
              target="_blank"
              rel="noreferrer"
            >
              Un proyecto de <b>@elrulodev</b>
            </a>
            <Repository compact />
          </div>
        </div>
      </footer>
    </>
  )
}
