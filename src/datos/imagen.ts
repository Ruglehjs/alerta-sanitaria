import { shareFrame } from '@/share/frame'
import { drawFigure } from './graficos'
import { countsExceedances, posterFor, type Poster } from './lamina'
import { left, width, right, type Painter } from './lienzo'
import type { Insight } from './model'
import { drawSymbol } from './simbolos'

// Curvas del marco editorial de las publicaciones, fuera del área de datos.
function background({ ctx, colors, box }: Painter) {
  box(0, 0, 1080, 1350, colors.bg)
  ctx.save()
  ctx.scale(1, 0.62)
  const shade = ctx.createRadialGradient(1020, -50, 0, 1020, -50, 620)
  shade.addColorStop(0, colors.accent)
  shade.addColorStop(1, colors.bg)
  ctx.globalAlpha = 0.065
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1080, 640)
  ctx.globalAlpha = 0.13
  ctx.strokeStyle = shade
  ctx.lineWidth = 1.8
  for (let i = 0; i < 34; i++) {
    ctx.beginPath()
    ctx.moveTo(488 + 11 * i, -10)
    ctx.bezierCurveTo(790 + 7 * i, 158, 400 + 14 * i, 234, 738 + 7 * i, 400)
    ctx.bezierCurveTo(1076, 566, 814 + 10 * i, 600, 1055 + 7 * i, 774)
    ctx.stroke()
  }
  ctx.restore()
}

function mainNumber(p: Painter, poster: Poster, item: Insight) {
  const { ctx, text, paragraph, colors: c } = p
  const { motif, caption } = poster
  if (!caption) return
  const value = poster.metric ?? item.metric
  const color = countsExceedances(item) ? c.above : c.accent
  if (!motif) {
    // Las barras de cuatro canales y los relojes necesitan más altura.
    const span = poster.figure.kind === 'clocks' ? 390 : 342
    text(value, left - 2, 500, 148, span, { heading: true, color })
    paragraph(caption, left + span + 34, 502, 51, width - span - 34, {
      weight: 620,
    })
    return
  }
  text(value, left - 2, 495, 156, 690, { heading: true, color })
  paragraph(caption, left, 627, 48, 703, { weight: 600 })
  ctx.save()
  ctx.translate(right - 236, 431)
  ctx.scale(236 / 240, 236 / 240)
  drawSymbol(ctx, motif, c)
  ctx.restore()
}

export async function insightImage(item: Insight, path: string) {
  const poster = posterFor(item)
  if (!poster) throw Error('La ficha no tiene una lámina disponible')
  const { p, header, finish } = await shareFrame()
  const { text, lines, paragraph, colors: c, box } = p
  background(p)
  header(poster.tag)
  lines(poster.title, left - 2, 235, 103, width, { heading: true })
  text(
    poster.locationLine ?? item.place + ' · ' + item.date,
    left,
    374,
    42,
    width,
    { weight: 550 },
  )

  mainNumber(p, poster, item)
  drawFigure(p, poster.figure)

  box(left, 1071, width, 2, c.rule)
  paragraph(poster.note, left, 1150, 45, width, { weight: 530 })
  // El enlace conserva la URL completa. La lámina identifica el hallazgo
  // por su título, lugar, fecha y, si se abrió, la vista de respaldo.
  const view = new URL(path, location.origin).searchParams.get('vista')
  const label =
    view === 'tabla' ? 'Tabla de datos' : view === 'fuentes' ? 'Fuentes' : ''
  return finish(poster.source, { label })
}
