import { execFile } from 'node:child_process'
import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { parseEnv, promisify } from 'node:util'

// Solo Vite. El perfil se aplica a este proceso hijo y no al despliegue.
async function wrangler(...command: string[]) {
  const { stdout } = await promisify(execFile)(
    'npm',
    [
      'exec',
      '--offline',
      '--yes',
      '--package=wrangler@4.176.2',
      '--',
      'wrangler',
      ...command,
    ],
    {
      timeout: 8000,
      env: {
        ...process.env,
        CLOUDFLARE_AUTH_PROFILE: 'alerta-ia',
        WRANGLER_HIDE_BANNER: 'true',
        WRANGLER_SEND_METRICS: 'false',
      },
    },
  )
  return stdout.trim()
}

async function credentials() {
  const { accounts } = JSON.parse(await wrangler('whoami', '--json'))
  if (accounts?.length !== 1)
    throw Error('Se requiere un perfil para una sola cuenta')
  return {
    account: accounts[0].id,
    token: await wrangler('auth', 'token'),
    expires: Date.now() + 10 * 60 * 1000,
  }
}

let session: Awaited<ReturnType<typeof credentials>> | undefined
let opening: ReturnType<typeof credentials> | undefined
let pending = 0

async function localSession() {
  if (!session || session.expires <= Date.now()) {
    opening ??= credentials().finally(() => {
      opening = undefined
    })
    session = await opening
  }
  return session
}

// Wrangler puede tardar varios segundos al iniciar. Preparar la sesión de
// pruebas no envía preguntas al modelo ni consume neuronas.
export async function prepareLocalAI() {
  if ((await localQuestionEnv()).AI) await localSession()
}

// SSH ejecuta un único comando fijo. Los textos se pasan como JSON por stdin.
function searchLinux(question: string, topic: string) {
  return new Promise<unknown>((resolve, reject) => {
    const child = execFile(
      'ssh',
      [
        '-T',
        '-o',
        'BatchMode=yes',
        '-o',
        'StrictHostKeyChecking=yes',
        '-o',
        'ConnectTimeout=5',
        'linux-server',
        'runuser -u alerta-rag -- /usr/bin/python3 -I -B /opt/alerta-rag/deploy/rag/query.py',
      ],
      { timeout: 7500, maxBuffer: 65536, encoding: 'utf8' },
      (error, stdout) => {
        if (error) return reject(error)
        try {
          resolve(JSON.parse(stdout))
        } catch {
          reject(Error('Respuesta inválida del índice'))
        }
      },
    )
    child.stdin?.on('error', reject)
    child.stdin?.end(JSON.stringify({ question, topic }))
  })
}

// La autorización de un ensayo sigue siendo temporal en equipos sin configurar.
export function testAllowance(setting: string, today: string) {
  const [date, amount = '4000', ...extra] = setting.trim().split(/\s+/)
  if (date !== today || extra.length || !/^\d+$/.test(amount)) return 0
  const limit = Number(amount)
  return limit >= 100 && limit <= 8000 ? limit : 0
}

export function localAllowance(
  mode: string | undefined,
  setting: string,
  today: string,
) {
  if (mode === undefined) return testAllowance(setting, today)
  // En modo continuo manda el cupo real de la cuenta Free. Solo su error
  // 3036 permite que el Worker use el respaldo configurado para este equipo.
  return mode === '1' ? Number.POSITIVE_INFINITY : 0
}

export function localRequest(address?: string, host?: string) {
  return (
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address ?? '') &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host ?? '')
  )
}

export async function localQuestionEnv() {
  const enabled = await readFile('.dev.vars.preguntas', 'utf8').catch(() => '')
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
  }).format(new Date())
  const {
    ALERTA_IA_LOCAL,
    ALERTA_IA_VERCEL,
    ALERTA_IA_NETLIFY,
    ALERTA_IA_SITIO,
    ALERTA_RAG_LINUX,
  } = parseEnv(await readFile('.env.ia-respaldo.local', 'utf8').catch(() => ''))
  const limit = localAllowance(ALERTA_IA_LOCAL, enabled, today)
  if (!limit) return {}
  return {
    AI: localAI(limit),
    ALERTA_IA_VERCEL,
    ALERTA_IA_NETLIFY,
    ALERTA_IA_SITIO,
    RAG: ALERTA_RAG_LINUX === '1' ? { search: searchLinux } : undefined,
  }
}

// Este cupo acota las pruebas de este equipo. No mide el uso de otras apps.
const clients = new Map<number, ReturnType<typeof createLocalAI>>()
function localAI(limit: number) {
  const cached = clients.get(limit)
  if (cached) return cached
  const client = createLocalAI(limit)
  clients.set(limit, client)
  return client
}

function createLocalAI(limit: number) {
  return {
    async run(model: string, params: object) {
      const large = model === '@cf/openai/gpt-oss-120b'
      if (!large && model !== '@cf/openai/gpt-oss-20b')
        throw Error('Modelo no habilitado')
      const day = new Date().toISOString().slice(0, 10)
      const log = '.cache/preguntas/uso-' + day + '.txt'
      await mkdir('.cache/preguntas', { recursive: true })
      const used = (await readFile(log, 'utf8').catch(() => ''))
        .split('\n')
        .reduce((n, v) => n + Number(v), 0)
      const reserve = large ? 250 : 100
      if (!(used + pending + reserve <= limit))
        throw Error('Cupo local agotado')
      pending += reserve
      try {
        const current = await localSession()
        const reply = await fetch(
          'https://api.cloudflare.com/client/v4/accounts/' +
            current.account +
            '/ai/run/' +
            model,
          {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + current.token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(params),
            signal: AbortSignal.timeout(10000),
          },
        )
        if (!reply.ok) {
          if (reply.status === 401) session = undefined
          if (reply.status === 429) {
            const error = await reply.json().catch(() => null)
            if (Number(error?.errors?.[0]?.code) === 3036)
              throw Error('3036: Cupo diario de Workers AI agotado')
          }
          throw Error('Workers AI ' + reply.status)
        }
        const { result } = await reply.json()
        await appendFile(log, String(result?.usage?.neurons ?? reserve) + '\n')
        return result
      } finally {
        pending -= reserve
      }
    },
  }
}
