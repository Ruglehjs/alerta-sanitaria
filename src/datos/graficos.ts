import { limitStatus, type Figure } from './lamina'
import { center, left, right, width, type Painter } from './lienzo'
import type { Row } from './model'

const middle = { align: 'center' } as const
const key = { ...middle, heading: true }
const top = 710
const height = 343

function limitKey(p: Painter, label: string, y: number) {
  const { segment, text, colors: c } = p
  segment(left, y, left + 80, y, c.ink, 5, true)
  text(label, left + 98, y, 42, width - 98, { weight: 600 })
}

function bars(p: Painter, chart: Extract<Figure, { kind: 'bars' }>) {
  const { box, text, segment, colors: c } = p
  const { rows, limit } = chart
  const four = rows.length === 4
  const start = four ? 594 : top
  // El límite de sulfato cae entre los nombres y las cifras. Se deja
  // espacio al final de la escala para no cruzar el texto con la línea.
  const max = Math.max(
    ...rows.map((r) => r[2]),
    (limit?.value ?? 0) * (four ? 1.6 : 1),
  )
  const space = (top + height - start - (limit ? 66 : 0)) / rows.length
  const thickness = Math.min(48, space * 0.32)
  rows.forEach(([label, value, amount], i) => {
    const y = start + (i + 0.5) * space
    const color = !limit
      ? c.accent
      : amount < limit.value
        ? c.below
        : amount > limit.value
          ? c.above
          : c.ink
    const baseline = y - thickness / 2 - 4
    text(label, left, baseline, 42, four ? 565 : 640, { weight: 540 })
    text(value, right - (limit && !four ? 24 : 0), baseline, 44, 298, {
      align: 'right',
      weight: 690,
      color: limit ? color : c.ink,
    })
    const trackY = y + 11
    box(left, trackY, width, thickness, c.track, 5)
    box(left, trackY, (width * amount) / max, thickness, color, 5)
  })
  if (limit) {
    const x = left + (width * limit.value) / max
    const first = start + 0.5 * space + 3
    const last = start + (rows.length - 0.5) * space + thickness + 19
    segment(x, first, x, last, c.bg, 11)
    segment(x, first, x, last, c.ink, 5, true)
    limitKey(p, limit.label, top + height - 24)
  }
}

// El río es simbólico. La posición del marcador identifica un punto de
// muestreo común, no representa su ubicación geográfica ni las magnitudes.
function river(p: Painter, point: string) {
  const { ctx, colors: c, text } = p
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 412, 1080, 268)
  ctx.clip()
  const flow = new Path2D(
    'M-80 605 C130 612 159 474 369 529 S623 671 827 541 S1058 508 1160 482',
  )
  ctx.strokeStyle = c.water
  ctx.lineWidth = 2.4
  ctx.globalAlpha = 0.29
  for (const sign of [-1, 1])
    for (let i = 1; i < 7; i++) {
      ctx.save()
      ctx.translate(0, sign * (48 + i * 11))
      ctx.stroke(flow)
      ctx.restore()
    }
  ctx.lineWidth = 85
  ctx.stroke(flow)
  ctx.globalAlpha = 1
  ctx.lineWidth = 68
  ctx.stroke(flow)
  ctx.strokeStyle = c.bg
  ctx.globalAlpha = 0.67
  ctx.lineCap = 'round'
  ctx.lineWidth = 5
  ctx.stroke(
    new Path2D(
      'M-5 586 Q62 583 141 541 M125 572 Q177 544 224 542 M255 500 Q328 491 411 524 M337 539 L403 560 M662 597 Q735 592 794 548 M704 550 L740 538 M881 496 Q938 475 1005 483',
    ),
  )
  ctx.globalAlpha = 1
  const pin = new Path2D(
    'M540 590C516 562 462 517 462 478A78 78 0 0 1 618 478C618 517 564 562 540 590Z',
  )
  ctx.translate(0, 24)
  ctx.fillStyle = c.accent
  ctx.fill(pin)
  ctx.lineWidth = 10
  ctx.stroke(pin)
  ctx.restore()
  text(point, center, 502, 72, 122, { ...key, color: c.onAccent })
}

function labs(p: Painter, chart: Extract<Figure, { kind: 'labs' }>) {
  const { colors: c, text, segment } = p
  river(p, chart.point)
  segment(center, 686, center, 945, c.rule, 3)
  chart.rows.forEach(([name, value, amount], i) => {
    const x = left + width * (i ? 0.75 : 0.25)
    const status = limitStatus(amount, chart.limit.value)
    const color =
      amount > chart.limit.value
        ? c.above
        : amount < chart.limit.value
          ? c.below
          : c.ink
    text(name, x, 716, 49, 410, { ...middle, weight: 700 })
    text(value, x, 820, 103, 428, { ...key, color })
    text(status, x, 913, 45, 429, { ...middle, weight: 600, color })
  })
  limitKey(p, chart.limit.label, 1002)
}

