export type SymbolName =
  | 'book'
  | 'antenna'
  | 'alarm'
  | 'meter'
  | 'gate'
  | 'gavel'
  | 'file'
  | 'timer'
  | 'flask'
  | 'tubes'
  | 'calendar'

// Ilustraciones simbólicas en un espacio de 240 × 240. El medidor roto
// no lleva aguja para que no se confunda con una lectura de la estación.
export function drawSymbol(
  ctx: CanvasRenderingContext2D,
  name: SymbolName,
  colors: {
    ink: string
    accent: string
    bg: string
    onAccent: string
    muted: string
  },
) {
  const { ink, accent, bg, onAccent } = colors
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.setLineDash([])
  function path(d: string | Path2D, fill?: string, stroke = ink, width = 8) {
    const shape = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(shape)
    }
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke(shape)
  }
  function line(d: string, stroke = ink, width = 8) {
    path(d, undefined, stroke, width)
  }
  function circle(x: number, y: number, r: number, fill: string) {
    const shape = new Path2D()
    shape.arc(x, y, r, 0, 2 * Math.PI)
    path(shape, fill, bg)
  }
  function tilt(x: number, y: number, angle: number) {
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.translate(-x, -y)
  }

  switch (name) {
    case 'timer':
      path('M112 58V22H146V58 M172 70 193 42 212 58 190 86', ink)
      path('M101 13H157V34H101Z', accent)
      circle(129, 136, 98, ink)
      circle(129, 136, 80, bg)
      path('M129 136V71A65 65 0 0 1 190 158Z', accent, accent, 4)
      line('M129 136 184 107', onAccent, 10)
      circle(129, 136, 14, ink)
      line('M20 100H73 M12 135H55 M22 170H73', bg, 24)
      line('M20 100H73 M12 135H55 M22 170H73', accent, 11)
      break
    case 'flask':
      path('M91 39V95L23 190Q8 217 39 217H202Q232 217 217 190L149 95V39Z', bg)
      path(
        'M74 29Q74 18 85 18H155Q166 18 166 29Q166 40 155 40H85Q74 40 74 29Z',
        accent,
      )
      path(
        'M82 134Q102 115 124 131Q145 146 161 137L202 200H39Z',
        accent,
        accent,
        5,
      )
      line('M119 66H147M129 89H149', ink, 6)
      line('M79 165 66 185', onAccent, 7)
      circle(122, 166, 5, onAccent)
      circle(148, 181, 3, onAccent)
      circle(195, 98, 11, accent)
      circle(57, 67, 7, ink)
      break
    case 'tubes':
      tilt(120, 120, 0.2)
      for (const x of [31, 123]) {
        ctx.save()
        ctx.translate(x, 0)
        path('M9 40H73V180A32 32 0 0 1 9 180Z', bg)
        path('M0 20H82V42H0Z', accent)
        line('M50 69H70 M57 89H70', ink, 6)
        path(
          'M23 115Q28 104 41 111T59 108V180A18 18 0 0 1 23 180Z',
          accent,
          accent,
          5,
        )
        line('M34 133V168', onAccent, 6)
        ctx.restore()
      }
      break
    case 'calendar':
      path(
        'M29 39H211Q224 39 224 52V200Q224 214 210 214H30Q16 214 16 200V52Q16 39 29 39Z',
        bg,
      )
      path('M16 90V52Q16 39 29 39H211Q224 39 224 52V90Z', accent)
      line('M65 19V58M175 19V58', bg, 23)
      line('M65 19V58M175 19V58', ink, 12)
      line('M60 125H103M137 125H180M60 160H103M137 160H180', accent, 14)
      break
    case 'book':
      tilt(120, 120, -0.14)
      path('M31 184V49Q31 27 54 27H208V204H51Q31 204 31 184Z', accent)
      path('M208 165H51A20 20 0 0 0 51 205H208Q196 185 208 165Z', bg)
      line('M54 185H184', ink, 5)
      line('M59 37V155', onAccent, 6)
      path('M82 56H185V115H82Z', bg, bg)
      line('M98 76H169M98 95H141', ink, 7)
      path('M129 183H164V224L146 211 129 224Z', accent, bg, 7)
      break
    case 'antenna':
      line(
        'M60 23C13 56 13 111 60 145M180 23C227 56 227 111 180 145M83 47C58 66 58 102 83 121M157 47C182 66 182 102 157 121',
        accent,
        13,
      )
      path('M63 218 120 83 177 218Z', bg)
      line('M45 218H194M78 183 137 137H103L162 183Z')
      circle(120, 83, 19, accent)
      line('M25 212 212 25', bg, 35)
      line('M25 212 212 25', ink, 14)
      break
    case 'alarm':
      path('M47 175 59 86A62 62 0 0 1 181 86L193 175Z', accent, bg, 9)
      line('M82 115 86 87Q89 65 110 60', onAccent, 12)
      path('M22 205V184Q22 169 38 169H202Q218 169 218 184V205Z', bg)
      line('M25 212 212 25', bg, 33)
      line('M25 212 212 25', ink, 15)
      break
    case 'meter':
      path('M20 177H99V149H141V177H220V209H20Z', bg)
      line('M30 168V218M210 168V218', ink, 14)
      circle(120, 96, 84, accent)
      circle(120, 96, 65, bg)
      line(
        'M69 100H79M76 69 85 75M97 50 101 60M144 50 139 60M164 69 155 75M171 100H161',
        ink,
        7,
      )
      line(
        'M126 32 113 81 133 101 109 122 118 159M113 81 108 100 93 108',
        accent,
      )
      break
    case 'gate':
      line('M120 34V95', ink, 13)
      path('M76 34C76 12 164 12 164 34S76 56 76 34Z', bg, ink, 9)
      line('M83 34H157', ink, 6)
      path('M50 74H190V147H50Z', accent, bg)
      line('M59 97H181M59 122H181', onAccent, 6)
      path('M29 180V66H55V173M185 177V66H211V165', bg)
      for (const y of [174, 202]) {
        const wave = `M19 ${y}q17 17 34 0t34 0t34 0t34 0t34 0t32 0`
        line(wave, bg, 22)
        line(wave, accent, 11)
      }
      break
    case 'gavel':
      path('M19 218V208Q19 196 31 196H131Q143 196 143 208V218Z', bg)
      path('M38 196V181H124V196Z', ink)
      line('M19 140 31 154M48 149 51 163M114 150 126 161', accent, 8)
      tilt(87, 84, 0.43)
      path('M96 74 220 68Q237 68 237 84Q237 100 220 100L96 94Z', accent)
      path('M55 39H119V129H55Z', accent)
      line('M72 58V111', onAccent, 7)
      path('M44 26H130V49H44ZM44 121H130V144H44Z', bg)
      break
    case 'file':
      path('M21 44 155 22 182 181 48 204Z', accent, bg)
      path('M57 47H148L186 85V212H57Z', bg)
      path('M148 47V85H186Z', accent)
      line('M78 75H122M78 101H159M78 128H159M78 155H159M78 182H127', ink, 7)
      line('M168 169 214 214', bg, 35)
      line('M168 169 214 214', ink, 21)
      circle(142, 135, 57, ink)
      circle(142, 135, 44, bg)
      line('M112 124H172M112 148H155', accent, 13)
      break
  }
  ctx.restore()
}
