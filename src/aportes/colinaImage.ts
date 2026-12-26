import { chartCanvas } from './lienzo'
import {
  colinaPath,
  describe,
  format,
  type Moment,
  type Record2019,
} from './colina'

export async function colinaImage(data: Record2019, at: Moment) {
  const { ctx, color, first, second, ink, muted, text, line, png } =
    await chartCanvas()
  const { when, readings, unit, detail } = describe(data, at)
  text('ALERTA SANITARIA', 64, 92, 48, ink, 520, true)
  text('ARCHIVO HISTÓRICO', 665, 89, 28, first, 351)
  line(64, 135, 1016, 135)
  text('Archivos filtrados de Anglo American', 64, 197, 35, first)
  text('REBALSE EN COLINA', 64, 308, 94, ink, 952, true)
  text(when + ' · Estación SAR 2', 64, 370, 34, muted)
  for (const [i, r] of readings.entries()) {
    const x = 64 + 490 * i
    text(r.name, x, 451, 33, muted)
    text(
      format(r.value) + ' ' + unit,
      x,
      538,
      75,
      i ? second : first,
      460,
      true,
    )
  }
  text(detail, 64, 602, 31, muted)
  const x = (i: number) => 150 + (830 * i) / (data.acumulado.length - 1)
  const y = (n: number) => 938 - (280 * n) / 1000000
  for (const tick of [0, 250, 500, 750, 1000]) {
    line(150, y(tick * 1000), 980, y(tick * 1000))
    text(
      tick === 1000 ? '1.000' : String(tick),
      64,
      y(tick * 1000) + 8,
      24,
      muted,
      76,
    )
  }
  if (!at.flow)
    line(
      150,
      y(data.capacidad * 1000),
      980,
      y(data.capacidad * 1000),
      color('chart-limit'),
      true,
    )
  line(x(at.second), 658, x(at.second), 938, muted, true)
  for (const [j, values] of (at.flow
    ? [data.entrada, data.salida]
    : [data.acumulado]
  ).entries()) {
    ctx.strokeStyle = ctx.fillStyle = j ? second : first
    ctx.beginPath()
    ctx.setLineDash(j ? [12, 8] : [])
    ctx.lineWidth = 4
    values.forEach((v, i) => ctx.lineTo(x(i), y(v)))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x(at.second), y(values[at.second]), 12, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const [i, v] of ['23:30', '23:45', '00:00', '00:15'].entries())
    text(v, x(i * 900) - 32, 978, 25, muted)
  text(
    at.flow
      ? 'Entrada en línea continua · Salida en línea discontinua'
      : 'Línea discontinua · Capacidad de contención de 428,7 m³',
    64,
    1047,
    28,
  )
  text(
    at.flow
      ? 'Caudales de entrada y salida del estanque.'
      : 'Volumen calculado de agua de proceso.',
    64,
    1132,
    34,
  )
  text('Se desconoce cuánto llegó al río Colina.', 64, 1176, 34)
  line(64, 1220, 1016, 1220)
  text(
    'Presentación 50, lámina 10 · Gráfico 1 · Copia sin certificar',
    64,
    1270,
    27,
    muted,
  )
  text('alertasanitaria.cl' + colinaPath(at), 64, 1312, 24, muted)
  return png()
}
