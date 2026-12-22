import { jwtVerify, createRemoteJWKSet } from 'jose'
import { createHash } from 'node:crypto'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import schema from '../../public/data/schema.json' with { type: 'json' }
import { readCurrent, store, replace, unpack } from '../store.mjs'
const validate = addFormats(new Ajv({ strict: true })).compile(schema)
const issuer = 'https://token.actions.githubusercontent.com'
const jwks = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks'))
const audience = 'https://alerta-sanitaria.netlify.app/api/revisar'
const respond = (json, status = 200) =>
  Response.json(json, { status, headers: { 'Cache-Control': 'no-store' } })
async function authorized(request) {
  if (request.url !== audience) return false
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return false
  const { payload: p } = await jwtVerify(auth.slice(7), jwks, {
    issuer,
    audience,
    algorithms: ['RS256'],
    maxTokenAge: '6m',
  })
  return (
    p.repository_id === '1506406529' &&
    p.repository_owner_id === '98336104' &&
    p.ref === 'refs/heads/main' &&
    p.workflow_ref ===
      'Ruglehjs/alerta-sanitaria/.github/workflows/revision.yml@refs/heads/main' &&
    ['schedule', 'workflow_dispatch'].includes(p.event_name)
  )
}
export default async function update(request) {
  if (request.method === 'GET') {
    const { data } = await readCurrent(store())
    return respond({ snapshot: data.snapshot, revision: data.revision })
  }
  if (request.method !== 'POST') return respond({}, 405)
  if (!(await authorized(request).catch(() => false))) return respond({}, 403)
  let data
  try {
    const body = await request.text()
    if (body.length > 4 * 1024 * 1024) return respond({}, 413)
    data = unpack(Buffer.from(body, 'base64'))
    const {
      snapshot,
      csv,
      revision: { checkedAt, version },
    } = data
    const parsed = JSON.parse(snapshot)
    if (
      Object.keys(data).sort().join() !== 'csv,revision,snapshot' ||
      Object.keys(data.revision).sort().join() !== 'checkedAt,version' ||
      !/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(checkedAt) ||
      !(Math.abs(Date.now() - Date.parse(checkedAt)) < 900000) ||
      !validate(parsed) ||
      createHash('sha256').update(snapshot).digest('hex') !== version ||
      typeof csv !== 'string' ||
      !csv.startsWith('fecha_utc,fecha_chile,') ||
      csv.trim().split('\n').length !== parsed.batches.length * 35 + 1 ||
      !parsed.batches.every(
        (b, i, a) => b.day <= b.published && (!i || b.day > a[i - 1].day),
      )
    )
      return respond({}, 422)
  } catch {
    return respond({}, 400)
  }
  return (await replace(store(), data))
    ? respond(data.revision)
    : respond({}, 409)
}
export const config = { path: '/api/revisar' }
