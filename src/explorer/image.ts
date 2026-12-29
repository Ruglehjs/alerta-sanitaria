import { markShape } from '@/readingMarks'
import { drawMark, drawMarkKey } from '@/share/marks'
import { referenceFor } from '@/irrigation'
import { shareFrame } from '@/share/frame'
import { date, exceedance, num } from '@/data'
import {
  agencyColumn,
  agencyPair,
  measurementDifference,
} from '@/aportes/monitoreo'
import {
  parameter as parameterName,
  roundAxis,
  labName,
  dayNumber,
  order,
  pretty,
  short,
  unique,
} from './model'
import type { Display, Reading } from './types'
import { readingMark, verdict } from './verdict'

const sans = '"IBM Plex Sans", sans-serif'
const condensed = '"Barlow Condensed", sans-serif'

function painter(ctx: CanvasRenderingContext2D) {
  const theme = getComputedStyle(document.documentElement)
  const color = (name: string) => theme.getPropertyValue(name).trim()
  const palette = {
    paper: color('--chart-bg'),
    ink: color('--ink'),
    muted: color('--chart-muted'),
    first: color('--chart-first'),
    second: color('--chart-second'),
    limit: color('--chart-limit'),
    grid: color('--chart-grid'),
    readings: {
      above: color('--reading-high'),
      within: color('--reading-ok'),
      neutral: color('--reading-unknown'),
    },
  }
  const { ink, first, second: comparison, grid } = palette
  function text(
    label: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    weight = 550,
    width = 952,
    align: CanvasTextAlign = 'left',
    font = sans,
    prefix = '',
  ) {
    ctx.font = `${weight} ${size}px ${font}`
    // Reducir primero el tamaño de los nombres largos para conservar las proporciones.
    const fit = Math.max(
      26,
      Math.floor((size * width) / ctx.measureText(prefix + label).width),
    )
    if (fit < size) ctx.font = `${weight} ${fit}px ${font}`
    ctx.textAlign = align
    // En las comparaciones solo se colorea la cifra. La hora o laboratorio
    // conserva la tinta original y comparte la escala de la misma línea.
    if (prefix) {
      const ratio = Math.min(1, width / ctx.measureText(prefix + label).width)
      const offset = ctx.measureText(prefix).width * ratio
      ctx.fillStyle = ink
      ctx.fillText(prefix, x, y, offset)
      x += offset
      width -= offset
    }
    ctx.fillStyle = color
    ctx.fillText(label, x, y, width)
  }
  function line(
    x: number,
    y: number,
    endX: number,
    endY: number,
    color = grid,
    width = 2,
    dash: number[] = [],
  ) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.setLineDash(dash)
    ctx.stroke()
    ctx.setLineDash([])
  }
  function mark(x: number, y: number, radius: number, second: boolean) {
    const color = second ? comparison : first
    ctx.beginPath()
    if (second) ctx.setLineDash([6, 4])
    ctx.arc(x, y, radius, 0, 2 * Math.PI)
    ctx.lineWidth = 3
    ctx.strokeStyle = color
    ctx.fillStyle = color
    if (second) ctx.stroke()
    else ctx.fill()
    ctx.setLineDash([])
  }

  const fade = ctx.createLinearGradient(0, 734, 0, 974)
  fade.addColorStop(0, `color-mix(in srgb, ${first} 25%, transparent)`)
  fade.addColorStop(1, 'transparent')
  function segment(x: number, y: number, endX: number, endY: number) {
    ctx.beginPath()
    ctx.moveTo(x, 974)
    ctx.lineTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.lineTo(endX, 974)
    ctx.fillStyle = fade
    ctx.fill()
    line(x, y, endX, endY, first, 4)
  }
  return { ctx, color, text, line, mark, segment, palette }
}

