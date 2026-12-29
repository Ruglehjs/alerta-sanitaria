import { triangle, smoothEdges } from './fxaa'

function filterProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, triangle],
    [gl.FRAGMENT_SHADER, smoothEdges],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program
  gl.deleteProgram(program)
  return null
}

// Las olas reutilizan el terreno iluminado y suavizado. La profundidad
// original se mantiene aparte para ocultar los cauces tras cerros y obras.
export function background(gl: WebGL2RenderingContext) {
  const frame = gl.createFramebuffer()
  const source = gl.createTexture()
  const depth = gl.createTexture()
  if (!frame || !source || !depth) throw Error('No se pudo preparar el relieve')

  // Si la GPU no admite el filtro, conservar el paisaje original.
  const program = filterProgram(gl)
  const filtered = program && gl.createFramebuffer()
  const color = filtered && gl.createRenderbuffer()
  let output = frame
  let width = 0,
    height = 0,
    dirty = false

  function begin(w: number, h: number) {
    dirty = true
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    if (width === w && height === h) return
    width = w
    height = h
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, source)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      source,
      0,
    )
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, depth)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT24,
      width,
      height,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.TEXTURE_2D,
      depth,
      0,
    )
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Fondo 3D incompleto')
    if (filtered && color) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, filtered)
      gl.bindRenderbuffer(gl.RENDERBUFFER, color)
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height)
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.RENDERBUFFER,
        color,
      )
      output =
        gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
          ? filtered
          : frame
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    }
  }
  function show() {
    if (dirty && program && output !== frame) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, output)
      gl.useProgram(program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, source)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      dirty = false
    }
    // Presentar primero el búfer de pantalla descartable. Algunos navegadores
    // lo limpian con el primer dibujo posterior al blit si aún no se usó.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, output)
    gl.blitFramebuffer(
      0,
      0,
      width,
      height,
      0,
      0,
      width,
      height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  function dispose() {
    gl.deleteProgram(program)
    gl.deleteFramebuffer(filtered)
    gl.deleteRenderbuffer(color)
    gl.deleteFramebuffer(frame)
    gl.deleteTexture(source)
    gl.deleteTexture(depth)
  }
  return { begin, show, dispose, depth }
}
