import type { Summary } from './resumen'

const sans = '"IBM Plex Sans", sans-serif'
const display = '"Barlow Condensed", sans-serif'

// El texto, las cifras y los límites de la lectura provienen de la misma ficha.
export async function findingImage(item: Summary, path: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw Error('No se pudo preparar el lienzo')
  const ctx = context
  const theme = getComputedStyle(document.documentElement)
  const color = (key: string) => theme.getPropertyValue('--' + key).trim()
  const ink = color('share-ink')
  const accent = color('share-highlight')
  const muted = color('share-muted')
  await document.fonts.ready
  ctx.fillStyle = color('share-bg')
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textBaseline = 'top'
  const rule = (
    y: number,
    width = 952,
    tint = color('share-rule'),
    height = 2,
  ) => {
    ctx.fillStyle = tint
    ctx.fillRect(64, y, width, height)
  }
  function line(
    label: string,
    top: number,
    font: string,
    tint = ink,
    width = 952,
    right?: number,
  ) {
    ctx.fillStyle = tint
    ctx.font = font
    ctx.textAlign = right ? 'right' : 'left'
    ctx.fillText(label, right ?? 64, top, width)
  }
  // Ajustar las líneas al ancho real de la tipografía, sin cortar la advertencia.
  function paragraph(
    text: string,
    top: number,
    size: number,
    rows: number,
    heading = false,
  ) {
    let lines: string[]
    let font: string
    do {
      font =
        (heading ? '700 ' : '500 ') + size + 'px ' + (heading ? display : sans)
      ctx.font = font
      lines = ['']
      for (const word of text.split(' ')) {
        const last = lines.length - 1
        const next = lines[last] ? lines[last] + ' ' + word : word
        if (ctx.measureText(next).width <= 950) lines[last] = next
        else lines.push(word)
      }
      if (lines.length <= rows) break
      size--
    } while (size >= 25)
    if (heading && lines.length === 2) {
      const words = text.split(' ')
      let best = Infinity
      for (let i = 1; i < words.length; i++) {
        const parts = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
        const widths = parts.map((part) => ctx.measureText(part).width)
        const gap = Math.abs(widths[0] - widths[1])
        if (Math.max(...widths) <= 950 && gap < best) {
          lines = parts
          best = gap
        }
      }
    }
    const lineHeight = size * (heading ? 1.04 : 1.3)
    lines.forEach((part, i) => line(part, top + lineHeight * i, font))
    return top + lines.length * lineHeight
  }

  line('ALERTA SANITARIA', 48, '700 48px ' + display)
  line(
    item.origen.toLocaleUpperCase('es-CL'),
    62,
    '650 27px ' + sans,
    accent,
    596,
    1016,
  )
  rule(127)
  line(item.lugar + '   ·   ' + item.fecha, 158, '600 34px ' + sans, muted)
  const end = paragraph(item.titulo.toUpperCase(), 223, 86, 2, true)
  paragraph(item.resumen, end + 18, 39, 4)
  rule(655)
  rule(655, 210, accent, 7)
  const columns = item.columnas
  const right = [762, 1016]
  line(item.rotulo, 685, '600 36px ' + sans, accent, columns ? 502 : 952)
  columns?.forEach((name, i) =>
    line(name, 685, '600 36px ' + sans, accent, 220, right[i]),
  )
  const step = 270 / item.filas.length
  item.filas.forEach(({ etiqueta, valor, hora, otro, otraHora }, i) => {
    const y = 745 + step * i
    line(
      etiqueta,
      y + (step - 36) / 2,
      '540 34px ' + sans,
      muted,
      columns ? 450 : 502,
    )
    if (columns && otro) {
      const size = step > 100 ? 60 : 48
      const top = y + (step - size - 28) / 2
      const values = [valor, otro]
      values.forEach((result, j) => {
        line(result, top, '600 ' + size + 'px ' + display, ink, 215, right[j])
        const time = j === 0 ? hora : otraHora
        if (time)
          line(
            time + ' h',
            top + size,
            '500 24px ' + sans,
            muted,
            215,
            right[j],
          )
      })
    } else {
      line(valor, y + (step - 63) / 2, '600 62px ' + display, ink, 420, 1016)
    }
    rule(y + step)
  })
  paragraph(item.alcance, 1053, 35, 4)
  rule(1245)
  line(item.referencia, 1261, '600 26px ' + sans, muted)
  line('alertasanitaria.cl' + path, 1300, '500 23px ' + sans, muted)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('Sin imagen'))),
      'image/png',
    ),
  )
}
