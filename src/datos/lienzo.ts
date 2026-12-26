// Medidas del PNG 4:5. Las coordenadas del texto indican el centro vertical.
export const left = 62
export const width = 1080 - 2 * left
export const right = left + width
export const center = 540
export const sans = '"IBM Plex Sans", sans-serif'
export const display = '"Barlow Condensed", sans-serif'

type Style = {
  color?: string
  heading?: boolean
  align?: 'left' | 'center' | 'right'
  weight?: number
  tracking?: number
}

export function painter(ctx: CanvasRenderingContext2D) {
  const theme = getComputedStyle(document.documentElement)
  const token = (name: string) => theme.getPropertyValue('--' + name).trim()
  const colors = {
    bg: token('paper'),
    ink: token('ink'),
    accent: token('highlight'),
    onAccent: token('on-highlight'),
    muted: token('quiet'),
    track: token('lift'),
    rule: token('share-rule'),
    below: token('reading-ok'),
    above: token('reading-high'),
    water: token('atlas-water'),
  }
  function font(size: number, { heading, weight, tracking }: Style) {
    ctx.font =
      (weight ?? (heading ? 700 : 550)) +
      ' ' +
      size +
      'px ' +
      (heading ? display : sans)
    ctx.letterSpacing = size * (tracking ?? (heading ? -0.022 : -0.023)) + 'px'
  }
  const measure = (value: string) => ctx.measureText(value).width

  // Reducir el cuerpo, sin deformar cifras, aunque falte la fuente local.
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    max: number,
    style: Style = {},
  ) {
    font(size, style)
    const w = measure(value)
    if (w > max) font(Math.floor((size * max) / w), style)
    ctx.fillStyle = style.color ?? colors.ink
    ctx.textAlign = style.align ?? 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(value, x, y)
  }

  function lines(
    values: string[],
    x: number,
    y: number,
    size: number,
    max: number,
    style: Style = {},
  ) {
    font(size, style)
    const longest = Math.max(...values.map(measure))
    const fitted = Math.min(size, Math.floor((size * max) / longest))
    const step = fitted * (style.heading ? 1 : 1.18)
    values.forEach((value, i) =>
      text(
        value,
        x,
        y + (i - (values.length - 1) / 2) * step,
        fitted,
        max,
        style,
      ),
    )
  }

  // Equilibrar frases cortas sin partir una cifra y su unidad.
  function paragraph(
    value: string,
    x: number,
    y: number,
    size: number,
    max: number,
    style: Style = {},
  ) {
    const words = value
      .replace(/(\d) (?=mg\/L|%|h |min\b)/g, '$1\u00A0')
      .split(' ')
    font(size, style)
    if (measure(value) <= max) return text(value, x, y, size, max, style)
    let best = [value]
    let length = Infinity
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const longest = Math.max(...pair.map(measure))
      if (longest < length) {
        best = pair
        length = longest
      }
    }
    lines(best, x, y, size, max, style)
  }

  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    radius = 0,
  ) {
    ctx.fillStyle = fill
    if (!radius) return ctx.fillRect(x, y, w, h)
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, radius)
    ctx.fill()
  }
  function segment(
    x: number,
    y: number,
    endX: number,
    endY: number,
    fill: string,
    weight = 3,
    dashed = false,
  ) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.strokeStyle = fill
    ctx.lineWidth = weight
    if (dashed) ctx.setLineDash([12, 9])
    ctx.stroke()
    if (dashed) ctx.setLineDash([])
  }
  function circle(x: number, y: number, radius: number, fill: string) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
  }
  return { ctx, colors, text, lines, paragraph, box, segment, circle }
}
export type Painter = ReturnType<typeof painter>
