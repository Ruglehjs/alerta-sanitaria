import { getStore } from '@netlify/blobs'
import { gzipSync, gunzipSync } from 'node:zlib'
import seed from '../.server/seed.js'

export const store = () =>
  getStore({ name: 'mediciones-v1', consistency: 'strong' })
const key = 'actual'
export const unpack = (bytes) =>
  JSON.parse(
    gunzipSync(bytes, { maxOutputLength: 32 * 1024 * 1024 }).toString(),
  )
export const baseline = () => unpack(Buffer.from(seed, 'base64'))
export async function readCurrent(storage) {
  const entry = await storage.getWithMetadata(key, { type: 'arrayBuffer' })
  if (!entry) return { data: baseline(), etag: null }
  return { data: unpack(Buffer.from(entry.data)), etag: entry.etag }
}
export async function latest() {
  try {
    return (await readCurrent(store())).data
  } catch (error) {
    console.error('Archivo de respaldo activo', error.name)
    return baseline()
  }
}
export async function replace(storage, incoming) {
  const { data, etag } = await readCurrent(storage)
  const old = JSON.parse(data.snapshot).batches,
    next = JSON.parse(incoming.snapshot).batches
  if (
    incoming.revision.checkedAt <= data.revision.checkedAt ||
    !old.every(
      (b, i) => b.day === next[i]?.day && b.published <= next[i].published,
    )
  )
    return false
  const bytes = gzipSync(JSON.stringify(incoming))
  if (!etag || data.revision.version !== incoming.revision.version) {
    await storage.set(
      'historial/' + data.revision.version,
      gzipSync(JSON.stringify(data)),
      { onlyIfNew: true },
    )
    await storage.set('historial/' + incoming.revision.version, bytes, {
      onlyIfNew: true,
    })
  }
  const result = await storage.set(
    key,
    bytes,
    etag ? { onlyIfMatch: etag } : { onlyIfNew: true },
  )
  return result.modified
}
