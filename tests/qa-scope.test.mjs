import assert from 'node:assert/strict'
import test from 'node:test'
import { qaScope } from '../scripts/qa-scope.mjs'

const repo = 'Ruglehjs/alerta-sanitaria'
const sha = (c) => c.repeat(40)
const env = {
  GITHUB_ACTIONS: 'true',
  GITHUB_EVENT_NAME: 'push',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_REPOSITORY: repo,
  GITHUB_SHA: sha('a'),
}
const approved = {
  head_sha: sha('c'),
  head_commit: { tree_id: sha('d') },
  event: 'pull_request',
  status: 'completed',
  conclusion: 'success',
  repository: { full_name: repo },
  head_repository: { full_name: repo },
  path: '.github/workflows/pages.yml',
}
const head = [
  'tree ' + sha('d'),
  'parent ' + sha('b'),
  'parent ' + sha('c'),
].join('\n')
const read = (command) => (command === 'rev-parse' ? sha('a') : head)
const response =
  (...runs) =>
  async () =>
    Response.json({ workflow_runs: runs })

test('Solo el mismo árbol aprobado por el flujo de la solicitud permite reducir la repetición', async () => {
  assert.equal(await qaScope(env, read, response(approved)), 'integracion')
  for (const changes of [
    { head_sha: sha('f') },
    { head_commit: { tree_id: sha('f') } },
    { event: 'push' },
    { head_repository: { full_name: 'otro/repo' } },
    { path: 'otra.yml' },
    { status: 'in_progress' },
    { conclusion: 'failure' },
  ]) {
    assert.equal(
      await qaScope(env, read, response({ ...approved, ...changes }, approved)),
      'completa',
    )
  }
  for (const overrides of [
    { GITHUB_EVENT_NAME: 'pull_request' },
    { GITHUB_REF: 'refs/heads/otra' },
    { GITHUB_SHA: sha('b') },
    { GITHUB_ACTIONS: undefined },
  ]) {
    assert.equal(
      await qaScope({ ...env, ...overrides }, read, response(approved)),
      'completa',
    )
  }
  for (const request of [
    response(),
    async () => {
      throw new Error('timeout')
    },
    async () => new Response('', { status: 404 }),
  ]) {
    assert.equal(await qaScope(env, read, request), 'completa')
  }
  const direct = (cmd) =>
    cmd === 'rev-parse' ? sha('a') : head.split('\nparent ' + sha('c'))[0]
  assert.equal(await qaScope(env, direct, response(approved)), 'completa')
})

test('El turno de noticias solo acorta la interfaz con la inserción preparada por Linux', async () => {
  const worker = { STATE_DIRECTORY: '/var/lib/alerta-sanitaria-pruebas' }
  const staged = 'M  src/reports.ts\n'
  assert.equal(await qaScope(worker, () => staged), 'noticias')
  for (const status of [
    '',
    ' M src/reports.ts\n',
    staged + '?? nuevo\n',
    staged + 'M  src/App.tsx\n',
  ]) {
    assert.equal(await qaScope(worker, () => status), 'completa')
  }
  assert.equal(await qaScope({}, () => staged), 'completa')
})

test('Con la API caída, Git debe confirmar la solicitud, su base y el árbol integrado', async () => {
  const unavailable = async () => new Response('', { status: 403 })
  const subject = head + '\n\nCambio del recolector (#29)\n'
  const parent = 'tree ' + sha('d') + '\nparent ' + sha('b') + '\nauthor A'
  const checkout =
    (ref = sha('c'), commit = parent) =>
    (cmd, ...args) => {
      if (cmd === 'rev-parse') return sha('a')
      if (cmd === 'cat-file') return subject
      assert.equal(cmd, '-C')
      switch (args[1]) {
        case 'init':
          return ''
        case 'fetch':
          assert.equal(args.at(-1), 'refs/pull/29/head')
          return ''
        case 'rev-parse':
          return ref
        case 'cat-file':
          return commit
      }
      throw new Error('Git inesperado')
    }
  assert.equal(await qaScope(env, checkout(), unavailable), 'integracion-git')
  assert.equal(
    await qaScope(env, checkout(), async () => {
      throw new Error('timeout')
    }),
    'integracion-git',
  )
  for (const read of [
    checkout(sha('a')),
    checkout(sha('c'), parent.replace(sha('d'), sha('e'))),
    checkout(sha('c'), parent.replace(sha('b'), sha('e'))),
    checkout(sha('c'), parent.replace('author A', 'parent ' + sha('a'))),
    () => {
      throw new Error('Git no disponible')
    },
  ]) {
    assert.equal(await qaScope(env, read, unavailable), 'completa')
  }
  for (const changes of [
    { conclusion: 'failure' },
    { status: 'in_progress' },
  ]) {
    assert.equal(
      await qaScope(env, checkout(), response({ ...approved, ...changes })),
      'completa',
    )
  }
})
