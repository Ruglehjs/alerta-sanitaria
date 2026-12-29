import { markKey, markShape, type Mark } from '@/readingMarks'

export function drawMark(
  ctx: CanvasRenderingContext2D,
  shape: ReturnType<typeof markShape>,
  x: number,
  y: number,
  r: number,
  color: string,
  paper: string,
  selected = false,
  second?: string,
) {
  ctx.save()
  if (selected) {
    ctx.beginPath()
    ctx.arc(x, y, r + 10, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.globalAlpha = 0.22
    ctx.fill()
    ctx.globalAlpha = 1
  }
  if (second) {
    ctx.beginPath()
    ctx.arc(x, y, r + 7, 0, Math.PI * 2)
    ctx.setLineDash([8, 5])
    ctx.lineWidth = 3
    ctx.strokeStyle = second
    ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.beginPath()
  if (shape === 'diamond') {
    ctx.moveTo(x, y - r * 1.2)
    ctx.lineTo(x + r * 1.2, y)
    ctx.lineTo(x, y + r * 1.2)
    ctx.lineTo(x - r * 1.2, y)
    ctx.closePath()
  } else if (shape === 'down' || shape === 'up') {
    const d = shape === 'down' ? r : -r
    ctx.moveTo(x - r, y - d * 0.72)
    ctx.lineTo(x + r, y - d * 0.72)
    ctx.lineTo(x, y + d)
    ctx.closePath()
  } else ctx.arc(x, y, r, 0, 2 * Math.PI)
  const hollow = shape === 'open' || shape === 'down' || shape === 'up'
  ctx.fillStyle = hollow ? paper : color
  ctx.fill()
  ctx.lineWidth = hollow ? 3 : 2
  ctx.strokeStyle = hollow ? color : paper
  ctx.stroke()
  ctx.restore()
}

export function drawMarkKey(
  ctx: CanvasRenderingContext2D,
  marks: Mark[],
  range: boolean,
  atLimit: boolean,
  y: number,
  paper: string,
  ink: string,
) {
  const entries = markKey(marks, range, atLimit)
  const style = getComputedStyle(document.documentElement)
  ctx.save()
  ctx.font = '550 30px "IBM Plex Sans", sans-serif'
  ctx.textAlign = 'left'
  ctx.letterSpacing = '0px'
  const width = 952 / Math.max(entries.length, 1)
  for (const [index, { tone, text }] of entries.entries()) {
    const x = 64 + index * width
    const paint = style.getPropertyValue('--reading-' + tone).trim()
    drawMark(
      ctx,
      markShape({ tone }),
      x + 12,
      y - 10,
      10,
      paint,
      paper,
    )
    ctx.fillStyle = tone === 'high' ? paint : ink
    ctx.fillText(text, x + 38, y, width - 48)
  }
  ctx.restore()
}
