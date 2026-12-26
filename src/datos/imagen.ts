import type { Insight } from './model'

const sans = '"IBM Plex Sans", sans-serif'
const display = '"Barlow Condensed", sans-serif'

export async function insightImage(item: Insight, path: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw Error('Lienzo no disponible')
  const ctx = context
  const style = getComputedStyle(document.documentElement)
  const color = (token: string) => style.getPropertyValue('--' + token).trim()
  const ink = color('share-ink')
  const accent = color('highlight')
  const muted = color('share-muted')
  const bg = color('share-bg')
  const rule = color('share-rule')
  const left = 60,
    width = 960
  await Promise.all([
    document.fonts.load('700 72px ' + display),
    document.fonts.load('500 36px ' + sans),
  ])
  ctx.textBaseline = 'top'
  function rect(x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  function text(
    value: string,
    y: number,
    font: string,
    fill = ink,
    w = width,
    right = false,
  ) {
    ctx.fillStyle = fill
    ctx.font = font
    ctx.textAlign = right ? 'right' : 'left'
    ctx.fillText(value, right ? left + width : left, y, w)
  }
  function block(
    value: string,
    top: number,
    height: number,
    maxSize: number,
    heading = false,
    fill = ink,
  ) {
    for (let size = maxSize; size >= 22; size--) {
      const font =
        (heading ? '700 ' : '500 ') + size + 'px ' + (heading ? display : sans)
      ctx.font = font
      const lines = ['']
      for (const word of value.split(' ')) {
        const i = lines.length - 1
        const line = lines[i] ? lines[i] + ' ' + word : word
        if (ctx.measureText(line).width <= width) lines[i] = line
        else lines.push(word)
      }
      const step = size * (heading ? 1.03 : 1.24)
      if (lines.length * step > height) continue
      lines.forEach((line, i) => text(line, top + i * step, font, fill))
      return
    }
    throw Error('Texto demasiado largo para la imagen')
  }
  function marker(x: number, y: number, h: number) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y + h)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.setLineDash([6, 5])
    ctx.stroke()
    ctx.setLineDash([])
  }
  rect(0, 0, 1080, 1350, bg)
  text('ALERTA SANITARIA', 43, '700 46px ' + display)
  text('DATOS IMPORTANTES', 52, '650 29px ' + sans, accent, 520, true)
  rect(left, 109, width, 2, rule)
  text(item.place + '   ·   ' + item.date, 134, '600 31px ' + sans, muted)
  block(item.title, 194, 161, 72, true)
  block(item.summary, 368, 188, 35)
  rect(left, 576, width, 2, rule)
  text(item.metric, 598, '700 100px ' + display, accent)
  text(item.caption, 710, '600 35px ' + sans)
  const { chart } = item
  const chartY = 780
  let start = chartY
  if (chart.kind === 'count') {
    const cols = chart.total === 75 ? 15 : chart.total
    const rows = Math.ceil(chart.total / cols)
    for (let i = 0; i < chart.total; i++) {
      rect(
        left + ((i % cols) * width) / cols,
        chartY + (Math.floor(i / cols) * 48) / rows,
        width / cols - 6,
        48 / rows - 3,
        i < chart.marked ? accent : rule,
      )
    }
    start += 65
  }
  if (chart.kind === 'deadline') {
    const cutoff = (width * chart.limit) / chart.elapsed
    rect(left, chartY, width, 18, accent)
    rect(left, chartY, cutoff, 18, muted)
    rect(left + cutoff - 5, chartY - 6, 10, 34, bg)
    marker(left + cutoff, chartY - 8, 34)
    start += 36
  }
  if (chart.kind === 'bars' && chart.limit) {
    text(chart.limit.label, start, '600 27px ' + sans, muted)
    start += 38
  }
  const step = (1045 - start) / chart.rows.length
  chart.rows.forEach(([label, value], i) => {
    const y = start + i * step
    const narrative = chart.kind === 'sequence'
    const bars = chart.kind === 'bars'
    const rowY = y + (step - (bars ? 45 : 36)) / 2
    text(label, rowY, '500 30px ' + sans, muted, narrative ? 188 : 478)
    text(value, rowY, '650 31px ' + sans, ink, narrative ? 747 : 462, true)
    if (bars) {
      const max = Math.max(
        ...chart.rows.map((row) => row[2]),
        chart.limit?.value ?? 0,
      )
      const barY = y + step - 12
      rect(left, barY, width, 8, rule)
      rect(left, barY, (width * chart.rows[i][2]) / max, 8, accent)
      if (chart.limit)
        marker(left + (width * chart.limit.value) / max, barY - 7, 23)
    } else if (i < chart.rows.length - 1)
      rect(left, y + step - 2, width, 2, rule)
  })
  text(item.status, 1065, '650 30px ' + sans, accent)
  block(item.scope, 1112, 126, 32)
  rect(left, 1250, width, 2, rule)
  text(
    item.sources[0].title + '  ·  Revisión del 26 dic 2026',
    1268,
    '550 25px ' + sans,
    muted,
  )
  text('alertasanitaria.cl' + path, 1305, '500 23px ' + sans, muted)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error('No se pudo crear la imagen')),
      'image/png',
    ),
  )
}