function oxygen(p: Painter, chart: Extract<Figure, { kind: 'oxygen' }>) {
  const { colors: c, text, segment } = p
  const [act, saturation, sheet] = chart.rows
  const a = left + width / 4,
    b = right - width / 4
  segment(center, 734, center, 1019, c.rule, 3)
  text(act[0], a, 763, 43, 464, { ...middle, weight: 620 })
  text(act[1], a, 869, 104, 435, key)
  text(saturation[1] + ' de saturación', a, 975, 41, 446, middle)
  text('Planilla de ' + chart.station, b, 763, 43, 452, {
    ...middle,
    weight: 620,
  })
  text(sheet[1], b, 864, 86, 420, { ...key, color: c.muted })
  text('En revisión', b, 966, 53, 427, {
    ...middle,
    color: c.accent,
    weight: 670,
  })
}

function deadline(p: Painter, chart: Extract<Figure, { kind: 'deadline' }>) {
  const { box, text, segment, colors: c } = p
  const cut = left + (width * chart.limit) / chart.elapsed
  const y = top + 36
  box(left, y, cut - left, 92, c.ink, 8)
  box(cut, y, right - cut, 92, c.accent, 8)
  segment(cut, y - 18, cut, y + 110, c.bg, 13)
  segment(cut, y - 18, cut, y + 110, c.ink, 5, true)
  text(
    chart.limit / 60 + ' h de plazo',
    (left + cut) / 2,
    y + 44,
    49,
    cut - left - 30,
    { ...middle, color: c.bg, weight: 650 },
  )
  text('Fuera de plazo', (right + cut) / 2, y + 44, 49, right - cut - 30, {
    ...middle,
    color: c.onAccent,
    weight: 650,
  })
  const anchors = [left, cut, right]
  chart.rows.forEach(([, value], i) => {
    const align = (['left', 'center', 'right'] as const)[i]
    text(['Inicio', 'Vencimiento', 'Aviso'][i], anchors[i], y + 166, 41, 305, {
      align,
      color: c.muted,
    })
    text(value, anchors[i], y + 234, 56, 305, { align, heading: true })
  })
}

// Los relojes marcan las horas declaradas. Los demás hitos tienen orden,
// pero no se presentan como intervalos de duración proporcional.
function clock(p: Painter, x: number, y: number, time: string) {
  const { circle, segment, colors: c } = p
  p.ctx.save()
  p.ctx.translate(x, y)
  p.ctx.scale(1.55, 1.55)
  p.ctx.translate(-x, -y)
  const [hour, minute] = time.split(':').map(Number)
  circle(x, y, 69, c.ink)
  circle(x, y, 61, c.bg)
  const hand = (
    fraction: number,
    from: number,
    to: number,
    color: string,
    thickness: number,
  ) => {
    const angle = 2 * Math.PI * fraction
    const dx = Math.sin(angle),
      dy = -Math.cos(angle)
    segment(
      x + from * dx,
      y + from * dy,
      x + to * dx,
      y + to * dy,
      color,
      thickness,
    )
  }
  for (let i = 0; i < 12; i++) hand(i / 12, 47, 55, c.muted, 4)
  hand((hour + minute / 60) / 12, 0, 33, c.ink, 10)
  hand(minute / 60, 0, 48, c.accent, 7)
  circle(x, y, 8, c.accent)
  p.ctx.restore()
}

function steps(p: Painter, rows: Row[], clocks: boolean) {
  const { colors: c, text, paragraph, segment, box } = p
  const step = width / rows.length
  const y = top + (clocks ? 30 : 116)
  rows.forEach(([date, label], i) => {
    const x = left + (i + 0.5) * step
    if (clocks) {
      clock(p, x, y, date)
      text(date, x, y + 164, 78, step - 16, { ...key, color: c.accent })
    } else {
      box(x - 123, y - 72, 246, 148, c.accent, 13)
      box(x - 116, y - 34, 232, 103, c.bg, 7)
      for (const pin of [x - 70, x + 70]) {
        box(pin - 14, y - 93, 28, 47, c.bg, 10)
        box(pin - 8, y - 89, 16, 38, c.ink, 7)
      }
      if (i) {
        const mid = x - step / 2
        segment(mid - 9, y - 18, mid + 9, y + 2, c.ink, 6)
        segment(mid + 9, y - 2, mid - 9, y + 18, c.ink, 6)
      }
      text(date, x, y + 15, 64, 207, key)
    }
    paragraph(label, x, y + (clocks ? 241 : 145), 41, step - 22, middle)
  })
}

