import { Irrigation } from '@/components/Irrigation'
import { GatesReport, mapocho } from '@/components/MapochoReport'
import {
  gates,
  gatesResolution,
  governmentUpdate25,
  healthUpdate,
} from '@/sources'

export function CanalDetails() {
  return (
    <details className="ex-fold ex-canals">
      <summary>Resultados de los cuatro canales</summary>
      <Irrigation />
    </details>
  )
}

export function GateDetails({ opened = false }: { opened?: boolean }) {
  return (
    <details className="ex-fold ex-gates" open={opened}>
      <summary>Riego y captaciones</summary>
      <div className="ex-provenance">
        <GatesReport />
        <div className="ex-links">
          <a target="_blank" rel="noreferrer" href={mapocho.url}>
            Reporte Mapocho · DGA
          </a>
          <a target="_blank" rel="noreferrer" href={healthUpdate}>
            Minsal · Autorización del 24 dic
          </a>
          <a target="_blank" rel="noreferrer" href={governmentUpdate25}>
            Gobierno · Confirmación del 25 dic
          </a>
          <a href="/mediciones?estudio=pre">Ver los cuatro canales</a>
        </div>
        <p>
          El 19 de diciembre de 2026, la Dirección General de Aguas (DGA) ordenó
          cerrar las bocatomas del río San Francisco y de los cauces, canales y
          sistemas que reciben sus aguas. La medida rige desde la notificación
          de la resolución.
        </p>
        <p>
          La orden no identifica qué cultivos recibieron esa agua ni determina
          la calidad del agua potable de la red.
        </p>
        <div className="ex-links">
          <a href={gatesResolution} target="_blank" rel="noreferrer">
            Res. Ex. DGA RMS N.º 2425 · PDF
          </a>
          <a href={gates} target="_blank" rel="noreferrer">
            Comunicado de la DGA · 20 dic 2026
          </a>
        </div>
      </div>
    </details>
  )
}
