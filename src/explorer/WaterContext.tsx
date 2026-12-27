import morning from '../../public/data/riego-2026-12-25-c38.json'
import evening from '../../public/data/riego-2026-12-25-c39.json'
import previous from '../../public/data/riego-2026-12-23-c26.json'
import { date, hour } from '@/data'
import { Irrigation } from '@/components/Irrigation'
import { GatesReport, mapocho } from '@/components/MapochoReport'
import {
  gates,
  gatesResolution,
  governmentUpdate25,
  governmentUpdate26,
  healthUpdate,
  healthUpdate26,
} from '@/sources'

export function CanalDetails() {
  return (
    <details className="ex-fold ex-canals">
      <summary>Resultados por campaña de riego</summary>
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
        <p>
          ACHIPIA usa un calendario general de cierre del 21 hasta la noche del
          25. El Gobierno informó que Mallarauco reabrió el 24. Ese calendario
          no permite fijar la hora de apertura de cada compuerta.
        </p>
        <p>
          El aviso que pedía evitar el riego con agua de los canales afectados
          figuraba en el Reporte Mapocho del 26. El 27 ya no se mostraba. Para
          un predio específico, confirma las instrucciones con la autoridad.
        </p>
        <div className="ex-links">
          <a target="_blank" rel="noreferrer" href={mapocho.balance27}>
            Gobierno · Estado del riego al 27 dic
          </a>
          <a target="_blank" rel="noreferrer" href={governmentUpdate26}>
            Gobierno · Reapertura de las 19 bocatomas
          </a>
          <a target="_blank" rel="noreferrer" href={healthUpdate26}>
            Minsal · Alcance del 26 dic
          </a>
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
          sistemas que reciben sus aguas. Esa resolución establecía que el
          cierre comenzaba con la notificación.
        </p>
        <p>
          La reapertura no indica qué cultivos recibieron esa agua ni permite
          evaluar el agua potable de la red.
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

const point =
  '/mediciones?estudio=anam&punto=Bocatoma+Las+Mercedes&fecha=' + morning.day
const minute = morning.source.pdf

export function IrrigationFindings() {
  const [mn, cu, cd] = morning.sites[0].samples[0].values
  const [last] = evening.sites[0].samples[0].values
  return (
    <>
      <p>
        En la bocatoma de Las Mercedes, el manganeso total seguía sobre los 0,20
        mg/L para riego el 25 de diciembre. ANAM midió {mn} mg/L a las 05:40 y{' '}
        {last} mg/L en la tarde. ACHIPIA no precisó la hora de la segunda toma.
        Ambas son anteriores a la reapertura.
      </p>
      <p>
        En la mañana, el cadmio total fue de {cd} mg/L, bajo el límite de 0,010
        mg/L para riego. Para el cobre, ACHIPIA compara {cu} mg/L con 0,20 mg/L.
        La cifra es mayor, pero el texto de la toma no identifica la fracción.
      </p>
      <div className="ex-links">
        <a className="link" href={point + '&parametro=mn&vista=tabla'}>
          Ver las dos tomas
        </a>
        <a className="link" href={point + '&parametro=cux'}>
          Ver cobre
        </a>
        <a className="link" href={point + '&parametro=cd'}>
          Ver cadmio
        </a>
        <a
          className="link"
          href={minute + '#page=8'}
          target="_blank"
          rel="noreferrer"
        >
          Minuta 15 · pp. 8 y 9
        </a>
      </div>
      <h3>Qué falta por conocer</h3>
      <p>
        La minuta resume 788 filas de análisis de cinco campañas. Un análisis de
        varios metales aporta varias filas por muestra. El índice público no
        incluye la planilla ni los certificados de ANAM para identificar cada
        resultado por punto y hora.
      </p>
      <p>
        En las 14 muestras de la tarde (C39) faltaban arsénico, cadmio, cobre,
        plomo y zinc. El canal Esperanza Bajo estaba seco desde el 23. Eso no
        indica una concentración de cero. La minuta no incluye tomas posteriores
        a la reapertura.
      </p>
      <p>
        Según ACHIPIA, superaron los 0,20 mg/L de la NCh 1333 para riego 40 de
        48 resultados cuantificados de manganeso total y 26 de 35 de cobre
        total. El máximo de manganeso de 1,18 mg/L en Mallarauco no tiene hora
        ni punto preciso en ese resumen.
      </p>
      <div className="ex-links">
        <a
          className="link"
          href={minute + '#page=6'}
          target="_blank"
          rel="noreferrer"
        >
          Campañas y vacíos · pp. 6 y 7
        </a>
        <a
          className="link"
          href={minute + '#page=11'}
          target="_blank"
          rel="noreferrer"
        >
          Recuento · p. 11
        </a>
      </div>
      <h3>Qué corrigió ACHIPIA en Mallarauco</h3>
      <p>
        ACHIPIA corrigió la evaluación de Mallarauco del reporte especial del
        24. Atribuyó la baja en el canal a la sedimentación en agua retenida
        durante el cierre. Retiró de su modelo la reducción que había supuesto
        para el agua en circulación. En la bocatoma cita 0,30 mg/L de manganeso
        y 0,27 mg/L de cobre sin hora de toma. Dentro del canal, el 23 por la
        mañana, el manganeso total había sido de 0,081 mg/L.
      </p>
      <p>
        El cuadro de la minuta 15 corrige la probabilidad estimada de superar el
        límite de manganeso para riego. En Mallarauco pasó de 2,2 % a 44,9 % y
        en Lo Aguirre de 66,8 % a 44,8 %. La minuta 14 pública agrupaba ambos
        canales. Para Las Mercedes, el modelo del 25 por la mañana estima 68,5 %
        para manganeso y 61,5 % para cobre.
      </p>
      <p>
        Estos porcentajes se refieren al agua de riego. No indican la
        probabilidad de enfermar. ACHIPIA evalúa por separado el cadmio en la
        dieta. Las tomas de agua por sí solas no determinan la inocuidad de una
        cosecha.
      </p>
      <div className="ex-links">
        <a
          className="link"
          href={minute + '#page=20'}
          target="_blank"
          rel="noreferrer"
        >
          Rectificación · p. 20
        </a>
        <a
          className="link"
          href={minute + '#page=10'}
          target="_blank"
          rel="noreferrer"
        >
          Modelo · pp. 9 y 10
        </a>
        <a
          className="link"
          href={previous.source.pdf + '#page=12'}
          target="_blank"
          rel="noreferrer"
        >
          Minuta 14 · p. 12
        </a>
        <a
          className="link"
          href="/mediciones?estudio=anam&punto=Mallarauco&parametro=mn&fecha=2026-12-23"
        >
          Ver el canal Mallarauco
        </a>
      </div>
      <p>
        La minuta 15 está fechada el {date(morning.source.dated)}. La
        consultamos el {date(morning.source.checkedAt)} a las{' '}
        {hour(morning.source.checkedAt)} h de Chile. El índice no precisa la
        fecha de publicación.
      </p>
    </>
  )
}
