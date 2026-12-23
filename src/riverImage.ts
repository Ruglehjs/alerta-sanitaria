import type { RiverReport } from './riverReport'
import { date, photos } from './data'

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

  const root = document.documentElement
  const dark = root.classList.contains('dark')
  const theme = getComputedStyle(root)
  const color = (name: string) => theme.getPropertyValue(name).trim()
  ctx.fillStyle = color('--share-bg')
  const background = ctx.fillStyle
  const ink = color('--share-ink')
  const highlight = color('--share-highlight')
  const muted = color('--share-muted')
  const divider = color('--share-rule')

  // Esperar la foto real de la estación antes de habilitar la descarga.
  // Conservar las proporciones y cubrir todo el fondo sin bandas vacías.
  const [logo, photo] = await Promise.all([
    loadImage('/gota.svg?v=3').catch(() => null),
    loadImage('/photos/' + river + '.jpg'),
    document.fonts.ready,
  ])
  const scale = Math.max(
    canvas.width / photo.naturalWidth,
    canvas.height / photo.naturalHeight,
  )
  const w = photo.naturalWidth * scale,
    h = photo.naturalHeight * scale
  ctx.drawImage(photo, (canvas.width - w) / 2, (canvas.height - h) * 0.16, w, h)
  if (!dark) {
    // Desaturar solo la foto, sin afectar el logotipo ni la curva.
    ctx.globalCompositeOperation = 'saturation'
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'source-over'
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 1210)
  // Canvas normaliza los colores sRGB opacos a #rrggbb. Mantener el alfa
  // de 8 bits evita redondeos en el degradado de la imagen original.
  const fade = (alpha: number) =>
    background.startsWith('#')
      ? background + alpha.toString(16).padStart(2, '0')
      : `color-mix(in srgb, ${background} ${(alpha / 255) * 100}%, transparent)`
  shade.addColorStop(0, fade(dark ? 205 : 242))
  shade.addColorStop(0.26, fade(dark ? 130 : 171))
  shade.addColorStop(0.44, fade(dark ? 116 : 204))
  shade.addColorStop(0.72, fade(dark ? 202 : 245))
  shade.addColorStop(1, background)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const text = (
    label: string,
    x: number,
    y: number,
    font: string,
    color = ink,
    width = 954,
    spacing = 0,
  ) => {
    ctx.fillStyle = color
    ctx.font = font
    ctx.letterSpacing = spacing + 'px'
    ctx.fillText(label, x, y, width)
  }
  const rule = (y: number) => {
    ctx.fillStyle = divider
    ctx.fillRect(63, y, 954, 2)
  }

  if (logo) ctx.drawImage(logo, 63, 50, 54, 54)
  text(
    'ALERTA SANITARIA',
    logo ? 131 : 63,
    94,
    '720 54px "Barlow Condensed", sans-serif',
    ink,
    500,
    -2,
  )
  ctx.textAlign = 'right'
  text(
    new URL(url).hostname,
    1017,
    91,
    '600 32px "IBM Plex Sans", sans-serif',
    muted,
    400,
  )
  ctx.textAlign = 'left'
  rule(145)
  text(
    (place + '   /   ' + result.date).toUpperCase(),
    63,
    226,
    '700 34px "IBM Plex Sans", sans-serif',
    ink,
    954,
    3,
  )
  const titleSize = river === 'mapocho' ? 153 : 103
  text(
    title.toUpperCase(),
    56,
    385,
    `660 ${titleSize}px "Barlow Condensed", sans-serif`,
    ink,
    964,
    -4,
  )
  text(
    result.factor ? result.factor + '×' : result.measured,
    53,
    651,
    `700 ${result.factor ? 246 : 165}px "Barlow Condensed", sans-serif`,
    highlight,
    965,
    -9,
  )
  text(
    result.caption,
    63,
    776,
    '615 60px "IBM Plex Sans", sans-serif',
    ink,
    954,
    -1.4,
  )
  text(
    result.factor
      ? `Muestra  ${result.measured}     /     ${result.reference}`
      : result.limit
        ? result.reference
        : report.name + ' · Agua superficial',
    63,
    846,
    '560 37px "IBM Plex Sans", sans-serif',
    muted,
  )
  rule(901)
  text(
    report.name + '  ·  mg/L',
    63,
    968,
    '700 39px "IBM Plex Sans", sans-serif',
  )
  ctx.textAlign = 'right'
  text(
    'Agua superficial',
    1017,
    965,
    '510 32px "IBM Plex Sans", sans-serif',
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
      ctx.fillStyle = i === 6 ? highlight : background
      ctx.fill()
      ctx.strokeStyle = highlight
      ctx.stroke()
    }
    text(
      label,
      x,
      1214,
      '700 35px "IBM Plex Sans", sans-serif',
      i === 6 ? highlight : ink,
      129,
    )
    text(
      date(day, false),
      x,
      1256,
      '540 29px "IBM Plex Sans", sans-serif',
      muted,
      124,
    )
  })
  const credit = '  ·  Foto adaptada de ' + photos[river].credit
  text(
    'SMA MP-016-2026  ·  Riego NCh 1333' + credit,
    540,
    1320,
    '500 23px "IBM Plex Sans", sans-serif',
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
    `alertasanitaria-${report.station}${report.metal === 'mn' ? '' : '-' + report.metal}-${result.day}.png`,
    { type: 'image/png' },
  )
}
