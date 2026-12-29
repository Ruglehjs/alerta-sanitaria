import { assess, referenceFor } from '@/irrigation'

// Tablas de las campañas anteriores. Un valor sin cuantificar o sin norma
// comparable conserva su signo y no se marca como un exceso.
export function IrrigationCell({
  code,
  value,
}: {
  code: string
  value: string | null
}) {
  const guide = referenceFor({ code, unit: code === 'ph' ? '' : 'mg/L' })
  const result = assess(guide, value)
  const high = result.level === 'high'
  return (
    <td className="text-right" data-level={high ? 'high' : undefined}>
      {value ?? 'Sin cifra'}
      {high && (
        <small className="block">
          {result.label}
          <span className="sr-only"> · Riego · {guide.label}</span>
        </small>
      )}
    </td>
  )
}
