import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  RiArrowDownSLine,
  RiCloseLine,
  RiMenu3Line,
  RiMoonFill,
  RiMap2Line,
  RiSunFill,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { links, riverPath, type Section } from '@/navigation'
import type { Station, Metal } from '@/data'

type NavigationProps = {
  page: Section
  station: Station
  metal: Metal
  riverCase: boolean
}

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
  const items = Array.from(group.querySelectorAll('a'))
  const index = items.findIndex((link) => link === event.target)
  const next = event.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1
  items[(next + items.length) % items.length].focus()
}

function Sections({ page, station, metal, riverCase }: NavigationProps) {
  const current =
    page === 'potable' || page === 'alimentos' ? 'mediciones' : page
  const nav = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  function close() {
    setOpen(false)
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
  function link(id: Section) {
    return (
      <a
        href={
          riverCase && (id === 'mediciones' || id === 'cronologia')
            ? '#' + id
            : id === 'rio' || id === 'mediciones'
              ? riverPath(station, metal, id)
              : '/' + id
        }
        key={id}
        aria-current={id === current ? 'page' : undefined}
        onClick={close}
      >
        {links.find(([key]) => key === id)?.[1]}
      </a>
    )
  }
  function group(title: string, items: Section[]) {
    return (
      <details name="secciones" onKeyDown={keyboard}>
        <summary role="button" data-current={items.includes(current)}>
          {title}
          <RiArrowDownSLine size={16} />
        </summary>
        <div className="sectionMenu">{items.map(link)}</div>
      </details>
    )
  }
  return (
    <nav
      aria-label="Secciones"
      className="sections"
      ref={nav}
      onKeyDown={(e) => {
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
        aria-label="Menú"
        onClick={() => setOpen(!open)}
      >
        {open ? <RiCloseLine /> : <RiMenu3Line />}
      </Button>
      <ul id="siteMenu" data-open={open}>
        <li>{link('rio')}</li>
        <li>{link('mediciones')}</li>
        <li>{link('cronologia')}</li>
        <li>{link('noticias')}</li>
        <li>
          {group('Más', ['zona', 'fuentes', 'aportes-ciudadanos', 'contacto'])}
        </li>
      </ul>
    </nav>
  )
}

export function Header(props: NavigationProps) {
  const [dark, setDark] = useState(true)
  useEffect(
    () => setDark(document.documentElement.classList.contains('dark')),
    [],
  )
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
        <a className="brand" href="/">
          <img src="/gota.svg?v=3" width="38" height="38" alt="" />
          <span>
            Alerta Sanitaria<small>Monitoreo ciudadano</small>
          </span>
        </a>
        <a
          className="riverAtlasLink"
          href="/rios"
          aria-label="Ríos de Chile"
          aria-current={props.page === 'rios' ? 'page' : undefined}
        >
          <RiMap2Line size={18} aria-hidden />
          <span>
            Ríos<span> de Chile</span>
          </span>
        </a>
        <Sections {...props} />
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
