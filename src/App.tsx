import { Repository } from './Repository'
import type { NewsPage } from './reports'
import {
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
  type KeyboardEvent,
} from 'react'
import {
  Sprout,
  History,
  Camera,
  Clock3,
  Download,
  ExternalLink,
  GlassWater,
  MapPinned,
  Newspaper,
  ArrowRight,
  Check,
  CircleAlert,
  ChevronDown,
  Waves,
  Sun,
  Moon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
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
const groups = [
  {
    title: 'Agua y territorio',
    short: 'Agua',
    items: [
      ['rio', 'Río y afluentes', 'Metales por estación', Waves],
      ['zona', 'Mi zona', 'Mapa de comunas y sanitarias', MapPinned],
      ['potable', 'Agua potable', 'Controles de la red', GlassWater],
      ['alimentos', 'Alimentos', 'Riego y captaciones', Sprout],
    ],
  },
  {
    title: 'Caso Los Bronces',
    short: 'Los Bronces',
    items: [
      [
        'cronologia',
        'Cronología',
        'Permisos, descargas y autoridades',
        History,
      ],
      ['noticias', 'Noticias', 'Comunicados y prensa', Newspaper],
    ],
  },
] as const
const directLinks = [
  ['fuentes', 'Fuentes'],
  ['contacto', 'Contacto'],
] as const
const links = [...groups[0].items, ...groups[1].items, ...directLinks]

function Sections({ page }: { page: string }) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    function dismiss(event: Event) {
      const open =
        nav.current?.querySelector<HTMLDetailsElement>('details[open]')
      if (open && event.target instanceof Node && !open.contains(event.target))
        open.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  function keyboard(event: KeyboardEvent<HTMLDetailsElement>) {
    const group = event.currentTarget
    if (event.key === 'Escape' && group.open) {
      group.open = false
      group.querySelector('summary')?.focus()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    group.open = true
    const links = Array.from(group.querySelectorAll('a'))
    const index = links.findIndex((link) => link === event.target)
    const next = event.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1
    links[(next + links.length) % links.length].focus()
  }
  // El menú y sus enlaces ya funcionan en el HTML previo a la hidratación.
  return (
    <nav ref={nav} aria-label="Secciones" className="sections">
      <ul>
        {groups.map(({ title, short, items }) => (
          <li key={title}>
            <details name="secciones" onKeyDown={keyboard}>
              <summary
                role="button"
                aria-label={title}
                data-current={items.some(([key]) => page === key)}
              >
                <span className="long">{title}</span>
                <span className="short">{short}</span>
                <ChevronDown />
              </summary>
              <div className="sectionMenu">
                {items.map(([key, label, detail, Icon]) => (
                  <a
                    key={key}
                    href={key === 'rio' ? '/' : '/' + key}
                    aria-label={label}
                    aria-current={page === key ? 'page' : undefined}
                    onClick={(e) => {
                      e.currentTarget.closest('details')!.open = false
                    }}
                  >
                    <Icon />
                    <span>
                      {label}
                      <small>{detail}</small>
                    </span>
                    {page === key && <Check />}
                  </a>
                ))}
              </div>
            </details>
          </li>
        ))}
        {directLinks.map(([key, label]) => (
          <li key={key}>
            <a
              href={'/' + key}
              aria-current={page === key ? 'page' : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Header({ page }: { page: string }) {
  const [dark, setDark] = useState(false)
  const potable = page === 'potable'
  const downloadLabel = potable
    ? 'Descargar resumen de agua potable de las tres comunas (JSON)'
    : 'Descargar mediciones CSV del río y sus afluentes'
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
          <img src="/gota.svg?v=2" width="32" height="32" alt="" />
          Alerta Sanitaria
        </a>
        <Sections page={page} />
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
              href={
                potable ? '/data/resumen-potable.json' : '/data/mediciones.csv'
              }
              download
              aria-label={downloadLabel}
              title={downloadLabel}
            >
              <Download />
              <span>{potable ? 'Resumen JSON' : 'CSV del río'}</span>
            </a>
          </Button>
        </div>
      </div>
    </header>
  )
}
const riverTitles = {
  mapocho: 'Río Mapocho',
  'yerba-loca': 'Estero Yerba Loca',
  'san-francisco': 'Estero San Francisco',
}
function RiverHeading({ id }: { id: keyof typeof riverTitles }) {
  return (
    <div className="riverHeading">
      {Object.entries(riverTitles).map(([key, title]) => {
        const active = key === id
        const Title = active ? 'h1' : 'div'
        return (
          <div key={key} aria-hidden={!active}>
            <Title
              className={
                key === 'mapocho' ? 'heroTitle' : 'heroTitle longTitle'
              }
            >
              {title}
            </Title>
            <p>
              {key === 'mapocho'
                ? '¿Qué muestran las mediciones del agua tras las descargas de la mina Los Bronces?'
                : 'Mediciones de agua superficial en la cuenca alta del Mapocho.'}
            </p>
          </div>
        )
      })}
    </div>
  )
}
function Photo({ id }: { id: keyof typeof riverTitles }) {
  const photo = photos[id]
  return (
    <div className="picture" key={id}>
      <picture>
        {id === 'mapocho' && (
          <source
            type="image/webp"
            srcSet="/photos/mapocho-680.webp 680w, /photos/mapocho.webp 1159w"
            sizes="(max-width: 640px) 100vw, 72vw"
          />
        )}
        {id === 'yerba-loca' && (
          <source type="image/webp" srcSet="/photos/yerba-loca.webp" />
        )}
        <img
          src={'/photos/' + id + '.jpg'}
          alt={photo.name}
          fetchPriority="high"
        />
      </picture>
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
  const river =
    station === 'RM-LA'
      ? 'mapocho'
      : station === 'YL-ASF'
        ? 'yerba-loca'
        : 'san-francisco'
  const [fallback, receive] = useState<Snapshot>()
  const data = initial.data ?? fallback
  const [error, fail] = useState(false)
  const [mounted, mount] = useState(false)
  const [clock, tick] = useState(initial.clock)
  useEffect(() => {
    mount(true)
    // The HTML may have been generated several hours before hydration.
    tick(Date.now())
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
          <div className="hero" data-river={river}>
            <Photo id={river} />
            <div className="wrap">
              <div className="eyebrow">
                Monitoreo ciudadano · Santiago, Chile
              </div>
              <RiverHeading id={river} />
              <div className="heroActions">
                <a className="caseLink" href="/cronologia">
                  Ver cronología <ArrowRight size={17} />
                </a>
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
              <CircleAlert />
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
          ) : page === 'zona' ? (
            mounted ? (
              <Suspense fallback={<Loading />}>
                <Zone data={data ?? { batches: [], checkedAt: '' }} />
              </Suspense>
            ) : (
              <Loading />
            )
          ) : !['rio', 'fuentes'].includes(page) ? (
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
                ) : (
                  <InfoPage page={page} data={data} clock={clock} />
                )}
              </Suspense>
            </div>
          )}
          {page === 'zona' && !mounted && (
            <section className="sectionIntro">
              <h2>¿Qué sanitaria abastece mi comuna?</h2>
              <p>
                El mapa muestra los territorios de las empresas de agua potable
                en las 52 comunas de la Región Metropolitana. Para identificar
                tu sanitaria, busca tu dirección y confirma el nombre en tu
                boleta. La cercanía a un tranque no indica de dónde viene el
                agua de tu llave. Consulta los{' '}
                <a className="link" href="/potable">
                  controles de la red de agua potable
                </a>
                .
              </p>
            </section>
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
