import morning from '../../public/data/riego-2026-12-25-c38.json'
import evening from '../../public/data/riego-2026-12-25-c39.json'
import nextMorning from '../../public/data/riego-2026-12-26-c40.json'
import latest from '../../public/data/riego-2026-12-26-c41.json'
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
          ACHIPIA corrigió el calendario del modelo. Considera cierre del 19 al
          24 y apertura desde el 25. Para la toma del 25 a las 05:40 (C38) es un
          supuesto. Clasifica C39 a C41 como abiertas. Salud autorizó Mallarauco
          el 24. La vigencia general desde el 25 no precisa la hora física de
          cada compuerta.
        </p>
        <p>
          El aviso que pedía evitar el riego con agua de los canales afectados
          figuraba en el Reporte Mapocho del 26. El 27 ya no se mostraba. Para
          un predio específico, confirma las instrucciones con la autoridad.
        </p>
        <div className="ex-links">
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.bcn.cl/leychile/navegar?idNorma=1232077"
          >
            DGA · Resolución 2469
          </a>
          <a
            target="_blank"
            rel="noreferrer"
            href={latest.source.pdf + '#page=8'}
          >
            ACHIPIA · Calendario revisado
          </a>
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
  '/mediciones?estudio=anam&punto=Bocatoma+Las+Mercedes&fecha=' + latest.day
const minute = morning.source.pdf
const revision = latest.source

export function IrrigationFindings() {
  const [mn, cu, cd] = latest.sites[0].samples[0].values
  const [early] = morning.sites[0].samples[0].values
  const [late, copper] = evening.sites[0].samples[0].values
  const [intermediate] = nextMorning.sites[0].samples[0].values
  return (
    <>
      <p>
        En la bocatoma de Las Mercedes, el manganeso total seguía sobre el
        límite de riego de 0,20 mg/L. ANAM midió {mn} mg/L el 26 de diciembre a
        las 17:00.
      </p>
      <p>
        El cadmio total fue de {cd} mg/L, bajo el límite de 0,010 mg/L. El cobre
        fue de {cu} mg/L, sobre los 0,20 mg/L que usa ACHIPIA para riego. La
        minuta no precisa la fracción de cobre de esta toma.
      </p>
      <div className="ex-links">
        <a className="link" href={point + '&parametro=mn&vista=tabla'}>
          Ver las cuatro tomas
        </a>
        <a className="link" href={point + '&parametro=cux'}>
          Ver cobre
        </a>
        <a className="link" href={point + '&parametro=cd'}>
          Ver cadmio
        </a>
        <a
          className="link"
          href={revision.pdf + '#page=9'}
          target="_blank"
          rel="noreferrer"
        >
          Minuta 15 revisada · p. 9
        </a>
      </div>
      <h3>Qué completó la revisión del 27</h3>
      <p>
        El 25, el manganeso total fue de {early} mg/L a las 05:40 y {late} mg/L
        por la tarde. La entrega del 27 completó las mismas 14 muestras de la
        tarde (C39). El cobre en esta bocatoma fue de {copper} mg/L, bajo la
        referencia que usa ACHIPIA. El 26 por la mañana (C40), el manganeso
        total fue de {intermediate} mg/L. No se precisó la hora de C39 ni de
        C40.
      </p>
      <p>
        La primera versión resumía 788 filas de análisis en cinco campañas. La
        revisión reúne 1.539 en siete campañas (C35 a C41). De los resultados
        cuantificados, superaron los 0,20 mg/L para riego 68 de 80 de manganeso
        total y 58 de 81 de cobre total. Ninguno de los 78 de cadmio superó
        0,010 mg/L.
      </p>
      <h3>Qué falta por conocer</h3>
      <p>
        El consolidado de ACHIPIA reúne 5.800 registros de análisis en 42
        campañas. Una muestra puede aportar varias filas. El índice no incluye
        la planilla ni los certificados de ANAM para identificar cada resultado.
        El máximo de manganeso de 1,18 mg/L en Mallarauco carece de punto y hora
        precisos.
      </p>
      <p>
        La toma de Las Mercedes del 26 a las 00:00 sigue sin resultado. La
        planilla que describe la minuta llega al 26 a las 20:20. Esperanza Bajo
        volvió a tener agua esa mañana. Los días en que el canal estaba seco
        quedan sin valor. Hay lecturas de conductividad que ACHIPIA pide revisar
        con el laboratorio.
      </p>
      <p>
        ACHIPIA distingue la bocatoma de la toma dentro del canal aunque
        compartan identificador en C37 y C38. El duplicado del 24 a las 15:15
        sirve para control. En Lo Aguirre los metales totales difieren entre un
        43 % y un 143 % en ambos puntos a la misma hora. En los disueltos la
        diferencia alcanza un 20 %.
      </p>
      <div className="ex-links">
        <a
          className="link"
          href={revision.pdf + '#page=7'}
          target="_blank"
          rel="noreferrer"
        >
          Campañas y vacíos · pp. 7 y 8
        </a>
        <a
          className="link"
          href={revision.pdf + '#page=12'}
          target="_blank"
          rel="noreferrer"
        >
          Recuento · p. 12
        </a>
        <a
          className="link"
          href={minute + '#page=8'}
          target="_blank"
          rel="noreferrer"
        >
          Versión del 26 · pp. 8 y 9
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
        Para el escenario del 25, ACHIPIA corrigió la probabilidad estimada de
        superar el límite de manganeso para riego. En Mallarauco pasó de 2,2 % a
        44,9 % y en Lo Aguirre de 66,8 % a 44,8 %. La minuta 14 pública agrupaba
        ambos canales. Para Las Mercedes, el modelo del 25 por la mañana estima
        68,5 % para manganeso y 61,5 % para cobre.
      </p>
      <p>
        Con la toma de la tarde del 26, el modelo estima para manganeso 29,6 %
        en Mallarauco, 29,5 % en Lo Aguirre y 52,1 % en Las Mercedes. Para cobre
        en Las Mercedes estima 57,4 %. ACHIPIA advierte que el modelo puede
        subestimar las concentraciones observadas aguas abajo.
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
          href={revision.pdf + '#page=22'}
          target="_blank"
          rel="noreferrer"
        >
          Corrección revisada · p. 22
        </a>
        <a
          className="link"
          href={revision.pdf + '#page=10'}
          target="_blank"
          rel="noreferrer"
        >
          Modelo del 26 · pp. 10 y 11
        </a>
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
        La primera versión de la minuta 15 está fechada el{' '}
        {date(morning.source.dated)}. La consultamos el{' '}
        {date(morning.source.checkedAt)} a las {hour(morning.source.checkedAt)}{' '}
        h de Chile. La revisión está fechada el {date(revision.dated)}. La
        consultamos el {date(revision.checkedAt)} a las{' '}
        {hour(revision.checkedAt)} h de Chile. El índice no precisa la fecha de
        publicación.
      </p>
    </>
  )
}
