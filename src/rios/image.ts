import { shareFrame } from '@/share/frame'
import { sourceTitle } from './cover'
import { date } from '../data'
import { reference, study, valueLabel } from './measurements'
import { readingText, type Result, type RiverCase } from './model'

// This card only uses type and rules. A historical result never borrows a
// photograph, health warning or reference line from the Mapocho dashboard.
export async function caseImage(river: RiverCase, sample?: Result) {
  const { ctx, header, finish } = await shareFrame()
  const theme = getComputedStyle(document.documentElement)
  const color = (key: string) => theme.getPropertyValue('--' + key).trim()
  const accent = color('share-highlight')
  const ink = color('ink')
  const muted = color('quiet')
  const title = '"Barlow Condensed",sans-serif'
  const sans = '"IBM Plex Sans",sans-serif'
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
  header(sample ? 'Mediciones' : 'Cronología')
  line(sample ? study(sample) : river.region.toUpperCase(), 225, 31, muted)
  line(river.nombre, 350, 112, ink, title, 700)
  if (sample) {
    const comparison = reference(sample)
    const resultColor = color('reading-' + comparison.tone)
    line(valueLabel(sample), 463, 48)
    line(readingText(sample), 627, 148, resultColor, title, 700)
    line(
      date(sample.fecha) + (sample.hora ? ' · ' + sample.hora + ' h' : ''),
      703,
      43,
    )
    const end = paragraph(sample.lugar, 785, 37)
    if (sample.muestra) line(sample.muestra, end + 54, 30, muted)
    const comparisonEnd = paragraph(
      comparison.text,
      978,
      33,
      comparison.tone === 'high' ? resultColor : muted,
    )
    paragraph(
      'Una muestra aislada no acredita que el agua sea segura.',
      comparisonEnd + 42,
      33,
      muted,
    )
    const sheet = sample.documento.match(/planilla (\d+)/i)
    const document = sheet ? 'SMA · Planilla ' + sheet[1] : sample.documento
    const source = [
      sourceTitle(sample),
      document,
      sample.fila && 'Fila ' + sample.fila,
    ]
      .filter(Boolean)
      .join(' · ')
    return finish(source, {
      description: [
        sample.fuente,
        sample.documento,
        sample.ubicacion,
        sample.url,
      ].join(' · '),
    })
  }
  const item = river.hitos[0]
  line(date(item.fecha), 490, 55, accent)
  const end = paragraph(item.titulo, 582, 50)
  paragraph(item.texto, end + 78, 39)
  return finish(item.fuente, {
    description: [item.fuente, item.documento, item.url].join(' · '),
  })
}