function chart(
  display: Display,
  { ctx, color, text, line, segment, palette }: ReturnType<typeof painter>,
) {
  const { primary, secondary, selected, reference } = display
  const { ink, muted, grid, limit } = palette
  const series = secondary ? [primary, secondary] : [primary]
  const points = series.flatMap((s) => s.points).sort(order)
  const first = points[0]
  const last = points.at(-1)!
  const single = first.day === last.day
  const range = single
    ? date(first.day)
    : date(first.day) + ' – ' + date(last.day)
  text(range, 64, 680, 27, muted)
  text(
    agencyPair(display)
      ? '2 tomas · mismo sector'
      : display.monitoring
        ? points.length +
          (points.length === 1 ? ' toma' : ' tomas') +
          (secondary ? ' · 2 de 3 puntos' : ' · 1 de 3 puntos')
        : points.length === 1
          ? '1 registro'
          : points.length + ' registros',
    1016,
    680,
    27,
    muted,
    550,
    display.monitoring ? 435 : 300,
    'right',
  )

  // Las fechas civiles mantienen los huecos. Nunca asignar una hora a una toma sin hora.
  const multiple = series.some(({ points }) =>
    points.some((p, i) => p.day === points[i - 1]?.day),
  )
  const labs = primary.study.mode === 'labs' ? unique(points.map(labName)) : []
  const timed = (single || multiple) && points.every((p) => p.time)
  const rounds = roundAxis(points)
  function position(p: Reading) {
    if (rounds.length) return rounds.findIndex((r) => r.point === p)
    const day = dayNumber(p.day)
    if (!timed) return day
    const [h, m] = p.time.split(':').map(Number)
    return day + (h * 60 + m) / 1440
  }
  const start = position(first)
  const end = position(last)
  const guide =
    primary.study.area === 'rio' || primary.study.area === 'riego'
      ? referenceFor({ code: selected.parameter, unit: display.unit })
      : undefined
  const levels = reference
    ? [reference.value]
    : guide?.kind === 'range'
      ? [guide.min, guide.max]
      : []
  const peak = Math.max(
    0,
    ...levels,
    ...points.map((p) => p.value ?? p.limit ?? 0),
  )
  const x = (p: Reading) =>
    labs.length
      ? 147 + (814 * (labs.indexOf(labName(p)) + 0.5)) / labs.length
      : start === end
        ? 550
        : 147 + (814 * (position(p) - start)) / (end - start)
  const y = (value: number) =>
    974 - ((labs.length ? 218 : 240) * value) / (peak || 1)
  for (const tick of peak ? [0, peak / 2, peak] : [0]) {
    line(147, y(tick), 961, y(tick), grid, 2, [5, 7])
    text(num(tick), 128, y(tick) + 8, 24, muted, 500, 118, 'right')
  }
  for (const level of levels)
    line(
      147,
      y(level),
      agencyPair(display) ? 554 : 961,
      y(level),
      limit,
      3,
      [12, 9],
    )

  if (display.monitoring && secondary && !multiple) {
    for (const [index, group] of series.entries()) {
      group.points.forEach((p, i) => {
        const prev = group.points[i - 1]
        if (
          prev?.value == null ||
          p.value == null ||
          position(p) - position(prev) !== 1
        )
          return
        line(
          x(prev),
          y(prev.value),
          x(p),
          y(p.value),
          index ? palette.second : palette.first,
          4,
          index ? [12, 8] : [],
        )
      })
    }
  } else if (!secondary && primary.study.mode !== 'spot' && !multiple) {
    points.forEach((p, i) => {
      const prev = points[i - 1]
      if (
        prev?.value == null ||
        p.value == null ||
        position(p) - position(prev) !== 1
      )
        return
      segment(x(prev), y(prev.value), x(p), y(p.value))
    })
  }
  const marks = []
  for (const [index, group] of series.entries()) {
    for (const p of group.points) {
      const level = p.value ?? p.limit
      if (level === null) continue
      const active = secondary ? p.day === selected.day : p === selected
      const radius = active ? 13 : points.length > 40 ? 5 : 10
      if (labs.length && !secondary)
        text(
          p.raw,
          x(p),
          y(level) - 25,
          28,
          palette.readings[verdict(display, p).tone],
          600,
          210,
          'center',
        )
      const mark = readingMark(display, p)
      marks.push(mark)
      drawMark(
        ctx,
        markShape(mark),
        x(p),
        y(level),
        radius,
        color('--reading-' + mark.tone),
        palette.paper,
        active,
        index ? palette.second : undefined,
      )
    }
  }
  drawMarkKey(
    ctx,
    marks,
    levels.length === 2,
    points.some((p) => p.value === reference?.value),
    1074,
    palette.paper,
    muted,
  )
  const ticks =
    labs.length || (rounds.length > 0 && rounds.length <= 4)
      ? primary.points
      : start === end
        ? [first]
        : single && timed && secondary
          ? [first, last]
          : !multiple && (!secondary || display.monitoring) && end - start <= 6
            ? primary.points
            : display.monitoring &&
                x(selected) - x(first) >= 128 &&
                x(last) - x(selected) >= 128
              ? [first, selected, last]
              : [first, last]
  for (const p of ticks) {
    text(
      labs.length
        ? labName(p)
        : rounds.length
          ? rounds[position(p)].label
          : single && timed
            ? p.time
            : short(p.day),
      x(p),
      1029,
      26,
      ink,
      520,
      labs.length ? 220 : rounds.length ? 190 : 125,
      'center',
    )
  }
}

