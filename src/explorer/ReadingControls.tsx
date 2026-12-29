import type { ReactNode } from 'react'
import {
  RiAlertLine,
  RiArrowDropDownLine,
  RiCheckLine,
  RiInformationLine,
} from '@remixicon/react'

export function ViewModes({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div
      className="ex-modes"
      role="group"
      aria-label={label}
      onClickCapture={({ target }) => {
        // Safari no enfoca el botón al tocarlo. Mantener el foco aquí
        // permite cambiar de vista sin volver al inicio del gráfico.
        if (target instanceof Element)
          target.closest('button')?.focus({ preventScroll: true })
      }}
    >
      {children}
    </div>
  )
}

export function InlineChoice({
  label,
  choices,
  value,
  onPick,
  caption,
}: {
  label: string
  choices: [string, string][]
  value: string
  caption?: string
  onPick: (value: string) => void
}) {
  const current = choices.find(([key]) => key === value)?.[1]
  if (choices.length < 2)
    return (
      <span key={value} title={caption && current}>
        {caption ?? current}
      </span>
    )
  return (
    <label className="ex-choice">
      <span key={value} title={caption && current}>
        {caption ?? current}
      </span>
      <RiArrowDropDownLine aria-hidden />
      <select
        aria-label={label}
        title={caption && current}
        value={value}
        onChange={(e) => onPick(e.target.value)}
      >
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ReadingSummary({
  title,
  detail,
  tone,
  unit,
  network = false,
  children,
}: {
  title: string
  detail: string
  tone: 'above' | 'within' | 'neutral'
  unit: string
  network?: boolean
  children: ReactNode
}) {
  const Icon =
    tone === 'above'
      ? RiAlertLine
      : tone === 'within' && !network
        ? RiCheckLine
        : RiInformationLine
  return (
    <div className="ex-reading" data-tone={tone}>
      <div className="ex-verdict">
        <strong>
          <Icon aria-hidden />
          {title}
        </strong>
        <span>{detail}</span>
      </div>
      <span className="ex-number">
        {children}
        {unit && (
          <>
            {' '}
            <small>{unit}</small>
          </>
        )}
      </span>
    </div>
  )
}
