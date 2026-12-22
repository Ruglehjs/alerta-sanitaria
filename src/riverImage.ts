import type { RiverReport } from './riverReport'
import { date, photos } from './data'

const ink = '#081722'
const highlight = '#ffdc5c'
const muted = '#d6e0e7'

async function loadImage(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// La imagen se compone localmente al pedirla, incluso en la edición estática.
export async function riverImage(report: RiverReport, url: string) {
  const { river, title, place, result } = report
  if (!result) throw Error('No hay muestra')
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Sin lienzo para la portada')

  // La foto del Mapocho se comparte con el crédito de su licencia CC BY 2.0.
  const [logo, photo] = await Promise.all([
    loadImage('/gota.svg?v=2').catch(() => null),
    river === 'mapocho'
      ? loadImage('/photos/mapocho.jpg').catch(() => null)
      : null,
    document.fonts.ready,
  ])
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 1080, 1350)
  if (photo) {
    ctx.drawImage(photo, 0, -43, 1080, (1080 * photo.height) / photo.width)
    const shade = ctx.createLinearGradient(0, 0, 0, 1150)
    shade.addColorStop(0, '#081722de')
    shade.addColorStop(0.25, '#081722aa')
    shade.addColorStop(0.54, '#081722b8')
    shade.addColorStop(1, ink)
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  const text = (
    label: string,
    x: number,
    y: number,
    font: string,
    color = 'white',
    width = 954,
    spacing = 0,
  ) => {
    ctx.fillStyle = color
    ctx.font = font
    ctx.letterSpacing = spacing + 'px'
    ctx.fillText(label, x, y, width)
  }
  const rule = (y: number) => {
    ctx.fillStyle = '#ffffff52'
    ctx.fillRect(63, y, 954, 2)
  }

  if (logo) ctx.drawImage(logo, 63, 50, 54, 54)
  text(
    'Alerta Sanitaria',
    logo ? 131 : 63,
    94,
    '720 54px "Source Serif 4", serif',
    'white',
    500,
    -2,
  )
  ctx.textAlign = 'right'
  text(
    new URL(url).hostname,
    1017,
    91,
    '600 32px "Public Sans", sans-serif',
    muted,
    400,
  )
  ctx.textAlign = 'left'
  rule(145)
  text(
    (place + '   /   ' + result.date).toUpperCase(),
    63,
    226,
    '700 34px "Public Sans", sans-serif',
    'white',
    954,
    3,
  )
  const titleSize = river === 'mapocho' ? 153 : 103
  text(
    title,
    56,
    385,
    `660 ${titleSize}px "Source Serif 4", serif`,
    'white',
    964,
    -4,
  )
  text(
    result.factor ? result.factor + '×' : result.measured,
    53,
    651,
    `730 ${result.factor ? 246 : 165}px "Public Sans", sans-serif`,
    highlight,
    965,
    -9,
  )
  text(
    result.caption,
    63,
    776,
    '615 60px "Public Sans", sans-serif',
    'white',
    954,
    -1.4,
  )
  text(
    `Muestra  ${result.measured}     /     Límite de riego  ${result.limit}`,
    63,
    846,
    '560 37px "Public Sans", sans-serif',
    muted,
  )
  rule(901)
  text(
    'Manganeso total  ·  mg/L',
    63,
    968,
    '700 39px "Public Sans", sans-serif',
  )
  ctx.textAlign = 'right'
  text(
    'Agua superficial',
    1017,
    965,
    '510 32px "Public Sans", sans-serif',
    muted,
  )
  ctx.textAlign = 'center'
  ctx.lineWidth = 6
  const graph = result.week.map(({ top }, i) => ({
    x: 117 + i * 141,
    y: top === null ? null : 1026 + top * 1.25,
  }))
  graph.forEach(({ x, y }, i) => {
    const prev = graph[i - 1]
    if (y === null || prev?.y == null) return
    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(x, y)
    ctx.strokeStyle = highlight
    ctx.stroke()
  })
  graph.forEach(({ x, y }, i) => {
    const { day, label } = result.week[i]
    if (y !== null) {
      ctx.beginPath()
      ctx.arc(x, y, 10, 0, Math.PI * 2)
      ctx.fillStyle = i === 6 ? highlight : ink
      ctx.fill()
      ctx.strokeStyle = highlight
      ctx.stroke()
    }
    text(
      label,
      x,
      1214,
      '700 35px "Public Sans", sans-serif',
      i === 6 ? highlight : 'white',
      129,
    )
    text(
      date(day, false),
      x,
      1256,
      '540 29px "Public Sans", sans-serif',
      muted,
      124,
    )
  })
  const credit = photo ? '  ·  Foto adaptada de ' + photos.mapocho.by : ''
  text(
    'SMA MP-016-2026  ·  Riego NCh 1333' + credit,
    540,
    1320,
    '500 23px "Public Sans", sans-serif',
    muted,
    972,
  )

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('PNG no disponible'))),
      'image/png',
    )
  })
  return new File(
    [png],
    `alertasanitaria-${report.station}-${result.day}.png`,
    { type: 'image/png' },
  )
}
