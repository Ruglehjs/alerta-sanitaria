import type { Coord } from '@/geo'
import type { Course, Region, Vec3 } from './geografia'

// La misma confluencia consta en las tablas 1 de ambos anexos del titular
// (2, p. 5 y 3, p. 2). E 375364, N 6328347, WGS 84, huso 19 sur.
// La conversión reproduce el vértice «Punto contacto con Río» del anexo 2.
export const junction: Coord = [-70.33682591596218, -33.17652907671141]

// Planilla 3.3, PuntosMonitoreo, filas 14 y 17. Entre las ventanas se
// dibuja una guía discontinua sin atribuir al túnel una ruta en superficie.
export const portals: [Coord, Coord] = [
  [-70.34100033830578, -33.19804043465889],
  [-70.34626766725074, -33.227231808562294],
]

const undirected = new Set([
  'cruces-1192016190-0',
  'cruces-1192016191-0',
  'maipo-825818542-0',
  'maipo-333740444-0',
  'loa-343963503-0',
  'loa-473371847-0',
  'loa-473371846-0',
  'loa-23012010-0',
  'aconcagua-1037948978-0',
  'choapa-456685135-0',
  'la-ligua-28773263-0',
])

const same = (a: Coord, b: Coord) => a[0] === b[0] && a[1] === b[1]

// Conservar intactas las geometrías que se descargan en Fuentes. Las dos
// bases cartográficas no coinciden cerca de la planta. Solo en la maqueta
// se ajusta el encuentro al punto informado, sin prolongar la conducción.
function display(line: Course, upstream?: Course): Course | undefined {
  const { id, role, points } = line
  // El agua sigue hacia el oeste de San Enrique. Basta el primer tramo
  // adicional hasta el límite visual del valle, sin agregar estaciones.
  if (line.westOfSanEnrique && id !== 'mapocho-313436483-233') return
  let path = points
  let kind = role
  if (id === 'dolores-1476125963-0') {
    path = [points[0], points[1], junction, ...points.slice(2)]
  } else if (role === 'disputada') {
    path = [...points.slice(0, -2), junction]
  } else if (id === 'dolores-1476125954-0') {
    path = [...points.slice(0, -1), portals[0]]
  } else if (id === 'dolores-1476125954-103') {
    path = [portals[1], ...points.slice(1)]
  } else if (role === 'uncertain') {
    if (id !== 'dolores-1476125954-24') return
    path = portals
    kind = 'tunnel'
  } else if (role === 'covered' && id !== 'blanco-1264089504-0') {
    // Usar solo pasos de la propia cartografía, nunca unir dos extremos
    // por proximidad. El sentido de un paso corto viene de la vía contigua.
    kind = upstream?.role === 'tributary' ? 'tributary' : 'main'
  }
  return {
    ...line,
    role: kind,
    points: path,
    wavesOnly:
      undirected.has(id ?? '') || kind === 'tunnel' || kind === 'covered',
  }
}

// Una sola cinta y una sola fase de corriente a través de los nodos de
// paso, incluso al cambiar el nombre del río. Las ramas se mantienen aparte.
export function network(lines: Course[]) {
  const result: Course[] = []
  let upstream: Course | undefined
  for (const raw of lines) {
    const next = display(raw, upstream)
    if (!next) continue
    upstream = next
    // Un afluente puede intercalarse en el archivo entre dos tramos del
    // mismo río. Se empalma por el nodo y el sentido, no por el índice.
    const before = result.find(
      (path) =>
        path.role === next.role &&
        path.wavesOnly === next.wavesOnly &&
        same(path.points.at(-1)!, next.points[0]),
    )
    if (before) {
      before.points = before.points.concat(next.points.slice(1))
    } else {
      result.push(next)
    }
  }
  return result
}

// Compartir el mismo eje en el relieve interactivo y en las vistas de
// respaldo. La altura se calcula también entre los nodos de la cartografía.
export function centerline(region: Region, line: Course): Vec3[] {
  const xyz: Vec3[] = []
  const spacing =
    line.role === 'disputada' || line.course === 'dolores' ? 0.012 : 0.024
  for (const p of line.points) {
    const b = region.point(p)
    const last = xyz.at(-1)
    if (last) {
      const distance = Math.hypot(b[0] - last[0], b[1] - last[1])
      if (distance < 0.00002) continue
      const steps = Math.ceil(distance / spacing)
      for (let j = 1; j < steps; j++) {
        const x = last[0] + (j * (b[0] - last[0])) / steps
        const y = last[1] + (j * (b[1] - last[1])) / steps
        xyz.push([x, y, region.height(x, y)])
      }
    }
    xyz.push(b)
  }
  return xyz
}
