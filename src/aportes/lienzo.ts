// Gráficos compartidos en formato vertical. Los colores se leen al abrir Compartir.
export async function chartCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw Error('No se pudo preparar el gráfico')
  const ctx = context
  await document.fonts.ready
  const style = getComputedStyle(document.documentElement)
  const color = (key: string) => style.getPropertyValue('--' + key).trim()
  const first = color('highlight'),
    second = color('chart-second')
  const ink = color('ink'),
    muted = color('quiet'),
    grid = color('chart-grid')
  ctx.fillStyle = color('chart-bg')
  ctx.fillRect(0, 0, 1080, 1350)
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    tint = ink,
    width = 952,
    headline = false,
  ) => {
    ctx.fillStyle = tint
    ctx.font =
      (headline ? '700 ' : '550 ') +
      size +
      'px ' +
      (headline ? '"Barlow Condensed"' : '"IBM Plex Sans"') +
      ', sans-serif'
    ctx.fillText(s, x, y, width)
  }
  const line = (
    x: number,
    y: number,
    x2: number,
    y2: number,
    tint = grid,
    dashed = false,
  ) => {
    ctx.beginPath()
    ctx.setLineDash(dashed ? (Math.abs(y2 - y) < 28 ? [5, 3] : [13, 10]) : [])
    ctx.lineWidth = 2
    ctx.strokeStyle = tint
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    ctx.setLineDash([])
  }
  const png = () =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error('Sin imagen'))),
        'image/png',
      ),
    )
  return { ctx, color, first, second, ink, muted, grid, text, line, png }
}
