import type { Coord } from '@/geo'
import {
  Region,
  camera,
  type Camera,
  type Sector,
  type Tile,
  type Terrain,
  type Course,
  type Vec3,
  type View,
} from './geografia'
import * as shader from './glsl'
import { centerline, network } from './red'
import { background } from './fondo'
import shadowSource from '../../public/territorio/sombras.json'
import type { Bounds } from './geografia'

type GL = WebGL2RenderingContext
type Installation = {
  groups: {
    meshes: { color: string; vertices: number[]; indices: number[] }[]
  }[]
}
type Feature = {
  role?: Course['role']
  vertices: WebGLBuffer
  indices: WebGLBuffer
  vao: WebGLVertexArrayObject
  count: number
  mode: number
  stroke?: number
}

// El cabezal fijo tapa la franja superior de la escena tras llegar al gráfico.
export function whenVisible(
  canvas: HTMLCanvasElement,
  notify: (active: boolean) => void,
) {
  const inset = document.querySelector('header.siteHeader')?.clientHeight ?? 0
  const observer = new IntersectionObserver(
    ([entry]) => {
      notify(entry.isIntersecting && entry.intersectionRatio >= 0.04)
    },
    { rootMargin: '-' + inset + 'px 0px 0px', threshold: 0.04 },
  )
  observer.observe(canvas)
  return observer
}

const base = '/territorio/'
async function json<T>(id: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(base + id + '.json', { signal })
  if (!response.ok) throw new Error('Capa no disponible')
  return response.json()
}

async function bitmap(id: string, signal: AbortSignal) {
  const response = await fetch(base + id + '.webp', { signal })
  if (!response.ok) throw new Error('Textura no disponible')
  const blob = await response.blob()
  signal.throwIfAborted()
  const image = await createImageBitmap(blob, {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
  if (signal.aborted) image.close()
  signal.throwIfAborted()
  return image
}

function detailAt(sector: Sector, [lon, lat]: Coord) {
  return sector.tiles.find(
    ({ bounds: [x0, y0, x1, y1] }, i) =>
      i > 0 && lon > x0 && lon < x1 && lat > y0 && lat < y1,
  )
}

// Si falla una máscara o el color de detalle, siguen disponibles la luz
// del terreno y el mosaico general. Nunca se superponen a mitad de la entrada.
function detailLayers({ id }: Tile, signal: AbortSignal) {
  return Promise.all([
    bitmap(id + '-altitud', signal),
    id === 'bronces' ? json<Installation>('mina', signal) : null,
    bitmap(id, signal).catch(() => null),
    id === 'bronces' ? bitmap('sombras', signal).catch(() => null) : null,
  ])
}

function heights(image: ImageBitmap): Terrain {
  const ctx = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true })!
  const { width, height } = image
  ctx.canvas.width = width
  ctx.canvas.height = height
  ctx.drawImage(image, 0, 0)
  const pixels = new Uint8Array(
    ctx.getImageData(0, 0, width, height).data.buffer,
  )
  image.close()
  ctx.canvas.width = 0
  return { width, height, pixels }
}

// Ampliar una sola vez el panorama de fondo. Cada parche reemplaza sus nodos
// por las cotas originales sin transformar la proyección ni mover el cauce.
function panorama(image: ImageBitmap, { width, height }: Sector): Terrain {
  const low = heights(image)
  if (low.width === width && low.height === height) return low
  const pixels = new Uint8Array(width * height * 4)
  const stride = (width - 1) / (low.width - 1)
  if (stride !== (height - 1) / (low.height - 1) || !Number.isInteger(stride))
    throw Error('Paso de malla incorrecto')
  const values = new Uint16Array(low.width * low.height)
  for (let i = 0; i < values.length; i++)
    values[i] = low.pixels[i * 4] * 256 + low.pixels[i * 4 + 1]
  let start = 0
  for (let j = 0; j < height; j++) {
    const row = Math.min(low.height - 2, Math.floor(j / stride))
    const f = j / stride - row
    for (let i = 0; i < low.width - 1; i++) {
      const pos = row * low.width + i
      const a = values[pos] * (1 - f) + values[pos + low.width] * f
      const b = values[pos + 1] * (1 - f) + values[pos + low.width + 1] * f
      const end = i === low.width - 2 ? stride + 1 : stride
      for (let k = 0; k < end; k++) {
        const height = Math.round(a + ((b - a) * k) / stride)
        pixels[start] = height >> 8
        pixels[start + 1] = height & 255
        start += 4
      }
    }
  }
  return { width, height, pixels }
}

