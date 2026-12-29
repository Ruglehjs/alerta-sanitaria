import { IntakeReport } from '@/components/MapochoReport'
import { Topics } from '@/components/Topics'
import { RiverUpdates } from '@/components/RiverUpdates'
import type { Actualidad } from '@/actualidad'

export default function River({ actualidad }: { actualidad?: Actualidad }) {
  return (
    <>
      <RiverUpdates items={actualidad} />
      <details className="intakeHistory">
        <summary>Lecturas de San Enrique y canales de riego</summary>
        <IntakeReport />
      </details>
      <Topics />
    </>
  )
}
