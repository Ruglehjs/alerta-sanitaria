import { useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  RiArrowRightLine,
  RiFocus3Line,
  RiListUnordered,
} from '@remixicon/react'
import type { Snapshot } from '@/data'
import { visit } from '@/navigation'
import { riverReport } from '@/riverReport'
import { laboratory, sectionPath, type RiverRecord } from '../model'
import { regionalReading, shortPlace, sourceTitle } from '../cover'
import regions from '../regiones.json'
import { course } from './camera'
import { RiverMap, type MapControls } from './RiverMap'

type Item = {
  id: string
  nombre: string
  region: string
  place: string
  parameter: string
  note?: string
  result: ReturnType<typeof regionalReading> | null
}

function directory(data: RiverRecord, snapshot: Snapshot): Item[] {
  const report = riverReport('RM-LA', snapshot)
  const items = [
    {
      id: 'mapocho',
      nombre: report.title,
      region: 'Metropolitana',
      place: report.place,
      parameter: report.name,
      result: report.result,
    },
    ...data.directory.map(({ id, nombre, region, sample }) => ({
      id,
      nombre,
      region,
      place: sample ? shortPlace(sample, nombre) : '',
      parameter: sample?.parametro ?? '',
      note:
        sample && laboratory(sample)
          ? 'Preliminar · ' + sourceTitle(sample)
          : undefined,
      result: sample ? regionalReading(sample) : null,
    })),
  ]
  return items.sort(
    (a, b) =>
      (course(a.id)?.bounds[1] ?? Infinity) -
        (course(b.id)?.bounds[1] ?? Infinity) ||
      a.nombre.localeCompare(b.nombre, 'es'),
  )
}

function Reading({ item }: { item: Item }) {
  const { result, place, parameter } = item
  if (!result)
    return <span className="atlasReading">Sin medición disponible</span>
  const title = parameter.replace(/ total$/, '') + ' '
  const status = result.caption.startsWith(title)
    ? result.caption.slice(title.length)
    : result.caption
  return (
    <span className="atlasReading">
      <span>
        {place} · <time dateTime={result.day}>{result.date}</time>
      </span>
      {item.note && <span>{item.note}</span>}
      <span className="atlasValue">
        {parameter} <b data-tone={result.tone}>{result.measured}</b>
      </span>
      <span data-tone={result.tone}>{status}</span>
    </span>
  )
}

export function Atlas({
  data,
  snapshot,
  search,
}: {
  data: RiverRecord
  snapshot: Snapshot
  search: string
}) {
  const items = useMemo(() => directory(data, snapshot), [data, snapshot])
  const params = new URLSearchParams(search)
  const covered = Object.keys(regions).filter((key) =>
    items.some((i) => i.region === key),
  )
  const region = covered.find((name) => name === params.get('region')) ?? ''
  const visible = items.filter((i) => !region || i.region === region)
  const [highlight, highlightRiver] = useState('')
  const [centered, setCentered] = useState('')
  const map = useRef<MapControls>(null)
  const chosen = visible.find(
    (item) => item.id === (centered || params.get('rio')),
  )
  const active =
    highlight || chosen?.id || (visible.length === 1 ? visible[0].id : '')

  function select(next: string) {
    highlightRiver('')
    setCentered('')
    const query = new URLSearchParams(search)
    if (next) query.set('region', next)
    else query.delete('region')
    visit('/rios' + (query.size ? '?' + query : ''))
  }

  function enter(event: MouseEvent, id: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.shiftKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return
    event.preventDefault()
    const title = event.currentTarget.querySelector('strong')
    visit(sectionPath(id), (signal) => map.current?.enter(id, title, signal))
  }

  return (
    <section className="atlas">
      <div className="atlasIntro">
        <div className="atlasHeading">
          <h1>Ríos de Chile</h1>
          <a href="#lista-rios" className="atlasJump">
            <RiListUnordered size={18} aria-hidden /> Ver lista
          </a>
          <p>Elige un río para ver sus mediciones y conocer su historia.</p>
        </div>
        <label className="caseSelect">
          Región
          <select value={region} onChange={(e) => select(e.target.value)}>
            <option value="">Todas las regiones</option>
            {covered.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="atlasBody">
        <RiverMap
          ref={map}
          items={visible}
          region={region}
          covered={covered}
          select={select}
          active={active}
          highlight={highlightRiver}
          enter={enter}
          reset={() => setCentered('')}
        />
        <div className="atlasDirectory">
          <div
            className="atlasCaption"
            id="lista-rios"
            tabIndex={-1}
            aria-live="polite"
          >
            <span>
              {visible.length} {visible.length === 1 ? 'río' : 'ríos'} ·{' '}
              {region || 'De norte a sur'}
            </span>
            {region ? (
              <button onClick={() => select('')}>Ver todas</button>
            ) : (
              <span>Última toma</span>
            )}
          </div>
          <ul key={region}>
            {visible.map((item) => (
              <li
                key={item.id}
                data-active={active === item.id}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') highlightRiver(item.id)
                }}
                onPointerLeave={() => highlightRiver('')}
                onFocus={() => highlightRiver(item.id)}
                onBlur={() => highlightRiver('')}
              >
                {course(item.id) && (
                  <button
                    className="atlasLocate"
                    aria-label={'Centrar el mapa en el ' + item.nombre}
                    title={'Acercar al ' + item.nombre}
                    onClick={() => {
                      setCentered(item.id)
                      map.current?.locate(item.id)
                    }}
                  >
                    <RiFocus3Line aria-hidden />
                  </button>
                )}
                <a
                  href={sectionPath(item.id)}
                  data-entry={item.id}
                  onClick={(e) => enter(e, item.id)}
                >
                  <span className="atlasName">
                    <strong>{item.nombre}</strong>
                    <span>{item.region}</span>
                  </span>
                  <Reading item={item} />
                  <RiArrowRightLine aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="caseNote">
            Cada resultado corresponde a un punto y una fecha. Una muestra
            aislada no acredita que el agua sea segura.
          </p>
        </div>
      </div>
    </section>
  )
}
