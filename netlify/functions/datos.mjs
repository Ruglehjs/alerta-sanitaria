import { latest } from '../store.mjs'
export default async function data(request) {
  const name = new URL(request.url).pathname.split('/').at(-1)
  const { snapshot, csv, revision } = await latest()
  if (name === 'busqueda.json') {
    const { searchIndex } = await import('../../.server/entry-server.js')
    const data = { ...JSON.parse(snapshot), checkedAt: revision.checkedAt }
    return Response.json(searchIndex(data), {
      headers: {
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Netlify-CDN-Cache-Control': 'public, s-maxage=300',
      },
    })
  }
  const isCSV = name === 'mediciones.csv'
  const body = isCSV
    ? csv
    : name === 'snapshot.json'
      ? snapshot
      : JSON.stringify(revision, null, 2) + '\n'
  return new Response(body, {
    headers: {
      'Content-Type':
        (isCSV ? 'text/csv' : 'application/json') + '; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      ...(isCSV
        ? { 'Content-Disposition': 'attachment; filename="mediciones.csv"' }
        : {}),
    },
  })
}
export const config = {
  path: [
    '/series/busqueda.json',
    '/data/busqueda.json',
    '/data/mediciones.csv',
    '/data/revision.json',
    '/data/snapshot.json',
  ],
  preferStatic: false,
}