function qualifier(
  { selected, reference }: Display,
  result: ReturnType<typeof verdict>,
) {
  if (result.disputed) return result.title
  if (selected.limit !== null)
    return result.title + ' · Valor exacto desconocido'
  if (result.tone === 'above' && reference && selected.value !== null) {
    const factor = exceedance(selected.value, reference.value)
    if (factor === '> 1') return result.title
    return factor + '× el límite de ' + reference.use
  }
  return result.tone === 'neutral' ? method(selected) : result.title
}

function method(p: Reading) {
  return p.method === 'Sin informar' ? 'Método sin informar' : p.method
}

function partialMaximum(p: Reading) {
  return p.sample?.replace('Máximo hasta', 'Máximo parcial hasta')
}

interface Labels {
  area: string
  parameter: string
  norm: string
}

export async function measurementImage(display: Display, labels: Labels) {
  const { primary, secondary, selected, reference, unit } = display
  const { area, parameter, norm } = labels
  const { canvas, ctx, header, finish } = await shareFrame()
  const draw = painter(ctx)
  const { text } = draw
  const { paper, ink, muted, first, second, limit, readings } = draw.palette
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const maxima = primary.study.mode === 'max'
  const preliminary = selected.preliminary || reference?.preliminary
  const labs = primary.study.mode === 'labs'
  const partial =
    maxima && primary.points.find((p) => p.sample?.includes('hasta'))
  const differentSites = secondary && secondary.site !== primary.site
  const title =
    display.monitoring && differentSites
      ? 'Cuenca del Mapocho'
      : differentSites
        ? 'Comparación de puntos'
        : primary.label
  const time = selected.time
    ? selected.time + ' h'
    : selected.slot
      ? selected.slot + ' · Sin hora'
      : 'Hora sin informar'
  const stamp = [
    area,
    date(selected.day),
    !secondary && !maxima && time,
  ].filter(Boolean)
  header(
    display.monitoring
      ? 'Plan filtrado de Anglo'
      : preliminary
        ? 'Preliminar'
        : secondary
          ? 'Comparación'
          : 'Mediciones',
  )
  text(stamp.join('   /   ').toUpperCase(), 64, 209, 30, first, 650)
  text(title, 64, 305, 88, ink, 700, 952, 'left', condensed)
  text(
    parameter + '  ·  ' + (unit || 'Sin unidad'),
    64,
    364,
    39,
    ink,
    550,
    display.monitoring ? 505 : 952,
  )
  if (display.monitoring)
    text(
      agencyPair(display)
        ? 'Mediciones del CEA y la DGA'
        : 'Mediciones del CEA',
      1016,
      364,
      30,
      muted,
      550,
      425,
      'right',
    )

  const sourceOf = (p: Reading) =>
    p.study === 'sma' ? 'CEA · ' + p.source : p.source
  const sources: string[] = []
  if (secondary) {
    for (const [index, series] of [primary, secondary].entries()) {
      const x = 64 + 494 * index
      const day = series.points.filter((p) => p.day === selected.day)
      const name = agencyPair(display)
        ? series.study.id !== 'sma'
          ? 'DGA · ' + agencyColumn(selected.parameter)
          : 'CEA · ' + parameterName(selected.parameter)
        : differentSites
          ? series.label
          : series.study.title
      const color = index ? second : first
      draw.mark(x + 12, 430, 11, !!index)
      text(name, x + 38, 441, 33, color, 650, 418)
      if (day.length <= 5) {
        const compact = day.length > 2
        day.forEach((p, i) => {
          const stamp = labs ? labName(p) : p.time || 'Hora sin informar'
          text(
            pretty(p),
            x,
            compact ? 478 + 30 * i : 512 + 54 * i,
            compact ? 30 : 46,
            readings[verdict(display, p).tone],
            700,
            458,
            'left',
            condensed,
            stamp + '  ·  ',
          )
        })
      } else {
        text(day.length + ' tomas independientes', x, 509, 31, ink, 600, 458)
        const times = day.map((p) => p.time).filter(Boolean)
        if (times.length)
          text(
            times[0] + ' – ' + times.at(-1) + ' h',
            x,
            562,
            34,
            ink,
            550,
            458,
          )
      }
      const methods = unique(day.map(method))
      if ((display.monitoring || agencyPair(display)) && day.length === 1) {
        const status = verdict(display, day[0])
        text(status.title, x, 571, 29, readings[status.tone], 600, 458)
      }
      text(methods.join(' / '), x, 631, 26, muted, 510, 458)
      sources.push(...day.map(sourceOf))
    }
  } else {
    const study =
      partial === selected
        ? primary.study.short + ' · ' + partialMaximum(selected)
        : primary.study.title
    text(labs ? selected.sample! : study, 64, 442, 33, first, 640)
    const result = verdict(display)
    text(
      pretty(selected),
      64,
      563,
      125,
      readings[result.tone],
      700,
      952,
      'left',
      condensed,
    )
    text(
      qualifier(display, result),
      64,
      619,
      34,
      result.tone === 'above' ? readings.above : ink,
      590,
    )
    sources.push(sourceOf(selected))
    if (!maxima && !reference?.preliminary && selected.sample)
      sources.push(
        selected.study === 'sma'
          ? 'Muestra ' + selected.sample
          : selected.sample,
      )
  }

  chart(display, draw)
  text(norm, 64, 1117, 30, reference ? limit : muted, 590)
  const bounds = [...primary.points, ...(secondary?.points ?? [])].filter(
    (p) => p.limit !== null,
  )
  if (bounds.length) {
    const gt = bounds.some((p) => p.raw.startsWith('>'))
    const lt = bounds.some((p) => !p.raw.startsWith('>'))
    text(
      gt && lt
        ? '«<» y «>» indican cotas, no valores exactos.'
        : gt
          ? '«>» indica un valor mayor que la cota marcada.'
          : '«<» indica un valor menor que la cota marcada.',
      64,
      1160,
      28,
      muted,
      500,
      908,
    )
  } else if (agencyPair(display)) {
    const difference = measurementDifference(display)
    text(
      difference
        ? 'Diferencia de ' + difference + ' · Dos métodos y muestras distintas'
        : 'La columna «' +
            agencyColumn(selected.parameter) +
            '» de la DGA no especifica la fracción.',
      64,
      1160,
      27,
      muted,
    )
  } else if (maxima) {
    const days = primary.points.map((p) => dayNumber(p.day))
    const missing = days.at(-1)! - days[0] + 1 - days.length
    const gaps = missing === 1 ? '1 día sin cifra' : missing + ' días sin cifra'
    const note =
      partial && partial !== selected
        ? short(partial.day) + ' · ' + partialMaximum(partial)
        : 'Máximos diarios'
    text(missing > 0 ? note + ' · ' + gaps : note, 64, 1160, 28, muted)
  } else {
    const note = labs
      ? 'Resultados por laboratorio · Sin hora informada'
      : secondary
        ? 'Muestras independientes'
        : primary.study.id === 'siss'
          ? 'Lecturas puntuales'
          : 'Muestras puntuales'
    const local = selected.time && (!secondary || differentSites)
    text(local ? note + ' · Hora de Chile' : note, 64, 1160, 28, muted)
  }
  const context = display.monitoring
    ? 'Lugares según planilla filtrada 544889 · Fila 70'
    : secondary
      ? differentSites
        ? primary.study.title
        : 'Hora de Chile'
      : [selected.dateLabel, date(selected.published)].filter(Boolean).join(' ')
  text(context, 64, 1199, 28, muted)
  return finish(unique(sources).join(' · '))
}
