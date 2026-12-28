import { markKey, type Mark } from '@/readingMarks'

export function MarkKey({
  marks,
  range,
  atLimit,
}: {
  marks: Mark[]
  range: boolean
  atLimit: boolean
}) {
  const keys = markKey(marks, range, atLimit)
  if (!keys.length) return null
  return (
    <span className="markKeys">
      {keys.map(({ tone, text }) => (
        <span className="markKey" data-tone={tone} key={tone}>
          {text}
        </span>
      ))}
    </span>
  )
}