function program(gl: GL, vertex: string, fragment: string) {
  const result = gl.createProgram()!
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const part = gl.createShader(type)!
    gl.shaderSource(part, code)
    gl.compileShader(part)
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(part) ?? 'Shader')
    gl.attachShader(result, part)
    gl.deleteShader(part)
  }
  gl.linkProgram(result)
  if (!gl.getProgramParameter(result, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(result) ?? 'WebGL')
  const uniforms: Record<string, WebGLUniformLocation> = {}
  for (let i = 0; i < gl.getProgramParameter(result, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(result, i)!.name
    uniforms[name] = gl.getUniformLocation(result, name)!
  }
  return { id: result, u: uniforms }
}

function grid(count: number) {
  const data = new Float32Array(2 * (count + 1) ** 2)
  const triangles = new Uint32Array(6 * count ** 2)
  let i = 0,
    j = 0
  for (let y = 0; y <= count; y++) {
    for (let x = 0; x <= count; x++) {
      data[i++] = (2 * x) / count - 1
      data[i++] = (2 * y) / count - 1
      if (x < count && y < count) {
        const k = y * (count + 1) + x
        const top = k + count + 1
        triangles[j++] = k
        triangles[j++] = k + 1
        triangles[j++] = top
        triangles[j++] = k + 1
        triangles[j++] = top + 1
        triangles[j++] = top
      }
    }
  }
  return { data, triangles }
}

function meshData(region: Region, file: Installation) {
  const data: number[] = [],
    indices: number[] = []
  for (const group of file.groups) {
    for (const { color, vertices, indices: triangles } of group.meshes) {
      const rgb = color
        .match(/[0-9a-f]{2}/gi)!
        .map((v) => parseInt(v, 16) / 255)
      const offset = data.length / 6
      for (let i = 0; i < vertices.length; i += 3) {
        const [x, y] = region.xy([vertices[i], vertices[i + 1]])
        data.push(x, y, vertices[i + 2] / 1000, ...rgb)
      }
      for (const i of triangles) indices.push(i + offset)
    }
  }
  return { data: new Float32Array(data), triangles: new Uint32Array(indices) }
}

function strips(region: Region, lines: Course[], role: Course['role']) {
  const data: number[] = [],
    indices: number[] = []
  for (const line of lines) {
    if (line.role !== role) continue
    const xyz = centerline(region, line)
    if (xyz.length < 2) continue
    let length = 0
    // Un par adicional a cada extremo forma una punta redondeada en
    // pantalla. No se mueve ni se prolonga ningún vértice del plano.
    for (let j = -1; j <= xyz.length; j++) {
      const i = Math.min(Math.max(j, 0), xyz.length - 1)
      const a = xyz[Math.max(i - 1, 0)],
        b = xyz[Math.min(i + 1, xyz.length - 1)]
      if (i && j === i) length += Math.hypot(xyz[i][0] - a[0], xyz[i][1] - a[1])
      const k = data.length / 10
      for (const side of [-1, 1])
        data.push(
          ...xyz[i],
          b[0] - a[0],
          b[1] - a[1],
          b[2] - a[2],
          side,
          length,
          line.wavesOnly ? 0 : 1,
          j - i,
        )
      if (j >= 0) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  return { data: new Float32Array(data), triangles: new Uint32Array(indices) }
}

export type Frame = {
  camera: Camera
  region: Region
  detail: boolean
  sector: Sector
  streams: boolean
  missing: boolean
}
export type Render = (frame: Frame) => void
export type World = {
  draw: (view: View, offset: Coord, running: boolean, incident?: string) => void
  sector: Sector
  dispose: () => void
}

// Todos los recursos se sirven con el sitio. No se solicita posición ni se
// envía al servidor el trayecto que el lector recorre con el dedo.
export async function createWorld(
  canvas: HTMLCanvasElement,
  id: string,
  onDraw: Render,
  signal: AbortSignal,
  start?: Coord,
): Promise<World> {
  const context = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    alpha: false,
    powerPreference: 'low-power',
  })
  if (!context) throw new Error('Sin WebGL 2')
  const gl: GL = context
  const land = program(gl, shader.landVertex, shader.landFragment)
  const canvasBase = background(gl)
  const streams = program(gl, shader.riverVertex, shader.riverFragment)
  const buildings = program(gl, shader.meshVertex, shader.meshFragment)
  const sector = await json<Sector>(id, signal)
  const main = id === 'mapocho'
  // El primer plano se descarga junto al panorama. Las demás teselas se
  // piden al avanzar y los enlaces a otra parada parten en su propia cuenca.
  const first = start && detailAt(sector, start)
  const [dem, baseImage, courses, works, light, initial] = await Promise.all([
    bitmap(sector.heightMap, signal),
    sector.tiles[0] && bitmap(sector.tiles[0].id, signal).catch(() => null),
    json<{ lines: Course[] }>(main ? 'cauces' : id + '-cauces', signal),
    main ? json<{ lines: Course[] }>('obras', signal) : null,
    bitmap(main ? 'cielo' : id + '-cielo', signal).catch(() => null),
    first && detailLayers(first, signal),
  ])
  signal.throwIfAborted()
  if (
    !courses.lines.some(
      (line) => line.role === 'main' && line.points.length > 1,
    )
  ) {
    dem.close()
    baseImage?.close()
    throw new Error('Falta el cauce principal')
  }
  const region = new Region(sector.bounds, panorama(dem, sector))
  const textureList: WebGLTexture[] = []
  const buffers: WebGLBuffer[] = []
  const arrays: WebGLVertexArrayObject[] = []
  const addBuffer = (target: number, data: Float32Array | Uint32Array) => {
    const buffer = gl.createBuffer()!
    buffers.push(buffer)
    gl.bindBuffer(target, buffer)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return buffer
  }
  function prepare(
    data: Float32Array,
    triangles: Uint32Array,
    columns: number[],
    stroke?: number,
  ): Feature {
    const vao = gl.createVertexArray()!
    arrays.push(vao)
    gl.bindVertexArray(vao)
    const vertices = addBuffer(gl.ARRAY_BUFFER, data)
    const stride = columns.reduce((a, b) => a + b, 0) * 4
    let offset = 0
    columns.forEach((size, index) => {
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, offset)
      gl.enableVertexAttribArray(index)
      offset += 4 * size
    })
    const indices = addBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles)
    gl.bindVertexArray(null)
    return {
      vao,
      vertices,
      indices,
      count: triangles.length,
      mode: gl.TRIANGLES,
      stroke,
    }
  }

  function texture(image: ImageBitmap | Terrain, mask = false) {
    const tex = gl.createTexture()!
    textureList.push(tex)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    const elevation = 'pixels' in image
    if (elevation) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        image.width,
        image.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image.pixels,
      )
    } else if (mask) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image)
    } else
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MAG_FILTER,
      elevation ? gl.NEAREST : gl.LINEAR,
    )
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      elevation ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR,
    )
    if (!elevation) {
      gl.generateMipmap(gl.TEXTURE_2D)
      const ext = gl.getExtension('EXT_texture_filter_anisotropic')
      if (ext)
        gl.texParameterf(
          gl.TEXTURE_2D,
          ext.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
        )
    }
    if (!elevation) image.close()
    return tex
  }
  // Grano de la maqueta. R8 con mipmaps mantiene el detalle estable al
  // variar la altura de la cámara y evita una textura externa por material.
  function grain() {
    const data = new Uint8Array(256 * 256)
    let seed = 701
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      data[i] = seed >>> 24
    }
    const tex = gl.createTexture()!
    textureList.push(tex)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      256,
      256,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      data,
    )
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    )
    gl.generateMipmap(gl.TEXTURE_2D)
    return tex
  }
  const relief = grain()
  const steps = grid(canvas.clientWidth < 650 ? 240 : 338)
  const surface = prepare(steps.data, steps.triangles, [2])
  const elevation = texture(region.dem)
  const color = baseImage ? texture(baseImage) : null
  const imagery = new Map<string, WebGLTexture>()
  const started = new Set<string>()
  let lines: Feature[] = []
  let mine: Feature | undefined
  let shadows: WebGLTexture | undefined
  const sky = light ? texture(light, true) : null
  let last: [View, Coord, boolean, string] | undefined
  let visible = false,
    running = false
  let clock = 0,
    previousTime = 0,
    motion = 0,
    elapsed = 0
  const interval = 1000 / 30
  let flash = 0,
    requested = 0
  let episode = ''
  let scene: Camera | undefined
  let cssWidth = 0,
    cssHeight = 0
  function schedule() {
    if (
      motion ||
      disposed ||
      !visible ||
      !running ||
      document.hidden ||
      !lines.length ||
      !scene
    )
      return
    motion = requestAnimationFrame(tick)
  }
  function tick(time: number) {
    motion = 0
    if (
      disposed ||
      !visible ||
      !running ||
      gl.isContextLost() ||
      document.hidden
    )
      return
    // Conservar la fracción de cuadro entre refrescos de 60, 90 o 120 Hz.
    // No acumular el tiempo que la pestaña estuvo oculta.
    elapsed += Math.min(90, time - previousTime)
    previousTime = time
    if (elapsed >= interval - 0.1) {
      const seconds =
        (Math.max(1, Math.floor((elapsed + 0.1) / interval)) * interval) / 1000
      elapsed -= seconds * 1000
      clock += seconds
      flash += (requested - flash) * Math.min(1, seconds * 6)
      drawWater()
    }
    schedule()
  }
  const observer = whenVisible(canvas, (active) => {
    visible = active
    previousTime = performance.now()
    schedule()
  })
  document.addEventListener('visibilitychange', schedule)
  let disposed = false
  const ready = new Set<string>()
  const failed = new Set<string>()
  const rivers = network(
    works ? [...courses.lines, ...works.lines] : courses.lines,
  )
  let stop = 0
  function refresh() {
    if (disposed || signal.aborted || !last || stop) return
    stop = requestAnimationFrame(() => {
      stop = 0
      if (!disposed && last) draw(...last)
    })
  }
  function bind(index: number, slot: WebGLUniformLocation, tex: WebGLTexture) {
    gl.activeTexture(gl.TEXTURE0 + index)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(slot, index)
  }
  function material(program: typeof land, cam: Camera) {
    gl.useProgram(program.id)
    const { u } = program
    gl.uniform3fv(u.center, cam.center)
    gl.uniform3fv(u.upAxis, cam.up)
    gl.uniform3fv(u.rightAxis, cam.right)
    gl.uniform3fv(u.front, cam.front)
    gl.uniform2fv(u.factor, cam.factor)
    gl.uniform2fv(u.offset, cam.offset)
    gl.uniform1f(u.distanceKm, cam.d)
    if (u.extent) gl.uniform2fv(u.extent, region.size)
  }
  function paint(feature: Feature) {
    gl.bindVertexArray(feature.vao)
    gl.drawElements(feature.mode, feature.count, gl.UNSIGNED_INT, 0)
  }
  const release = region.xy([-70.333837, -33.174604])
  function drawWater() {
    if (!scene) return
    canvasBase.show()
    if (!lines.length) return
    gl.disable(gl.DEPTH_TEST)
    material(streams, scene)
    gl.uniform2f(streams.u.viewport, cssWidth, cssHeight)
    gl.uniform1f(streams.u.seconds, clock)
    gl.uniform1f(streams.u.alertMix, flash)
    const signal = scene.project([...release, region.height(...release)])
    gl.uniform2f(
      streams.u.signalAt,
      signal.depth > 0 ? signal.x : -1000,
      cssHeight - signal.y,
    )
    bind(3, streams.u.depthBuffer, canvasBase.depth)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    // Una sola silueta exterior. Si se pintara cada ribera por separado,
    // el borde del río principal atravesaría la desembocadura del afluente.
    for (const rim of [true, false]) {
      gl.uniform1i(streams.u.rim, rim ? 1 : 0)
      for (const path of lines) {
        const channel = path.role === 'conduccion'
        const ravine = path.role === 'disputada'
        if (channel && episode !== 'neutralizacion') continue
        const guide = path.role === 'tunnel' || path.role === 'covered'
        gl.uniform1f(
          streams.u.signalType,
          guide ? 3 : channel ? 2 : ravine && episode === 'muro' ? 1 : 0,
        )
        gl.uniform1f(streams.u.stroke, path.stroke!)
        paint(path)
      }
    }
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
  }
  function draw(view: View, offset: Coord, animate: boolean, incident = '') {
    if (disposed || signal.aborted || gl.isContextLost()) return
    last = [view, offset, animate, incident]
    running = animate
    episode = incident
    requested = incident ? 1 : 0
    if (!animate || !scene) flash = requested
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w < 1 || h < 1) return
    const scale = Math.min(
      devicePixelRatio || 1,
      w < 650 ? 1.625 : 2,
      Math.sqrt(1850000 / (w * h)),
    )
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width
      canvas.height = height
    }
    const cam = camera(region, view, w, h, offset)
    scene = cam
    cssWidth = w
    cssHeight = h
    canvasBase.begin(width, height)
    const mist: Vec3 = [0.66, 0.78, 0.84]
    gl.viewport(0, 0, width, height)
    gl.clearColor(...mist, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    const tile = detailAt(sector, view.center)
    if (tile && !started.has(tile.id)) loadDetail(tile)
    const high = !tile || ready.has(tile.id)
    const image = tile && imagery.get(tile.id)
    material(land, cam)
    const { u } = land
    gl.uniform3fv(u.mist, mist)
    gl.uniform1i(u.satellite, color ? 1 : 0)
    gl.uniform1i(u.detailed, image ? 1 : 0)
    gl.uniform4fv(u.detailBox, region.tile(tile?.bounds ?? sector.bounds))
    bind(0, u.heights, elevation)
    bind(1, u.albedo, color ?? image ?? elevation)
    bind(2, u.detail, image ?? color ?? elevation)
    gl.uniform4fv(u.shadowBox, region.tile(shadowSource.bounds as Bounds))
    gl.uniform1i(u.showShadows, shadows && mine && high ? 1 : 0)
    bind(4, u.contactShadow, shadows ?? color ?? elevation)
    bind(5, u.grain, relief)
    gl.uniform1i(u.hasSky, sky ? 1 : 0)
    bind(6, u.skyView, sky ?? elevation)
    paint(surface)
    if (mine && high) {
      material(buildings, cam)
      bind(5, buildings.u.grain, relief)
      paint(mine)
    }
    gl.bindVertexArray(null)
    drawWater()
    schedule()
    onDraw({
      camera: cam,
      region,
      detail: high,
      sector,
      streams: lines.length > 0,
      missing: !!tile && failed.has(tile.id),
    })
  }

  function addLines(courses: Course[]) {
    if (disposed) return
    const widths = {
      tunnel: 7.5,
      covered: 8,
      tributary: 8,
      disputada: 10,
      main: 12.5,
      conduccion: 12.5,
    }
    const roles = Object.keys(widths) as (keyof typeof widths)[]
    lines = roles.flatMap((role) => {
      const { data, triangles } = strips(region, courses, role)
      if (!triangles.length) return []
      const existing = lines.find((path) => path.role === role)
      if (!existing)
        return [
          {
            ...prepare(data, triangles, [3, 3, 1, 1, 1, 1], widths[role]),
            role,
          },
        ]
      // Al sumar detalle cambia la altura de las líneas. Se reutilizan los
      // mismos búferes en todos los viajes entre tramos.
      gl.bindVertexArray(existing.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, existing.vertices)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, existing.indices)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
      gl.bindVertexArray(null)
      existing.count = triangles.length
      return [existing]
    })
    refresh()
  }
  function patch(image: ImageBitmap, [x, y]: Coord) {
    const { width, height, pixels } = heights(image)
    const dem = region.dem
    if (x < 0 || y < 0 || x + width > dem.width || y + height > dem.height)
      throw Error('Parche fuera del mapa')
    for (let j = 0; j < height; j++) {
      dem.pixels.set(
        pixels.subarray(j * width * 4, (j + 1) * width * 4),
        ((y + j) * dem.width + x) * 4,
      )
    }
    gl.bindTexture(gl.TEXTURE_2D, elevation)
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      x,
      y,
      width,
      height,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels,
    )
  }
  function applyDetail(
    tile: Tile,
    [img, file, tint, shade]: Awaited<ReturnType<typeof detailLayers>>,
  ) {
    if (disposed) {
      img.close()
      tint?.close()
      shade?.close()
      return
    }
    patch(img, tile.origin!)
    if (tint) imagery.set(tile.id, texture(tint))
    if (shade) shadows = texture(shade, true)
    if (file) {
      const { data, triangles } = meshData(region, file)
      mine = prepare(data, triangles, [3, 3])
    }
    ready.add(tile.id)
    addLines(rivers)
  }
  function loadDetail(tile: Tile) {
    started.add(tile.id)
    detailLayers(tile, signal)
      .then((layers) => applyDetail(tile, layers))
      .catch(() => {
        failed.add(tile.id)
        refresh()
      })
  }
  try {
    if (first && initial) {
      started.add(first.id)
      applyDetail(first, initial)
    } else addLines(rivers)
  } catch (error) {
    dispose()
    throw error
  }

  function dispose() {
    disposed = true
    cancelAnimationFrame(stop)
    cancelAnimationFrame(motion)
    observer.disconnect()
    document.removeEventListener('visibilitychange', schedule)
    canvasBase.dispose()
    arrays.forEach((vao) => gl.deleteVertexArray(vao))
    buffers.forEach((buf) => gl.deleteBuffer(buf))
    textureList.forEach((tex) => gl.deleteTexture(tex))
    for (const program of [land, streams, buildings])
      gl.deleteProgram(program.id)
  }
  return { draw, dispose, sector }
}
