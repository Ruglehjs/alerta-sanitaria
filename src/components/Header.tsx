import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  RiArrowDownSLine,
  RiCloseLine,
  RiHome5Line,
  RiHistoryLine,
  RiLineChartLine,
  RiNewspaperLine,
  RiMenu3Line,
  RiMoonFill,
  RiMap2Line,
  RiSunFill,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { Search } from '@/search/Search'
import { SectionArt } from './TopicArt'
import { logoUrl } from '@/logo'
import { socialPath } from '@/share/identity'
import {
  links,
  riverPath,
  scopedPath,
  switchRiver,
  visit,
  type Section,
} from '@/navigation'
import type { Station, Metal } from '@/data'
import type { RiverOption } from '@/rios/model'

type NavigationProps = {
  page: Section
  station: Station
  metal: Metal
  river: string
  reading?: string
  options: RiverOption[]
}

const phoneWidth = '(max-width: 680px)'
const menuArt = {
  zona: 'comuna',
  'datos-importantes': 'mediciones',
  fuentes: 'fuentes',
  'aportes-ciudadanos': 'aportes',
  contacto: 'contacto',
} as const
const more = Object.keys(menuArt) as (keyof typeof menuArt)[]

function keyboard(event: KeyboardEvent<HTMLDetailsElement>) {
  const group = event.currentTarget
  if (event.key === 'Escape' && group.open) {
    event.stopPropagation()
    group.open = false
    group.querySelector('summary')?.focus()
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  group.open = true
  moveFocus(event, group)
}

function moveFocus(event: KeyboardEvent, group: HTMLElement) {
  const items = Array.from(group.querySelectorAll('a'))
  const index = items.findIndex((link) => link === event.target)
  const next = event.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1
  items[(next + items.length) % items.length].focus()
}

function Sections({ page, station, metal, river, reading }: NavigationProps) {
  const current =
    page === 'potable' || page === 'alimentos' ? 'mediciones' : page
  const nav = useRef<HTMLElement>(null)
  const [menu, setMenu] = useState<'phone' | 'tablet' | null>(null)
  const open = menu !== null
  function close() {
    setMenu(null)
    nav.current
      ?.querySelectorAll('details[open]')
      .forEach((el) => el.removeAttribute('open'))
  }
  useEffect(() => {
    function dismiss(event: Event) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (!nav.current?.contains(target)) return close()
      const group =
        nav.current.querySelector<HTMLDetailsElement>('details[open]')
      if (group && !group.contains(target)) group.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  // Solo cerrar si dejamos el formato en que se abrió el menú. Un cambio de
  // ancho anterior al toque aún puede estar esperando su próximo cuadro.
  useEffect(() => {
    if (!menu) return
    const layout = matchMedia(
      menu === 'phone'
        ? phoneWidth
        : '(min-width: 681px) and (max-width: 1015px)',
    )
    function resize() {
      if (!layout.matches) close()
    }
    resize()
    layout.addEventListener('change', resize)
    return () => layout.removeEventListener('change', resize)
  }, [menu])
  function link(id: Section, icon?: React.ReactNode) {
    return (
      <a
        href={
          river === 'mapocho' && (id === 'rio' || id === 'mediciones')
            ? riverPath(station, metal, id)
            : scopedPath(river, id) +
              (reading && id === 'mediciones' ? '?dato=' + reading : '')
        }
        key={id}
        aria-current={id === current ? 'page' : undefined}
        onClick={close}
      >
        {icon}
        {links.find(([key]) => key === id)?.[1]}
      </a>
    )
  }
  function group(title: string, items: typeof more) {
    return (
      <details name="secciones" onKeyDown={keyboard}
        onToggle={(event) => {
          if (event.currentTarget.open && menu === 'tablet')
            event.currentTarget.querySelector('.sectionMenu')?.scrollIntoView({block: 'nearest'})
        }}
      >
        <summary role="button" data-current={items.some((id) => id === current)}>
          {title}
          <RiArrowDownSLine size={16} />
        </summary>
        <div className="sectionMenu">{items.map((id) => link(id, <SectionArt name={menuArt[id]} />))}</div>
      </details>
    )
  }
  return (
    <div className="siteTools">
      <nav className="mobileTabs" aria-label="Accesos rápidos">
        {link('rio', <RiHome5Line aria-hidden />)}
        {link('mediciones', <RiLineChartLine aria-hidden />)}
        {link('cronologia', <RiHistoryLine aria-hidden />)}
        {link('noticias', <RiNewspaperLine aria-hidden />)}
      </nav>
      <nav
        aria-label="Secciones"
        className="sections"
        ref={nav}
        onKeyDown={(e) => {
          if (
            menu === 'phone' &&
            (e.key === 'ArrowDown' || e.key === 'ArrowUp')
          ) {
            e.preventDefault()
            moveFocus(e, e.currentTarget)
          }
          if (e.key === 'Escape' && open) {
            close()
            nav.current?.querySelector('button')?.focus()
          }
        }}
      >
        <Button
          variant="ghost"
          className="menuButton"
          aria-expanded={open}
          aria-controls="siteMenu"
          data-current={current in menuArt}
          onClick={() => {
            if (open) close()
            else setMenu(matchMedia(phoneWidth).matches ? 'phone' : 'tablet')
          }}
        >
          {open ? <RiCloseLine /> : <RiMenu3Line />}
          <span className="tabletLabel sr-only">Menú</span>
          <span className="phoneLabel">Más</span>
        </Button>
        {menu === 'phone' && (
          <div className="menuShade" aria-hidden onClick={close} />
        )}
        <ul id="siteMenu" data-open={open}>
          {menu === 'phone' ? (
            more.map((id) => <li key={id}>{link(id, <SectionArt name={menuArt[id]} />)}</li>)
          ) : (
            <>
              <li>{link('rio')}</li>
              <li>{link('mediciones')}</li>
              <li>{link('cronologia')}</li>
              <li>{link('noticias')}</li>
              <li>{group('Más', more)}</li>
            </>
          )}
        </ul>
      </nav>
    </div>
  )
}

export function Header(props: NavigationProps) {
  const [dark, setDark] = useState(true)
  const logo = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const root = document.documentElement
    setDark(root.classList.contains('dark'))
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    function updateLogo() {
      const url = logoUrl()
      if (logo.current) logo.current.src = url
      if (icon) icon.href = url
    }
    updateLogo()
    const observer = new MutationObserver(updateLogo)
    observer.observe(root, { attributeFilter: ['class', 'data-paleta'] })
    import.meta.hot?.on('vite:afterUpdate', updateLogo)
    return () => {
      observer.disconnect()
      import.meta.hot?.off('vite:afterUpdate', updateLogo)
    }
  }, [])
  function theme(on: boolean) {
    const update = () => {
      document.documentElement.classList.toggle('dark', on)
      setDark(on)
    }
    if (
      document.startViewTransition &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      document.startViewTransition(update)
    else update()
    try {
      localStorage.setItem('tema', on ? 'dark' : 'light')
    } catch {
      /* Private browsing */
    }
  }
  return (
    <header className="siteHeader">
      <div className="wrap bar">
        <a className="brand" href={scopedPath(props.river, 'rio')}>
          <img
            ref={logo}
            src={socialPath + '/gota.svg'}
            width="38"
            height="38"
            alt=""
          />
          <span>
            Alerta Sanitaria<small>Monitoreo ciudadano</small>
          </span>
        </a>
        <div className="riverNav">
          <label className="riverPicker">
            <span aria-hidden>
              {props.options.find((item) => item.id === props.river)?.nombre}
            </span>
            <RiArrowDownSLine size={19} aria-hidden />
            <select
              aria-label="Cambiar río"
              value={props.river}
              onChange={(e) =>
                visit(switchRiver(e.target.value, props.page, location))
              }
            >
              {props.options.map(({ id, nombre }) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
          <a
            className="riverAtlasLink"
            href={scopedPath(props.river, 'rios')}
            aria-label="Mapa de ríos de Chile"
            title="Mapa de ríos de Chile"
            aria-current={props.page === 'rios' ? 'page' : undefined}
          >
            <RiMap2Line size={18} aria-hidden />
            <span>Mapa de ríos</span>
          </a>
        </div>
        <Sections {...props} />
        <Search />
        <Button
          className="theme"
          variant="ghost"
          role="switch"
          aria-label="Modo oscuro"
          aria-checked={dark}
          title={dark ? 'Modo claro' : 'Modo oscuro'}
          onClick={() => theme(!dark)}
        >
          {dark ? <RiSunFill /> : <RiMoonFill />}
        </Button>
      </div>
    </header>
  )
}
