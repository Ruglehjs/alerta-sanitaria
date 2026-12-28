import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import {
  RiArrowRightLine,
  RiLink,
  RiFileTextLine,
  RiEditLine,
  RiArrowDownLine,
} from '@remixicon/react'
import { remember } from './conversation'
import { scopes } from './orientation'
import { suggestions } from './suggestions'
import { AskMark } from './Question'
import { ChatForm } from './ChatForm'
import {
  chileDay,
  questionPlan,
  readIntent,
  readExplanation,
  selectExplanation,
  selectPassage,
  understand,
  type Plan,
  type Turn,
} from './passages'
import { guidance } from './guidance'
import { labels, passageId, type Entry, type Index } from './model'

export { prepare } from './model'

type Follow = (event: MouseEvent<HTMLAnchorElement>) => void
type Result = Plan & { fallback?: boolean; explanation?: Entry }
export type Exchange = Turn & { answer: Result }

function restore(
  index: Index,
  question: string,
  params: URLSearchParams,
): Result {
  const intent = readIntent({
    modo: params.get('modo'),
    buscar: params.get('tema'),
    periodo: params.get('periodo'),
    serie: params.get('serie'),
    anchor: params.get('desde'),
    scope: params.get('contexto'),
  })
  const citations = params.get('citas')
  if (intent?.modo === 'tema' && citations !== null)
    intent.citations = citations ? citations.split(',', 4) : []
  const date = params.get('corte')
  const plan = questionPlan(
    index,
    question,
    intent ?? undefined,
    date &&
      readIntent({ modo: 'tema', buscar: '', periodo: date }) &&
      date.includes('-')
      ? date
      : undefined,
  )
  const selected = params.get('ficha')
  if (plan.digest)
    return {
      ...plan,
      explanation: readExplanation(index, plan, params.get('concepto')),
    }
  return {
    ...plan,
    options: selected
      ? plan.options.filter((e) => e.href === selected)
      : plan.approximate
        ? []
        : plan.options.slice(0, 1),
  }
}

function Statement({
  entry,
  follow,
  compact = false,
  table = false,
}: {
  entry: Entry
  follow: Follow
  compact?: boolean
  table?: boolean
}) {
  const heading = useId()
  const [amount, ...comparison] = entry.detail?.split(' · ') ?? []
  const measurement = !!entry.measure
  const [stamp, ...source] = entry.meta.split(' · ')
  return (
    <div className="askStatement">
      <h3 id={heading}>{entry.title}</h3>
      <p className="askMeta">
        {measurement ? (
          <>
            <time dateTime={entry.day}>{stamp}</time>
            {source.length > 0 && ' · ' + source.join(' · ')}
          </>
        ) : (
          <>
            {entry.group === 'aportes' && 'Aporte ciudadano · '}
            {entry.meta}
          </>
        )}
      </p>
      {measurement ? (
        <p className="askValue">
          <strong>{amount}</strong> {comparison.join(' · ')}
        </p>
      ) : (
        (!compact || (entry.group === 'secciones' && !!entry.day)) && (
          <p>{entry.excerpt}</p>
        )
      )}
      {entry.measure?.area === 'captacion' && (
        <p className="askMeta">
          Agua cruda antes de tratarla. Una toma aislada no confirma que se haya
          retomado la captación.
        </p>
      )}
      <div className="askCitations">
        <a
          className="chatSource"
          aria-describedby={heading}
          href={table ? entry.href + '&vista=tabla' : entry.href}
          onClick={follow}
        >
          {table
            ? 'Ver tabla'
            : measurement
              ? 'Ver medición'
              : 'Ver en el sitio'}{' '}
          <RiArrowRightLine size={17} aria-hidden />
        </a>
        {entry.document && (
          <a
            href={entry.document}
            aria-describedby={heading}
            target="_blank"
            rel="noreferrer"
          >
            <RiFileTextLine size={17} aria-hidden />{' '}
            {table ? 'Fuente de la toma' : 'Fuente original'}
            <span className="sr-only"> (otra pestaña)</span>
          </a>
        )}
        {entry.referenceLink && (
          <a href={entry.referenceLink[1]} target="_blank" rel="noreferrer">
            <RiFileTextLine size={17} aria-hidden /> {entry.referenceLink[0]}
            <span className="sr-only"> (otra pestaña)</span>
          </a>
        )}
      </div>
    </div>
  )
}

