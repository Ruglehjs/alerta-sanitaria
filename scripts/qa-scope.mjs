import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const repository = 'Ruglehjs/alerta-sanitaria'
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    timeout: 3000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

// Si la API no responde, Git permite verificar la solicitud sin descargar
// sus archivos. El repositorio temporal no comparte objetos con el checkout.
function matchesPull(read, subject, head, tree, base) {
  const number =
    subject.match(/\(#([1-9]\d*)\)$/)?.[1] ||
    subject.match(/^Merge pull request #([1-9]\d*) from /)?.[1]
  if (!number) return false
  const dir = mkdtempSync(join(tmpdir(), 'alerta-pr-'))
  try {
    const run = (...args) => read('-C', dir, ...args)
    run('init', '--bare', '--quiet')
    run(
      'fetch',
      '--quiet',
      '--no-tags',
      '--depth=1',
      '--no-recurse-submodules',
      '--filter=tree:0',
      'https://github.com/' + repository + '.git',
      'refs/pull/' + number + '/head',
    )
    if (run('rev-parse', 'FETCH_HEAD').trim() !== head) return false
    const [files, parent, next] = run('cat-file', '-p', head).split('\n', 3)
    return (
      files === 'tree ' + tree &&
      parent === 'parent ' + base &&
      next.startsWith('author ')
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export async function qaScope(env = process.env, read = git, request = fetch) {
  try {
    // El servicio genera únicamente la inserción de noticias ya aprobadas.
    if (
      !env.GITHUB_ACTIONS &&
      env.STATE_DIRECTORY === '/var/lib/alerta-sanitaria-pruebas'
    ) {
      return read('status', '--porcelain=v1', '--untracked-files=all') ===
        'M  src/reports.ts\n'
        ? 'noticias'
        : 'completa'
    }
    if (
      env.GITHUB_ACTIONS !== 'true' ||
      env.GITHUB_EVENT_NAME !== 'push' ||
      env.GITHUB_REF !== 'refs/heads/main' ||
      env.GITHUB_REPOSITORY !== repository ||
      read('rev-parse', 'HEAD').trim() !== env.GITHUB_SHA
    )
      return 'completa'

    // El checkout de Actions es superficial. El objeto de integración conserva
    // los dos padres y el árbol aunque no se hayan descargado sus antecesores.
    const [header, message] = read('cat-file', '-p', 'HEAD').split('\n\n', 2)
    const tree = header.match(/^tree ([a-f0-9]{40})$/m)?.[1]
    const parents = [...header.matchAll(/^parent ([a-f0-9]{40})$/gm)]
    if (!tree || parents.length !== 2) return 'completa'
    const head = parents[1][1]
    const response = await request(
      'https://api.github.com/repos/' +
        repository +
        '/actions/workflows/pages.yml/runs?event=pull_request&head_sha=' +
        head +
        '&per_page=1&ts=' +
        Math.floor(Date.now() / 10000),
      {
        signal: AbortSignal.timeout(3000),
        redirect: 'error',
        headers: {
          'Cache-Control': 'no-cache',
          Accept: 'application/vnd.github+json',
        },
      },
    ).catch(() => null)
    if (!response?.ok) {
      console.log(
        'Consulta de la validación previa',
        response?.status ?? 'sin respuesta',
      )
      // El control obligatorio de GitHub sigue vigente. Esta vía solo evita
      // repetir el navegador al integrar un único commit sin cambios de base.
      return matchesPull(
        read,
        message?.split('\n')[0] || '',
        head,
        tree,
        parents[0][1],
      )
        ? 'integracion-git'
        : 'completa'
    }
    const [run] = (await response.json()).workflow_runs
    if (
      run?.repository?.full_name === repository &&
      run.head_repository?.full_name === repository &&
      run.path === '.github/workflows/pages.yml' &&
      run.event === 'pull_request' &&
      run.head_sha === head &&
      run.head_commit?.tree_id === tree &&
      run.status === 'completed' &&
      run.conclusion === 'success'
    )
      return 'integracion'
    console.log(
      'Sin validación previa coincidente',
      run?.status,
      run?.conclusion,
    )
  } catch (error) {
    console.log('No se pudo cotejar la integración', error.name)
  }
  return 'completa'
}