function changes(p: Painter, chart: Extract<Figure, { kind: 'changes' }>) {
  const { ctx, text, colors: c } = p
  const { up, total } = chart
  const arrow = new Path2D('M0 -45 36 -7H16V44H-16V-7H-36Z')
  for (const [i, n] of [up, total - up].entries()) {
    const many = n > 8
    const cols = many ? Math.ceil(n / 2) : n
    const w = up > 8 ? 72 : 116
    const x = up > 8 ? (i ? 859 : 356) : left + width * (i ? 0.75 : 0.25)
    const color = i ? c.ink : c.accent
    for (let j = 0; j < n; j++) {
      ctx.save()
      ctx.translate(
        x + ((j % cols) - (cols - 1) / 2) * w,
        top + (many ? 54 + Math.floor(j / cols) * 93 : 101),
      )
      const scale = w / 88
      ctx.scale(scale, i ? -scale : scale)
      ctx.fillStyle = color
      ctx.fill(arrow)
      ctx.restore()
    }
    const [direction, name] = chart.rows[i]
    text(direction, x, top + 230, 56, 283, { ...key, color })
    text(name, x, top + 291, 42, i && up > 8 ? 312 : 480, middle)
  }
}

function samples(p: Painter, total: number, rows: Row[]) {
  const { ctx, colors: c, text } = p
  const grouped = total === 75
  const drop = new Path2D(
    'M0 -22C-6 -12 -16 -3 -16 5A16 16 0 1 0 16 5C16 -3 6 -12 0 -22Z',
  )
  for (let i = 0; i < total; i++) {
    const line = Math.floor(i / (grouped ? 15 : 10))
    const x = grouped
      ? right - 16 - (14 - (i % 15)) * 42
      : center + ((i % 10) - (line ? 4 : 4.5)) * 88
    const y = grouped
      ? top + 11 + line * 48 + Math.max(0, line - 2) * 27
      : top + 49 + line * 93
    ctx.save()
    ctx.translate(x, y)
    const scale = grouped ? 0.88 : 1.62
    ctx.scale(scale, scale)
    ctx.fillStyle = c.above
    ctx.fill(drop)
    ctx.restore()
  }
  if (grouped) {
    const names = rows.map(([label]) => label.split(' · ')[0])
    const y = top + 11
    text(names[0], left, y + 27, 41, 312)
    text('3 puntos', left, y + 77, 38, 312, { color: c.muted })
    text(names[1], left, y + 171, 41, 312)
    text(names[2], left, y + 246, 41, 312)
    text('Una gota por toma · Una fila por punto', left, top + 320, 41, width, {
      weight: 540,
    })
  } else {
    rows.forEach(([name, value], i) => {
      const x = left + width * (i ? 0.75 : 0.25)
      text(name, x, top + 228, 42, 425, { ...middle, color: c.muted })
      text(value, x, top + 288, 62, 424, { ...key, color: i ? c.ink : c.above })
    })
  }
}

export function drawFigure(p: Painter, chart: Figure) {
  const { text, box, segment, colors: c } = p
  switch (chart.kind) {
    case 'deadline':
      return deadline(p, chart)
    case 'bars':
      return bars(p, chart)
    case 'labs':
      return labs(p, chart)
    case 'oxygen':
      return oxygen(p, chart)
    case 'clocks':
    case 'steps':
      return steps(p, chart.rows, chart.kind === 'clocks')
    case 'samples':
      return samples(p, chart.total, chart.rows)
    case 'changes':
      return changes(p, chart)
    case 'months':
      chart.rows.forEach(([label, value, count], i) => {
        const y = top + 62 + i * 106
        if (i) segment(left, y - 53, right, y - 53, c.rule, 2)
        text(label, left, y, 41, 333)
        text(value, right, y, 43, 173, { align: 'right', weight: 670 })
        for (let j = 0; j < count; j++) {
          const x = left + 346 + j * 59
          box(x, y - 24, 48, 50, c.accent, 6)
          segment(x, y - 7, x + 48, y - 7, c.bg, 5)
          for (const k of [12, 36])
            segment(x + k, y - 31, x + k, y - 18, c.ink, 6)
        }
      })
      break
    case 'pair':
      chart.rows.forEach(([label, value], i) => {
        const x = center + (i ? 262 : -262)
        text(label, x, top + 94, 43, 419, middle)
        const highlight = i && chart.join !== '+' && chart.join !== '≠'
        text(value, x, top + 200, 99, 423, {
          ...key,
          color: highlight ? c.accent : c.ink,
        })
      })
      text(chart.join, center, top + 200, 81, 85, { ...middle, color: c.muted })
  }
}
