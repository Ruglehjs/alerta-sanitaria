import { latest } from '../store.mjs'
export default async function data(request) {
  const name = new URL(request.url).pathname.split('/').at(-1)
  const { snapshot, csv, revision } = await latest()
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
  path: ['/data/mediciones.csv', '/data/revision.json', '/data/snapshot.json'],
  preferStatic: false,
}
