// Canvas no conserva los metadatos de la foto. Un bloque iTXt guarda texto
// UTF-8 sin compresión, incluida la atribución, sin modificar los píxeles.
function textChunk(key: string, value: string) {
  const data = new TextEncoder().encode('iTXt' + key + '\0\0\0\0\0' + value)
  const chunk = new Uint8Array(data.length + 8)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length - 4)
  chunk.set(data, 4)
  let crc = 0xffffffff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  view.setUint32(data.length + 4, ~crc)
  return chunk
}

export async function png(
  canvas: HTMLCanvasElement,
  metadata: Record<string, string | undefined>,
) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (image) => (image ? resolve(image) : reject(Error('PNG no disponible'))),
      'image/png',
    ),
  )
  const chunks = Object.entries(metadata).flatMap(([key, value]) =>
    value ? [textChunk(key, value)] : [],
  )
  if (!chunks.length) return blob
  // La firma y el primer bloque (IHDR) siempre ocupan 33 bytes.
  return new Blob([blob.slice(0, 33), ...chunks, blob.slice(33)], {
    type: blob.type,
  })
}
