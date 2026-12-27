import { display, left, painter, right, sans, width } from '../datos/lienzo'
import { logoUrl } from '../logo'
import { shareDomain } from './identity'
import { png } from './png'

// Marco de assets/instagram/plantilla. Se dibuja sobre el fondo de cada ficha.
// El cuerpo dispone del espacio entre el logo (y=114) y el pie (y=1235).
export async function shareFrame() {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('No se pudo preparar la imagen')
  const p = painter(ctx)
  const { colors, text, box, paragraph } = p
  const logo = new Image()
  logo.src = logoUrl()
  const [image] = await Promise.allSettled([
    logo.decode(),
    document.fonts.load('700 96px ' + display),
    document.fonts.load('630 38px ' + sans),
    document.fonts.ready,
  ])

  function header(tag: string) {
    p.ctx.save()
    const withLogo = image.status === 'fulfilled' && logo.naturalWidth > 0
    if (withLogo) p.ctx.drawImage(logo, left - 4, 44, 70, 70)
    text(shareDomain, withLogo ? left + 80 : left, 79, 38, 370, {
      weight: 630,
      tracking: -0.028,
    })
    paragraph(tag.toLocaleUpperCase('es-CL'), right, 79, 34, 490, {
      align: 'right',
      color: colors.accent,
      weight: 600,
      tracking: 0.02,
    })
    p.ctx.restore()
  }

  function finish(
    source: string,
    options: {
      label?: string
      description?: string
      copyright?: string
    } = {},
  ) {
    const { label, description, copyright } = options
    box(left, 1235, width, 2, colors.rule)
    paragraph(source, left, 1281, 33, label ? width - 245 : width, {
      color: colors.muted,
    })
    if (label)
      text(label, right, 1281, 33, 222, {
        align: 'right',
        color: colors.muted,
      })
    return png(canvas, { Description: description, Copyright: copyright })
  }

  return { canvas, ctx, p, header, finish }
}