function heading(answer: Result | null) {
  if (!answer) return 'Consultando las fuentes'
  if (answer.mode === 'seguridad') return 'Sobre el consumo de agua'
  if (answer.mode === 'orientar') return 'Puedes empezar por aquí'
  if (answer.mode === 'contexto')
    return answer.options[0]?.terms
      ? 'En palabras simples'
      : 'Para entender el caso'
  if (!answer.options.length) return 'Sin evidencia suficiente'
  if (answer.mode === 'fuente') return 'Fuente de la respuesta'
  if (
    answer.citations ||
    (answer.digest && answer.options[0].group === 'aportes')
  )
    return 'Lo que dicen las fuentes'
  if (answer.mode === 'tema' && answer.digest) return 'Cómo leer estos datos'
  if (answer.mode === 'resumen') return 'Novedades del sitio'
  if (answer.mode === 'excesos') return 'Recuento de mediciones'
  if (answer.mode === 'evolucion') return 'Comparación de mediciones'
  if (answer.mode === 'analisis') return 'Cómo leer esta toma'
  const first = answer.options[0]
  return first.measure ? 'Medición publicada' : labels[first.group]
}

function Reply({
  result,
  follow,
  question,
  index,
}: {
  result: Result | null
  follow: Follow
  question: string
  index: Index
}) {
  const help = useMemo(
    () => result && guidance(index, question, result, chileDay()),
    [index, question, result],
  )
  return (
    <>
      <div className="askByline">
        <AskMark />
        {help?.heading ?? heading(result)}
        {!result && (
          <span className="askProgress" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      {result && (
        <>
          {result.scope && result.options.length > 0 && (
            <p className="askMeta">{scopes[result.scope]}</p>
          )}
          {result.note && <p className="askCount">{result.note}</p>}
          {result.explanation && (
            <p className="askMeta">
              {result.explanation.excerpt}{' '}
              <a
                className="link"
                href={result.explanation.href}
                onClick={follow}
              >
                Ver en el glosario
              </a>
            </p>
          )}
          {result.options.map((entry) => (
            <Statement
              key={entry.href}
              entry={entry}
              follow={follow}
              compact={result.digest && result.mode === 'resumen'}
              table={
                result.mode === 'excesos' &&
                entry.href.startsWith('/mediciones?')
              }
            />
          ))}
          {result.fallback && result.options.length > 0 && (
            <p className="askMeta">
              La IA no está disponible. La respuesta usa la búsqueda local del
              sitio.
            </p>
          )}
          {help && (
            <>
              <p className="askCount">{help.note}</p>
              {help.related && (
                <Statement entry={help.related} follow={follow} />
              )}
              <div className="askCitations">
                {help.links.map(([label, href]) =>
                  href.startsWith('https://') ? (
                    <a
                      key={href}
                      className="chatSource"
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {label}
                      <span className="sr-only"> (otra pestaña)</span>
                    </a>
                  ) : (
                    <a
                      key={href}
                      className="chatSource"
                      href={href}
                      onClick={follow}
                    >
                      {label} <RiArrowRightLine size={17} aria-hidden />
                    </a>
                  ),
                )}
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}

function CopyLink() {
  const [message, setMessage] = useState('Copiar enlace')
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      setMessage('Enlace copiado')
    } catch {
      setMessage('Copia la URL del navegador')
    }
  }
  return (
    <button type="button" onClick={copy}>
      <RiLink size={16} aria-hidden />
      <span aria-live="polite">{message}</span>
    </button>
  )
}

export function Answer({
  question,
  index,
  submitted,
  params,
  follow,
  ask,
}: {
  question: string
  index: Index
  submitted: boolean
  params: URLSearchParams
  follow: Follow
  ask: (q: string, turns: Exchange[]) => void
}) {
  // Mantener el formulario montado al agregar turnos conserva el teclado móvil.
  function initial() {
    const past: Exchange[] = history.state?.turns ?? []
    const result: Result | null = submitted
      ? null
      : {
          ...restore(index, question, params),
          fallback: history.state?.fallback,
        }
    return { params, past, result }
  }
  const [thread, setThread] = useState(initial)
  if (thread.params !== params) setThread(initial())
  const { result, past } = thread
  const section = useRef<HTMLDivElement>(null)
  const followup = useRef<HTMLTextAreaElement>(null)
  const [draftBeforeEdit, setDraftBeforeEdit] = useState<string>()
  const editing = draftBeforeEdit !== undefined
  const [above, setAbove] = useState(false)
  const questions = useMemo(
    () => (result ? suggestions(index, question, result, past) : []),
    [index, question, result, past],
  )

  useEffect(() => {
    if (!submitted) return
    const controller = new AbortController()
    const { signal } = controller
    async function run() {
      const cover = history.state?.chatContext ?? ''
      const intent = await understand(
        index,
        question,
        cover,
        past,
        signal,
        history.state?.chatSource,
      )
      if (signal.aborted) return
      const plan = questionPlan(index, question, intent)
      const options = plan.options
      const rank =
        !plan.digest &&
        (options.length > 1 || (plan.approximate && options.length))
      const choice = rank
        ? await selectPassage(question, options, signal).catch(() => null)
        : 1
      if (signal.aborted) return
      const picked =
        choice === null && plan.approximate
          ? undefined
          : options[(choice ?? 1) - 1]
      const entries = plan.digest ? options : picked ? [picked] : []
      const explanation =
        plan.digest && !('suggested' in intent)
          ? await selectExplanation(index, question, plan, signal).catch(
              () => undefined,
            )
          : undefined
      if (signal.aborted) return
      const answer = {
        explanation,
        ...plan,
        options: entries,
        fallback: intent.offline || choice === null,
      }
      if (
        new URLSearchParams(location.hash.slice(1)).get('buscar') !== question
      )
        return
      const next = new URLSearchParams(params)
      next.set('modo', intent.modo)
      next.set('tema', intent.buscar)
      next.set('periodo', intent.periodo)
      if (intent.periodo) next.set('corte', chileDay())
      if (intent.serie) next.set('serie', intent.serie)
      if (intent.anchor) next.set('desde', intent.anchor)
      if (intent.scope) next.set('contexto', intent.scope)
      if (explanation)
        next.set('concepto', passageId(explanation, explanation.excerpt!))
      if (plan.citations) next.set('citas', plan.citations.join(','))
      else if (!plan.digest) next.set('ficha', picked?.href ?? 'ninguna')
      history.replaceState(
        { ...history.state, fallback: answer.fallback },
        '',
        '#' + next,
      )
      setThread({ params, past, result: answer })
    }
    void run().catch(() => {
      if (!signal.aborted)
        setThread({
          params,
          past,
          result: { ...restore(index, question, params), fallback: true },
        })
    })
    return () => controller.abort()
  }, [submitted, index, question, params, past])

  function showLatest(smooth: boolean) {
    const current = section.current!
    const scroll = current.closest<HTMLElement>('.chatScroll')!
    const top =
      current.getBoundingClientRect().top -
      scroll.getBoundingClientRect().top +
      scroll.scrollTop
    scroll.scrollTo({
      top,
      behavior:
        smooth && matchMedia('(prefers-reduced-motion: no-preference)').matches
          ? 'smooth'
          : 'instant',
    })
  }

  useLayoutEffect(() => {
    const current = section.current!
    if (!new URLSearchParams(location.hash.slice(1)).has('pregunta')) return
    const scroll = current.closest<HTMLElement>('.chatScroll')!
    const field = followup.current!
    const state = history.state ?? {}
    const saved = { ...state, draft: field.value }
    if (result) remember(location.hash, saved)
    let frame = 0
    if (!submitted) {
      field.value = state.draft ?? ''
      // showModal() instala el diálogo y su foco después del montaje del hijo.
      frame = requestAnimationFrame(() => {
        if (state.scroll != null) {
          scroll.scrollTop = state.scroll
          const link = scroll.querySelectorAll('a')[state.linkIndex]
          if (link && link.getAttribute('href') === state.result)
            link.focus({ preventScroll: true })
        } else showLatest(false)
        track()
      })
    } else if (
      !result ||
      current.getBoundingClientRect().top >=
        scroll.getBoundingClientRect().top - 8
    ) {
      showLatest(past.length > 0)
    }
    function track() {
      saved.scroll = scroll.scrollTop
      saved.draft = field.value
      setAbove(
        current.getBoundingClientRect().top >
          scroll.getBoundingClientRect().bottom - 160,
      )
    }
    track()
    scroll.addEventListener('scroll', track)
    field.addEventListener('input', track)
    return () => {
      cancelAnimationFrame(frame)
      scroll.removeEventListener('scroll', track)
      field.removeEventListener('input', track)
    }
  }, [result, params, submitted, past.length])
  function next(text: string) {
    if (!result || !text.trim()) return
    const entry = result.options[0]
    const field = followup.current!
    // Al tocar una sugerencia, conservar cualquier otra pregunta a medio escribir.
    if (field.value.trim() === text) field.value = ''
    field.focus({ preventScroll: true })
    setDraftBeforeEdit(undefined)
    ask(
      text,
      editing
        ? past
        : [
            ...past,
            {
              question,
              answer: result,
              topic: result.query,
              mode: result.mode,
              period: result.period,
              detail:
                result.note || entry?.detail || entry?.excerpt?.slice(0, 280),
              title:
                result.mode === 'resumen'
                  ? heading(result)
                  : (entry?.title ?? heading(result)),
              sources:
                result.digest && result.options.length > 1
                  ? result.options.map((e) => e.title.slice(0, 110))
                  : undefined,
              href: result.mode === 'resumen' ? undefined : entry?.href,
            },
          ].slice(-6),
    )
  }
  return (
    <>
      {past.map(({ question: text, answer }, i) => (
        <div className="askPast" key={i}>
          <p className="askBubble">{text}</p>
          {answer && (
            <div className="askReply">
              <Reply
                result={answer}
                follow={follow}
                question={text}
                index={index}
              />
            </div>
          )}
        </div>
      ))}
      <div
        className="askCurrent"
        ref={section}
        key={params.toString() + past.length}
      >
        <div className="askPrompt">
          <button
            className="askEdit"
            type="button"
            aria-label={'Editar pregunta. ' + question}
            title="Editar pregunta"
            onClick={() => {
              const field = followup.current!
              if (!editing) setDraftBeforeEdit(field.value)
              field.value = question
              field.focus({ preventScroll: true })
              field.select()
            }}
            disabled={!result}
          >
            <RiEditLine size={17} aria-hidden />
          </button>
          <p className="askBubble">{question}</p>
        </div>
        <section
          className="askAnswer askReply"
          aria-label="Respuesta con fuentes"
          aria-live="polite"
        >
          <Reply
            result={result}
            follow={follow}
            question={question}
            index={index}
          />
        </section>
        {result && (
          <div className="askLinks">
            {!editing && <span id="askNext">Preguntas sugeridas</span>}
            <CopyLink />
            {!editing && (
              <div
                className="askExamples"
                role="group"
                aria-labelledby="askNext"
              >
                {questions.map((text) => (
                  <button key={text} type="button" onClick={() => next(text)}>
                    {text}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="askComposer askContinue">
        {above && (
          <button
            type="button"
            className="askJump"
            aria-label="Ir a la última pregunta"
            onClick={() => showLatest(true)}
          >
            <RiArrowDownLine size={20} aria-hidden />
          </button>
        )}
        {editing && (
          <div className="askEditing">
            Editando la última pregunta
            <button
              type="button"
              onClick={() => {
                setDraftBeforeEdit(undefined)
                followup.current!.value = draftBeforeEdit
                followup.current!.focus()
              }}
            >
              Cancelar
            </button>
          </div>
        )}
        <ChatForm field={followup} busy={!result} send={next} />
        <p>La IA puede equivocarse. Revisa las fuentes.</p>
      </div>
    </>
  )
}
