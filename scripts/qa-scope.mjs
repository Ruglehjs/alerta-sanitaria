import { execFileSync } from 'node:child_process'

const repository = 'Ruglehjs/alerta-sanitaria'
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    timeout: 3000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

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
    const header = read('cat-file', '-p', 'HEAD').split('\n\n', 1)[0]
    const tree = header.match(/^tree ([a-f0-9]{40})$/m)?.[1]
    const parents = [...header.matchAll(/^parent ([a-f0-9]{40})$/gm)]
    if (!tree || parents.length !== 2) return 'completa'
    const head = parents[1][1]
    const response = await request(
      'https://api.github.com/repos/' +
        repository +
        '/actions/workflows/pages.yml/runs?event=pull_request&head_sha=' +
        head +
        '&per_page=1',
      { signal: AbortSignal.timeout(3000), redirect: 'error' },
    )
    if (!response.ok) return 'completa'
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
  } catch {
    // Una consulta opcional fallida nunca equivale a una validación aprobada.
  }
  return 'completa'
}
