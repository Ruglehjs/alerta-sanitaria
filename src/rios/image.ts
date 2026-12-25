import { date } from '../data'
import { reference, study, valueLabel } from './measurements'
import { readingText, type Result, type RiverCase } from './model'

// This card only uses type and rules. A historical result never borrows a
// photograph, health warning or reference line from the Mapocho dashboard.
export async function caseImage(river: RiverCase, sample?: Result) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw Error('Sin lienzo para la imagen')
  const ctx = context
  const theme = getComputedStyle(document.documentElement)
  const color = (key: string) => theme.getPropertyValue('--' + key).trim()
  const accent = color('share-highlight')
  const ink = color('ink')
  const muted = color('quiet')
  const title = '"Barlow Condensed",sans-serif'
  const sans = '"IBM Plex Sans",sans-serif'
  await Promise.all([
    document.fonts.load('700 100px ' + title),
    document.fonts.load('500 40px ' + sans),
  ])
  ctx.fillStyle = color('paper')
  ctx.fillRect(0, 0, 1080, 1350)
  function line(
    text: string,
    y: number,
    size: number,
    paint = ink,
    face = sans,
    weight = 500,
  ) {
    ctx.font = weight + ' ' + size + 'px ' + face
    ctx.fillStyle = paint
    ctx.fillText(text, 66, y, 948)
  }
  function paragraph(text: string, y: number, size: number, paint = ink) {
    ctx.font = '500 ' + size + 'px ' + sans
    let buffer = ''
    for (const word of text.split(/\s+/)) {
      if (buffer && ctx.measureText(buffer + ' ' + word).width > 938) {
        line(buffer, y, size, paint)
        buffer = ''
        y += size * 1.27
      }
      buffer += (buffer ? ' ' : '') + word
    }
    line(buffer, y, size, paint)
    return y
  }
  line('ALERTA SANITARIA', 98, 48, ink, title, 700)
  ctx.fillStyle = accent
  ctx.fillRect(66, 137, 948, 7)
  line(
    sample ? study(sample) : river.region.toUpperCase() + '   /   CRONOLOGÍA',
    225,
    31,
    muted,
  )
  line(river.nombre, 350, 112, ink, title, 700)
  if (sample) {
    line(valueLabel(sample), 463, 48)
    line(
      readingText(sample),
      627,
      148,
      color('reading-' + reference(sample).tone),
      title,
      700,
    )
    line(
      date(sample.fecha) + (sample.hora ? ' · ' + sample.hora + ' h' : ''),
      703,
      43,
    )
    const end = paragraph(sample.lugar, 785, 37)
    if (sample.muestra) line(sample.muestra, end + 54, 30, muted)
    paragraph(
      reference(sample).text +
        ' Una muestra aislada no acredita que el agua sea segura.',
      978,
      33,
      muted,
    )
    line(sample.fuente, 1160, 29)
    line(sample.documento, 1200, 25, muted)
  } else {
    const item = river.hitos[0]
    line(date(item.fecha), 490, 55, accent)
    const end = paragraph(item.titulo, 582, 50)
    paragraph(item.texto, end + 78, 39)
    line(item.fuente, 1194, 30, muted)
  }
  ctx.fillStyle = color('rule')
  ctx.fillRect(66, 1232, 948, 2)
  line('alertasanitaria.cl/rios/' + river.id, 1300, 33)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('Imagen no disponible'))),
      'image/png',
    ),
  )
}
