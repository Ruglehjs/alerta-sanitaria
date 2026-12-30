import { Credits } from '@/recorrido/Credits'
import { slug } from '@/rios/model'
import { useTarget } from '@/search/target'
import { irrigationStandard } from '@/rios/measurements'
import { IrrigationFindings } from '@/explorer/WaterContext'
import { PhotoCredits } from '@/rios/PhotoCredits'
import maipo from '@/explorer/data/maipo-2026-12-20.json'
import preliminaryDga from '../../public/data/dga-2026-12-28.json'
import analyses from '@/explorer/data/analisis-mapocho.json'
import report from '../../public/data/reporte-mapocho.json'
import { Source } from '@/components/Source'
import { StudyNotes } from '@/components/StudyNotes'
import { mapocho } from '@/components/MapochoReport'
import { campaigns, campaignSources, irrigationSource } from '@/irrigation'
import municipal from '../../public/data/lo-barnechea.json'
import { Card } from '@/components/ui/card'
import {
  RiBookShelfFill as LibraryBig,
  RiGraduationCapFill as GraduationCap,
  RiArticleFill as ScrollText,
  RiFileHistoryFill as FileClock,
  RiScales3Fill as Scale,
  RiOrganizationChart as Network,
  RiImage2Fill as Images,
  RiMap2Fill as MapIcon,
} from '@remixicon/react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

import {
  date,
  health,
  gore,
  ficha,
  sma,
  irrigation,
  standard,
  photos,
  age,
  hour,
  type Snapshot,
} from '@/data'

import {
  universityFollowUp,
  siss,
  order,
  charges,
  caseTwo,
  order3562,
  notice3562,
  order3563,
  renewalCourt,
  sag,
  waterReport,
  waterSheet,
  waterCharts,
  gates,
  gatesResolution,
  governmentUpdate26,
  healthUpdate26,
  deisWater,
  deisAnnouncement,
  dgaHistory,
  dgaHistoryNote,
  gatesReopening,
  dgaDecember29,
  dgaLab,
  dgaCampaigns,
  dgaReport2025,
  smaCase2024,
  smaCharges2024,
  alertDecree,
  letter21,
} from '@/sources'
import { PortraitCredits } from '@/components/PortraitCredits'
import { companyPhotos, minePhoto } from '@/company'
import { glossary, glossaryTitle } from '@/glossary'
import { presidentialHistory } from '@/portraits'

const archivedPortraits = [
  [
    'Tony Trahar · Memoria 2001, p. 4',
    'https://www.sharedata.co.za/Data/000238/pdfs/ANGLO_areview_01.pdf#page=6',
  ],
  [
    'Lorenzo Menéndez · Reporte 2007, p. 68',
    'https://chile.angloamerican.com/~/media/Files/A/Anglo-American-Group-v9/Chile/medios/reportes/chile-sd-report-2007-sp.pdf#page=68',
  ],
] as const

export function sourceSections(data: Snapshot): [string, React.ReactNode][] {
  return [
    [
      'Mediciones y certificados',
      <>
        <p>
          El Centro de Ecología Aplicada, ETFA 017-01, analizó muestras
          puntuales de agua superficial cruda mediante DI-212 versión 2
          (ICP-MS). Anglo American entregó los resultados a la SMA. La SMA
          publica el expediente. Estas mediciones no son un muestreo
          independiente del Estado.
        </p>
        <Source href={ficha}>SNIFA · MP-016-2026</Source>
        <p>
          Cada punto identifica la fila en DatosMonitoreo, la muestra y el
          certificado. La carta de presentación no contiene los resultados. El
          ZIP del 14 contiene otro ZIP.
        </p>
        <p>
          El 24 de diciembre de 2026, la SMA publicó la misma carta en dos
          entradas. Anglo American describe instalaciones y flujos internos. La
          carta no incluye resultados de agua del río.{' '}
          <Source href={sma + '2071300009426'}>Carta del 24</Source>
          {' · '}
          <Source href={sma + '2071300009427'}>Segunda copia</Source>
        </p>
        {data.batches.toReversed().map((b) => (
          <div key={b.document}>
            <Source href={sma + b.document}>
              Muestreo {date(b.day)} · publicación {date(b.published)} · Anexo
              ZIP
            </Source>
            {b.letter && (
              <>
                {' · '}
                <Source href={sma + b.letter}>Carta del {date(b.day)}</Source>
              </>
            )}
          </div>
        ))}
        <Source href={sma + '2071300009412'}>Carta del 22 dic 2026</Source>
        <br />
        <Source href={letter21}>Carta del 21 dic 2026</Source>
        <br />
        <Source href={sma + '2071300009399'}>Carta del 20 dic 2026</Source>
        <h3 className="mt-5">PUCV y UPLA · Cuenca baja del Maipo</h3>
        <p>
          El 20 de diciembre, los equipos tomaron muestras en tres puntos del{' '}
          <a className="link" href="/mediciones?estudio=maipo">
            río Maipo
          </a>{' '}
          y en el{' '}
          <a className="link" href="/mediciones?estudio=cuncumen">
            pozo de Cuncumén
          </a>
          , antes del tratamiento. El Centro de Acción Climática de la
          Pontificia Universidad Católica de Valparaíso reunió los resultados
          preliminares de su laboratorio LSA y del CEAM de la Universidad de
          Playa Ancha.
        </p>
        <p>
          En el río, los seis resultados de manganeso total y cinco de los seis
          de cobre total superaron la referencia de riego de 0,20 mg/L. En M3,
          la PUCV informó 0,764 mg/L de cobre y la UPLA, 0,098 mg/L. Solo el
          segundo valor quedó bajo el límite. La DGA advirtió que una jornada
          no basta para determinar el origen de los metales ni si hubo daños
          en cultivos.
        </p>
        <p>
          El 26 de diciembre completamos la ficha con el informe de cinco
          páginas. La página 1 identifica la fracción total y las páginas 2 y 3
          detallan los métodos. Se mantienen los 16 resultados de la figura 2,
          incluidos los cuatro del pozo. Faltan la hora y los certificados.
        </p>
        <Source href={maipo.report}>
          PUCV · Informe preliminar del 24 dic, consultado el 26 dic
        </Source>
        <br />
        <Source href={maipo.clarification}>
          PUCV · Alcance de los resultados del pozo, 25 dic
        </Source>
        <br />
        <Source href={maipo.dga}>DGA · Alcance para riego, 25 dic</Source>
        <br />
        <Source href={maipo.post}>
          Difusión del 24 dic 2026 · Consulta del 25 dic
        </Source>
        <br />
        <Source href={maipo.map}>Figura 1 · Puntos de muestreo</Source>
        <br />
        <Source href={maipo.figure}>
          Figura 2 · Resultados por laboratorio, p. 3
        </Source>
        <br />
        <Source href={maipo.conclusion}>PUCV · Conclusión técnica</Source>
        <br />
        <Source href={maipo.sampling}>Meganoticias · Fecha de muestreo</Source>
        <h3 className="mt-5">Resultados universitarios pendientes</h3>
        <p>
          La página 2 del informe del Maipo da cifras de aluminio y hierro
          para M3. Para sumarlas a las series falta confirmar la fracción y
          revisar el anexo de la UPLA. Para El Monte y Peñaflor
          seguimos a la espera de los informes de laboratorio. En el estuario
          del Maipo, la UC informó el 24 de diciembre que aún faltaban los
          análisis de metales.
        </p>
        {universityFollowUp.map(([label, url]) => (
          <div key={url}>
            <Source href={url}>{label}</Source>
          </div>
        ))}
        <h3 className="mt-5">Laboratorio Ambiental de la DGA</h3>
        <p>
          El comunicado de la DGA del 22 de diciembre describía 13 campañas. El
          reporte del 27 mantiene el recuento del 26 de 14 campañas. La descarga
          original reúne siete informes con 25 muestras de ríos, esteros y
          canales entre el 26 de noviembre y el 10 de diciembre. A esos informes
          se suman el 418/26, el 423/26 y ocho preliminares con muestras del
          18 al 22. Las mediciones de la empresa están en otra serie.
        </p>
        <p>
          En doce informes de la DGA se cotejaron 288 resultados de 13 tomas en
          cinco puntos del Mapocho. Abarcan del 28 de enero al 17 de diciembre
          de 2026. Cada resultado enlaza a su certificado. Las mediciones que ya
          estaban en otro estudio se conservan allí.
        </p>
        <p>
          El 22 de diciembre a las 14:28 h la DGA midió 1,370 mg/L de manganeso
          total en el río Mapocho en Los Almendros. Supera la referencia de
          riego de 0,20 mg/L. El manganeso disuelto fue 1,350 mg/L. Son dos
          fracciones de la misma muestra.
        </p>
        <a
          className="link"
          href="/mediciones?estudio=dga&punto=RM-LA&parametro=mn&fecha=2026-12-22&hora=14%3A28"
        >
          Ver el resultado preliminar de Los Almendros
        </a>
        <p>
          El índice del 29 a las 18:32 h tenía 41 informes. Lo revisamos a las
          19:14 h de Chile. Los seis preliminares nuevos reúnen 18 muestras del
          18, 21 y 22 de diciembre. La DGA emitió el 428/26 el 24 y los otros
          cinco el 28. Falta la fecha de publicación de cada PDF.
        </p>
        <p>
          De 586 resultados, 184 llevan «&lt;». Quedaron fuera del gráfico 114
          análisis pendientes o suspendidos y 18 alcalinidades sin unidad.
          El 432/26 llama al punto MA-06 sin indicar el cauce. En el 432/26,
          433/26 y 440/26 falta completar la cabecera de la página 3. Las filas
          coinciden con los números de muestra y los valores del índice.
        </p>
        {dgaDecember29.map((r) => (
          <div key={r.report}>
            <Source href={r.pdf}>DGA · {r.report} preliminar</Source>
          </div>
        ))}
        <Source href="/data/dga-2026-12-29.json">
          Seis informes y exclusiones del 29 · JSON
        </Source>
        <p>
          El índice del 28 de diciembre a las 13:12 h de Chile tenía 35
          informes. Lo consultamos a las 13:13 h. En el seguimiento del derrame,
          el 429/26 reúne cinco muestras del 19 en la cuenca del Mapocho. El
          430/26 registra dos del 20 en el Maipo. La DGA los emitió el 24 y el
          28, respectivamente. No consta cuándo publicó cada PDF.
        </p>
        <p>
          Ambos informes son preliminares. De 241 resultados, 57 llevan el signo
          «&lt;». El catálogo identifica la fracción total y la disuelta. En la
          muestra 5 del 429/26 conservamos los dos métodos de arsénico disuelto.
          Dejamos fuera la alcalinidad sin unidad y dos valores de cobalto de la
          muestra 4 bajo el límite de detección sin «&lt;». Los asteriscos
          remiten a otro método o a análisis pendientes o suspendidos.
        </p>
        {preliminaryDga.reports.map((r) => (
          <div key={r.report}>
            <Source href={r.pdf}>DGA · {r.report} preliminar</Source>
          </div>
        ))}
        <Source href="/data/dga-2026-12-28.json">
          Ambos informes y exclusiones · JSON
        </Source>
        <p>
          Los controles del 17, incluidos el 423/26 en Los Almendros y el 424/26
          después del estero Hualtatas, se emitieron el 22. El índice no permite
          saber si hay tomas posteriores sin publicar.
        </p>
        <p>
          Queda pendiente el hierro disuelto de la muestra 16 del 424/26. El
          informe indica 0,007 mg/L sin «&lt;», bajo el límite de detección de
          0,030 mg/L.
        </p>
        <Source href={dgaLab + 'api/datos/informes.json'}>
          DGA · Índice de informes (JSON)
        </Source>
        <br />
        <Source
          href={
            dgaLab + 'api/informes/Informe%20de%20ensayo%20424-26.pdf#page=3'
          }
        >
          DGA · 424/26, p. 3
        </Source>
        <br />
        <Source
          href={dgaLab + 'api/informes/Informe%20de%20ensayo%20208-24.pdf'}
        >
          DGA · Controles de 2024 y 2025
        </Source>
        <br />
        <a className="link" href="/mediciones?estudio=laboratorio">
          DGA · Otros controles del Mapocho
        </a>
        <br />
        <Source href={dgaCampaigns}>DGA · Comunicado del 22 dic 2026</Source>
        <br />
        <Source href={dgaLab}>DGA · Informes de laboratorio</Source>
        <br />
        <Source href="/data/dga.json">DGA hasta el 10 dic · JSON</Source>
      </>,
    ],
    [
      'Consulta histórica del Minsal y la DGA',
      <>
        <p>
          En el tablero del Minsal puedes comparar la calidad del agua antes y
          después del 25 de noviembre de 2026. Elige el lugar, el tipo de agua y
          el parámetro. Los resultados son preliminares.
        </p>
        <Source href={deisWater}>Abrir el tablero del Minsal · DEIS</Source>
        <br />
        <Source href={deisWater + '#graficas'}>Ver gráficos por parámetro</Source>
        <br />
        <Source href={deisWater + '#descargas'}>
          Descargar el CSV en el tablero
        </Source>
        {data.deis && (
          <>
            <h3 className="mt-5">Última consulta automática</h3>
            <p>
              {date(data.deis.checkedAt)} a las {hour(data.deis.checkedAt)} h de
              Chile. El tablero incluye {data.deis.historical.toLocaleString('es-CL')}{' '}
              resultados históricos. Desde el 25 de noviembre de 2026 hay{' '}
              {data.deis.results.toLocaleString('es-CL')} resultados de{' '}
              {data.deis.samples.toLocaleString('es-CL')} muestras. De esos
              resultados, {data.deis.below.toLocaleString('es-CL')} llevan «&lt;».
            </p>
            <p>
              DGA · {data.deis.dga.toLocaleString('es-CL')} resultados con
              tomas hasta el {date(data.deis.lastDga)}. Seremis de Salud ·{' '}
              {data.deis.seremi.toLocaleString('es-CL')} hasta el{' '}
              {date(data.deis.lastSeremi)}. Las mediciones se revisan por
              separado antes de incorporarlas al sitio.
            </p>
          </>
        )}
        <details>
          <summary>Cotejo del 29 de diciembre de 2026</summary>
          <p>
            Lo consultamos el 29 de diciembre de 2026 a las 20:11 h de Chile.
            De 255.002 resultados históricos, 2.555 corresponden al período que
            comienza el 25 de noviembre. Son 139 muestras tomadas entre el 26 de
            noviembre y el 27 de diciembre. Una muestra puede tener varios
            análisis.
          </p>
          <p>
            La DGA aporta 1.614 resultados hasta el 22 de diciembre. Las seremis
            de Salud de las regiones Metropolitana y de Valparaíso aportan 941
            hasta el 27. Separa el agua superficial y de riego del agua potable y
            del agua de mar. En 741 resultados, «&lt;» significa que el valor está
            por debajo del límite informado. El valor exacto se desconoce.
          </p>
        </details>
        <h3 className="mt-5">¿Por qué no los sumamos a Mediciones?</h3>
        <p>
          Parte de esos datos ya está en el sitio. En el río Maipo coinciden
          62 resultados del 22 de diciembre en Cabimbao y Puente Lo Gallardo.
          El tablero usa identificadores propios y omite la hora, el laboratorio
          y el certificado. Sin esos datos podríamos contar dos veces la misma
          muestra. La alcalinidad sigue pendiente porque falta la unidad en el
          informe de la DGA.
        </p>
        <Source
          href={
            dgaLab + 'api/informes/Informe%20de%20ensayo%20433-26.pdf#page=1'
          }
        >
          DGA · Informe preliminar 433/26, pp. 1 a 4
        </Source>
        <h3 className="mt-5">Una diferencia en Los Almendros</h3>
        <p>
          Para el 17 de diciembre en el río Mapocho, la DGA publicó una
          turbiedad de 8.646,0 NTU a las 11:05 h. El 29 de diciembre, el tablero
          del Minsal indicaba 86,46 NTU sin hora (DGA-M14991). No consta una
          rectificación ni sabemos si es la misma toma. Conservamos el valor del
          informe de la DGA.
        </p>
        <a
          className="link"
          href="/mediciones?estudio=laboratorio&punto=RM-LA&parametro=turb&fecha=2026-12-17&hora=11%3A05"
        >
          Ver la turbiedad en Los Almendros
        </a>
        <br />
        <Source
          href={
            dgaLab + 'api/informes/Informe%20de%20ensayo%20423-26.pdf#page=1'
          }
        >
          DGA · Informe 423/26, p. 1
        </Source>
        <h3 className="mt-5">Otras fuentes oficiales</h3>
        <Source href={deisAnnouncement}>
          Minsal · Presentación del tablero, 29 dic
        </Source>
        <br />
        <Source href={dgaHistory}>DGA · Visor histórico de calidad del agua</Source>
        <br />
        <Source href={dgaHistoryNote}>DGA · Monitoreo del Mapocho, 29 dic</Source>
      </>,
    ],
    [
      'Cómo leer las series y los colores',
      <>
        <p>
          Cada serie identifica el estudio, el punto, la matriz y el parámetro.
          La curva de la empresa en el expediente de la SMA reúne valores
          cotejados con certificado y método DI-212 v2. La planilla
          complementaria del 17 dic cubre fechas anteriores al 9 dic. Sus
          registros se presentan por laboratorio, sin unirlos en una tendencia
          porque no se indica el método de cada análisis. Los huecos no valen
          cero. Cuando el laboratorio informa «&lt;», la concentración real es
          menor que la cifra indicada. La ficha distingue los límites de
          detección y cuantificación cuando están disponibles.
        </p>
        <p>
          En Inicio, cada círculo representa una muestra. El rojo indica que
          supera el máximo o queda fuera del rango. El verde indica que está
          dentro de la referencia, incluido el límite. El gris indica que faltan
          antecedentes para comparar. Estos colores describen una muestra para
          el uso indicado. Una muestra aislada no acredita la seguridad del
          agua.
        </p>
        <p>
          En Mediciones, la leyenda explica las formas. Un triángulo marca un
          valor informado con «&lt;» o «&gt;». En Comparar, un anillo
          discontinuo identifica la segunda serie. El múltiplo se obtiene
          dividiendo la concentración por el límite.
        </p>
        <Source href={irrigationStandard + '#page=7'}>
          NCh 1333 · Agua para riego, sección 6 y tabla 1
        </Source>
        <br />
        <Source href="https://ecommerce.inn.cl/nch13331978-mod.198741267">
          Ficha de la norma · Instituto Nacional de Normalización
        </Source>
        <br />
        <Source href={standard}>
          NCh 1333 · Tabla 3 reproducida en SNIFA, p. 17
        </Source>
        <br />
        <Source href={irrigation}>
          Informe de fiscalización · pp. 105 y 106
        </Source>
        <br />
        <Source href={gore}>GORE · Muestras separadas del 4 dic</Source>
        <br />
        <Source href={municipal.source}>
          Lo Barnechea · Muestras del 26 nov
        </Source>
        <br />
        <Source href={municipal.followUp.source}>
          Lo Barnechea · Muestras del 1 dic
        </Source>
        <br />
        <Source href={sma + '2071200009393'}>
          Archivo 2026 · Anexo 2, planilla complementaria
        </Source>
      </>,
    ],
    [
      'Fechas, revisión y diferencias documentadas',
      <>
        <p>
          Horas de Santiago de Chile. La fecha de publicación corresponde al
          registro en SNIFA. El sistema de revisión está configurado para
          intervalos de seis horas. Aquí se muestra la última revisión exitosa
          del expediente, no una lectura en tiempo real. Los comunicados y el
          mapa tienen revisión separada.
        </p>
        <p>
          En dos muestras la hora de planilla difiere del certificado. Usamos la
          que coincide en el certificado y el informe de terreno. Ambas figuran
          en la ficha y en la descarga. Ante un nuevo desacuerdo el sistema
          conserva la última versión válida.
        </p>
        {data.batches.flatMap((b) =>
          b.samples
            .filter((s) => s.fieldReport)
            .map((s) => (
              <div key={s.sample}>
                <Source href={sma + b.document}>
                  {s.station} · {date(b.day)} · Planilla {hour(s.sheetAt)} h ·
                  Terreno {hour(s.sampledAt)} h
                </Source>
              </div>
            )),
        )}
        <Source href="/data/snapshot.json">Datos JSON</Source> ·{' '}
        <Source href="/data/schema.json">Esquema</Source> ·{' '}
        <Source href="/data/mediciones.csv">CSV</Source> ·{' '}
        <Source href="/data/gore.json">Datos GORE</Source>
        <br />
        <Source href="/data/lo-barnechea.json">Datos de Lo Barnechea</Source>
      </>,
    ],
    [
      'Los Bronces y la fiscalización',
      <>
        <h3>Antecedentes de 2024 y 2025</h3>
        <Source href={smaCase2024}>
          SMA · Cuatro cargos por Donoso y Las Tórtolas · D-305-2024
        </Source>
        <br />
        <Source href={smaCharges2024}>
          SMA · Resolución 1 del 20 dic 2024
        </Source>
        <p>
          El informe 61 de la DGA Metropolitana recoge la inspección del 2 de
          junio y las conclusiones del 26 de septiembre de 2025. La copia
          firmada por la DGA está alojada en Interferencia.
        </p>
        <Source href={dgaReport2025 + '#page=2'}>
          DGA · Inspección y muestras, p. 2
        </Source>
        <br />
        <Source href={dgaReport2025 + '#page=17'}>
          DGA · Análisis y recomendaciones, pp. 17 y 18
        </Source>
        <h3 className="mt-5">Descargas de noviembre de 2026</h3>
        <p>
          El 25 de noviembre de 2026 una falla eléctrica detuvo bombas y rebalsó
          solución ácida al San Francisco, afluente del Mapocho. Desde el 27
          también se constató una descarga operada de solución procesada. La SMA
          formuló cargos. El procedimiento no equivale a una sanción definitiva.
        </p>
        <p>
          La SMA ordenó controles diarios en cinco puntos del San Francisco,
          hasta al menos siete días después del cese total. La selección del
          tablero abarca estaciones del Mapocho, San Francisco y Yerba Loca. El
          cese de una descarga no demuestra la recuperación de la cuenca.
        </p>
        {[
          [charges, 'Formulación de cargos'],
          [order, 'Medidas de monitoreo'],
          [
            'https://snifa.sma.gob.cl/Fiscalizacion/Ficha/1079244',
            'Fiscalización',
          ],
          [sma + '1104458097#page=101', 'Informe y estaciones'],
          [
            'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797',
            'Expediente sancionatorio',
          ],
          [caseTwo, 'MP-018-2026'],
          [sma + '2070300009338#page=6', 'Condiciones RCA 3159/2007'],
        ].map(([url, label]) => (
          <div key={url}>
            <Source href={url}>{label}</Source>
          </div>
        ))}
        <h3 className="mt-5">Qué ordenó la SMA el 28 de diciembre</h3>
        <p>
          La paralización productiva de Los Bronces se extendió hasta el 15 de
          enero de 2027 inclusive. El tribunal la autorizó el 26 y la SMA dictó
          la Resolución 3562 el 28. El expediente registra el despacho de la
          notificación el 28 a las 22:31. No verificamos un acuse de recibo.
          Las demás medidas de control y monitoreo tienen un plazo de 30 días
          corridos.
        </p>
        <p>
          La SMA contó al menos 17 episodios de derrames o aportes al San
          Francisco desde el 25 de noviembre hasta el 28 de diciembre. El 29,
          el Gobierno informó que no había nuevas descargas y que persistían
          aportes residuales. Los 10 L/s que estimó Anglo American corresponden
          al agua que circulaba dentro de la trampa de piedras. Se desconoce
          cuánto de ese flujo era solución minera.
        </p>
        <details>
          <summary>Qué se debe medir y cuándo se informa</summary>
          <p>
            El 28, la Resolución 3563 puso fin a las medidas urgentes del
            expediente MP-016. La SMA explicó que el riesgo persistía y que
            las medidas de MP-018 cubrían los mismos objetivos. Quedó pendiente
            evaluar el cumplimiento de las medidas anteriores. La empresa debe
            entregar un informe consolidado dentro de cinco días hábiles desde
            la notificación.
          </p>
          <p>
            La tabla 1 ubica 14 estaciones fluviales con coordenadas UTM WGS84,
            huso 19 Sur. Incluye Puente Naltahua, Cabimbao y la desembocadura
            del Maipo. La empresa debe proponer dos estaciones urbanas entre E10
            y E11. La orden de monitorear esos lugares no acredita que ya haya
            muestras ni demuestra contaminación en todo el río.
          </p>
          <p>
            En las estaciones fluviales y bocatomas expuestas, el programa
            exige controles diarios de agua y sedimentos mientras haya
            descargas o aportes activos, una señal de alerta o una tendencia al
            alza. Siguen a diario siete días después de acreditar el cese.
            Luego pasan a ser semanales. Desde la notificación se controlan
            semanalmente los pozos del área de Los Bronces y de la franja de
            1 km a su alrededor, y los suelos asociados a bocatomas.
          </p>
          <p>
            La empresa debe enviar los resultados de este programa a la SMA
            cada lunes, con planillas e informes de terreno y laboratorio.
            Por separado, mantiene el reporte diario de la planta de
            neutralización y de los controles previos del San Francisco.
            Cada seis horas debe informar las operaciones para impedir descargas
            y el caudal descargado al estero. Esos plazos de entrega no fijan
            una fecha de publicación.
          </p>
          <Source href={order3563 + '#page=3'}>Resolución 3563 · Cambio de medidas, p. 3</Source>
          <br />
          <Source href={order3563 + '#page=4'}>Informe consolidado y partes operativos, p. 4</Source>
          <br />
          <Source href={order3563 + '#page=5'}>Alcance del cierre de MP-016, p. 5</Source>
          <br />
          <Source href={order3562 + '#page=16'}>Controles diarios, p. 16</Source>
          <br />
          <Source href={order3562 + '#page=17'}>Estaciones y bocatomas, p. 17</Source>
          <br />
          <Source href={order3562 + '#page=21'}>Frecuencia, tabla 5, p. 21</Source>
          <br />
          <Source href={order3562 + '#page=22'}>Entrega de resultados, p. 22</Source>
          <br />
          <Source href={order3562 + '#page=23'}>Partes operativos, p. 23</Source>
        </details>
        <Source href={order3562 + '#page=11'}>SMA · Aportes al estero, p. 11</Source>
        <br />
        <Source href={order3562 + '#page=13'}>SMA · Plazos de la Resolución 3562, p. 13</Source>
        <br />
        <Source href={notice3562}>SMA · Despacho de la notificación</Source>
        <br />
        <Source href={renewalCourt}>Tribunal · Comunicado del 28 dic</Source>
        <br />
        <Source href={mapocho.url}>Gob.cl · Estado del día, apartado 2</Source>
      </>,
    ],
    [
      'Agua potable, riego y alimentos',
      <>
        <h3 className="mt-2">Bocatoma San Enrique</h3>
        <p>
          El {date(mapocho.day)} a las {mapocho.time} h, {mapocho.provider}{' '}
          informó {mapocho.reading} mg/L de manganeso en agua cruda antes del
          tratamiento. Gob.cl precisa la hora de la lectura en el apartado 3.
          Para captar, la concentración debe mantenerse bajo 0,6 mg/L. La
          lectura por sí sola no confirma que se haya retomado la captación.
        </p>
        <p>{mapocho.balance28.note}</p>
        <p>
          El 27 a las {mapocho.intake27.time} h se informaron{' '}
          {mapocho.intake27.value} mg/L. El 26 a las{' '}
          {mapocho.intake26.time} h se registraron {mapocho.intake26.value}{' '}
          mg/L. La SISS informó el 27 que las plantas que tratan agua del
          Mapocho seguían cerradas.
        </p>
        <p>
          La edición del {date(mapocho.evening.day, false)} del Reporte Mapocho
          también registró {mapocho.evening.value} mg/L a las{' '}
          <a
            className="link"
            href="/mediciones?estudio=siss&fecha=2026-12-25&hora=19:00"
          >
            {mapocho.evening.time} h
          </a>
          . Es la hora informada para el dato. El reporte no precisa la hora de
          toma. A las {mapocho.yesterday.time} h de ese día la lectura fue de{' '}
          {mapocho.yesterday.value} mg/L. Consultamos esa edición el{' '}
          {date(mapocho.evening.checkedAt, false)} a las{' '}
          {hour(mapocho.evening.checkedAt)} h de Chile.
        </p>
        <p>
          El gráfico de Aguas Andinas del 25 identifica la lectura de{' '}
          {mapocho.morning.value} mg/L del {date(mapocho.morning.day, false)} a
          las {mapocho.morning.time} h. El balance anterior no precisaba su
          hora.
        </p>
        <p>
          El {date(mapocho.noon.day, false)} a las {mapocho.noon.time} h, la
          SISS informó {mapocho.noon.value} mg/L. El máximo parcial de Aguas
          Andinas fue de {mapocho.peak} mg/L hasta las {mapocho.peakUntil} h del
          mismo día.
        </p>
        <p>
          Gob.cl no precisa la hora de toma, la fracción, el método ni el
          identificador de la muestra del 29. La consulta se realizó a las{' '}
          {hour(mapocho.checkedAt)} h del {date(mapocho.checkedAt)}. La edición
          del {date(report.day)} registra {report.intake.value} mg/L a las{' '}
          {report.intake.time} h.
        </p>
        <p>
          El límite de {report.intake.intakeLimit} mg/L que cita Gob.cl se
          refiere a esa captación. No corresponde al límite de riego ni a la
          norma de agua potable NCh409/1.
        </p>
        <Source href={mapocho.url}>Gob.cl · Reporte Mapocho</Source>
        <br />
        <Source href={mapocho.figure29}>Aguas Andinas · Gráfico del 29 dic</Source>
        <br />
        <Source href={mapocho.balance28.url}>Gob.cl · Balance del 28 dic</Source>
        <br />
        <Source href={mapocho.balance27}>Gob.cl · Balance del 27 dic</Source>
        <br />
        <Source href={mapocho.figure28}>
          Gráfico del 28 dic · San Enrique
        </Source>
        <br />
        <Source href={mapocho.figure27}>
          Gráfico del 27 dic · San Enrique
        </Source>
        <br />
        <Source href="https://www.siss.gob.cl/589/w3-article-24075.html">
          SISS · Estado de las plantas el 27 dic
        </Source>
        <br />
        <Source href={governmentUpdate26}>Gob.cl · Balance del 26 dic</Source>
        <br />
        <Source href={mapocho.figure26}>
          Gráfico del 26 dic · San Enrique
        </Source>
        <br />
        <Source href={mapocho.balance}>Gob.cl · Balance del 24 dic</Source>
        <br />
        <Source href={mapocho.figure}>
          Gráfico del 25 dic · Lecturas de las 07:00
        </Source>
        <br />
        <Source href={mapocho.chart}>Gráfico del 24 dic · Máximos</Source>
        <br />
        <a className="link" href="/mediciones?estudio=peak">
          Aguas Andinas · Máximos diarios
        </a>
        <br />
        <a className="link" href="/mediciones?estudio=siss">
          San Enrique · Lecturas puntuales
        </a>
        <br />
        <Source href={report.intake.earlier.url}>
          Gob.cl · Lectura del {date(report.day, false)} a las{' '}
          {report.intake.earlier.time} h
        </Source>
        <br />
        <a className="link" href="/data/reporte-mapocho.json" download>
          Descargar datos del reporte del {date(report.day, false)} (JSON)
        </a>
        <h3 className="mt-5">Agua potable de la red</h3>
        <p>
          En Lo Barnechea, la última toma de metales fue el 26 de diciembre de
          2026 a las 09:48, hora de Chile. La planilla de Aguas Cordillera
          registra manganeso, arsénico y cobre totales en las filas 4, 7 y 9 de
          Hoja1. La toma de las 11:06 solo incluye cloro.
        </p>
        <p>
          El 27 de diciembre, la SISS publicó 21 resultados de metales del día
          26 y cuatro de manganeso del 24 y 25. Son datos preliminares de la
          red de Las Condes, Lo Barnechea y Vitacura. Consultamos la planilla
          el 27 a las 15:17.
        </p>
        <p>
          El 28 a las 13:31 h cotejamos las planillas del 26 y del 27 por
          identificador de muestra. Corregimos dos enlaces de Las Condes del 8
          de diciembre a las 10:30. Son muestras distintas con el mismo
          resultado de manganeso total, &lt;0,016 mg/L. Las cifras se mantienen.
        </p>
        <p>
          Los máximos se calculan con valores cuantificados y se comparan con
          las referencias para agua potable de los gráficos de la SISS
          (páginas 1 a 3). Los registros con «&lt;» conservan ese signo.
        </p>
        <Source href={waterReport}>SISS · Comunicado del 27 dic 2026</Source>
        <br />
        <Source href={waterSheet}>SISS · Planilla original XLSX</Source>
        <br />
        <Source href={waterCharts}>SISS · Gráficos PDF</Source>
        <br />
        <Source href={siss}>SISS · Captaciones del 14 dic 2026</Source>
        <h3 className="mt-5">Agua de riego</h3>
        <p>
          <a className="link" href="/mediciones?estudio=anam">
            Ver las mediciones de ANAM por punto y parámetro
          </a>
        </p>
        <IrrigationFindings />
        <p>
          La comparación de riego usa los máximos por elemento y sulfato y el
          rango de pH de la NCh 1333. Para la conductividad se muestran tramos
          de salinidad a 25 °C como orientación. Los resultados con «&lt;» se
          mantienen sin cuantificar.
        </p>
        <p>
          El 22 por la mañana, Esperanza Bajo y Mallarauco superaron la
          referencia de sulfato. ACHIPIA corrigió el primer resumen en la
          página 19 de la minuta 14. Quedan en revisión las cuatro lecturas de
          conductividad de esa mañana y la de Mallarauco de la tarde.
          También se excluyeron el hierro sin fracción indicada del 22 y el
          hierro y aluminio disueltos que ACHIPIA cuestionó el 23 por la
          filtración. Cada resultado enlaza a la página que lo informa.
        </p>
        <Source href={irrigationSource}>MOP · NCh 1333, tabla 4-5</Source>
        <br />
        <Source href={standard}>SMA · Límites de riego y salinidad</Source>
        {campaigns.map((c) => (
          <div className="mt-3" key={c.url}>
            <p>
              {date(c.day)}
              {c.slot && ' · ' + c.slot} · {c.laboratory}, por encargo de{' '}
              {c.commissionedBy}. {c.method}
            </p>
            {c.note && <p>{c.note}</p>}
            <p>
              <a className="link" href={c.url} download>
                Descargar resultados del {date(c.day, false)}
                {c.slot && ' · ' + c.slot} (JSON)
              </a>
            </p>
            {campaignSources(c).map(({ source, href }) => (
              <div key={href}>
                <Source href={href}>
                  {source.title} · {date(source.dated)}
                </Source>
              </div>
            ))}
            <Source href={c.source.index}>Índice de publicaciones</Source>
          </div>
        ))}
        <h3 className="mt-5">Riego y captaciones</h3>
        <p>
          Según el Gobierno, la DGA confirmó el 26 de diciembre la reapertura de
          las 19 bocatomas de riego. El Minsal mantuvo la restricción de venta
          de lechugas solo para el predio de María Pinto donde se detectó la
          muestra con más cobre de lo esperado. El{' '}
          <Source href={mapocho.balance27}>balance del 27</Source> precisó que
          las cerca de 800 plantas se destinaban al autoconsumo familiar. No
          informó el resultado de la contramuestra.
        </p>
        <Source href={governmentUpdate26}>
          Gobierno · Reapertura del riego
        </Source>
        <br />
        <Source href={healthUpdate26}>
          Minsal · Venta de lechugas, 26 dic
        </Source>
        <p>
          La orden de cierre del 19 de diciembre se refería al San Francisco y
          los sistemas que reciben sus aguas. No aportaba análisis de alimentos.
        </p>
        <Source href={gatesResolution}>
          DGA RMS · Resolución exenta N.º 2425 del 19 dic 2026
        </Source>
        <br />
        <Source href={gates}>DGA · Comunicado del 20 dic 2026</Source>
        <p>
          La resolución 2469 dejó sin efecto la orden de cierre desde el 25 de
          diciembre. Esa fecha no precisa cuándo abrió cada compuerta ni
          acredita que se haya retomado la captación de agua para potabilizar.
        </p>
        <Source href={gatesReopening}>
          DGA RMS · Resolución exenta N.º 2469, p. 2, puntos 1 y 2
        </Source>
        <h3 className="mt-5">Alimentos y otras redes de monitoreo</h3>
        <p>
          El pH, caudal y color no sustituyen los análisis de metales. La
          telemetría hidrométrica no se presenta como medición horaria de
          metales. Las noticias se seleccionan y fechan manualmente.
        </p>
        {[
          [alertDecree, 'Minsal · Decreto 100 publicado el 22 dic'],
          [health, 'Minsal · Anuncio del 19 dic'],
          [sag, 'SAG'],
          ['https://mapas2.mop.gob.cl/', 'Mapas del MOP'],
          [
            'https://dga.mop.gob.cl/estadisticas-estaciones-dga/',
            'DGA · Series históricas',
          ],
          [
            'https://dga.mop.gob.cl/sistema-hidrometrico-en-linea/',
            'DGA · Telemetría',
          ],
          [
            'https://biodiversidadrm.mma.gob.cl/ecosistemas-acuaticos/nsca-rio-maipo/',
            'MMA · Cuenca del Maipo',
          ],
        ].map(([url, label]) => (
          <div key={url}>
            <Source href={url}>{label}</Source>
          </div>
        ))}
      </>,
    ],
    [
      'Análisis de universidades',
      <>
        <p>
          Estos trabajos ayudan a interpretar lo ocurrido en el Mapocho.
          Las mediciones de laboratorio se consultan por separado.
        </p>
        {analyses.map((entry) => (
          <div className="mt-5" key={entry.url}>
            <h3>{entry.title}</h3>
            <p>{entry.detail}</p>
            <Source href={entry.url}>
              {entry.source} · {date(entry.day)}
            </Source>
            {entry.attachment && (
              <>
                <br />
                <Source href={entry.attachment}>{entry.attachmentLabel}</Source>
              </>
            )}
          </div>
        ))}
      </>,
    ],
    [
      'Mapas y cobertura territorial',
      <>
        <p>
          El mapa de Mi comuna combina límites comunales del MINVU, territorios
          de la SISS, tranques de Sernageomin y direcciones de OpenStreetMap.
          Coordenadas de las estaciones según PuntosMonitoreo del anexo del 20
          dic, huso 19 sur. Consulta las capas y su cobertura en{' '}
          <a className="link" href="/zona">
            Mi comuna
          </a>
          .
        </p>
        <p>
          Los trazados de la cuenca corresponden a{' '}
          <a className="link" href="https://www.openstreetmap.org/copyright">
            © colaboradores de OpenStreetMap, ODbL
          </a>
          . Las ubicaciones señalan sectores de referencia, no representan una
          pluma de contaminación. Pérez Caldera 2 figura con el identificador
          0700-RM en el catastro de Sernageomin. SF-AYL y RM-LA provienen del
          anexo del 20 de diciembre.
        </p>
        <Source href="/geo/rios.json">Trazados de la cuenca</Source>
      </>,
    ],
    [
      'Ríos de Chile y ubicación de las estaciones',
      <>
        <p>
          En{' '}
          <a className="link" href="/rios">
            Ríos de Chile
          </a>{' '}
          cada hito y resultado histórico incluye el documento, la página o la
          fila y la fecha de consulta. Los puntos indicados por la Dirección
          General de Aguas (DGA) son referencias geográficas. Pueden estar lejos
          del área estudiada.
        </p>
        <Source href="https://dga.mop.gob.cl/uploads/sites/13/2026/09/Informe-Nacional-25.09.2026.xlsx">
          DGA · Estaciones de calidad de agua, hoja Nacional del 25 de
          septiembre de 2026
        </Source>
        <p>
          El mapa muestra tramos de los ríos con ficha en Chile continental.
          Los trazados y límites regionales están simplificados. El movimiento
          indica hacia dónde corre el agua. La velocidad de la animación es
          ilustrativa. El color destaca el río elegido.
        </p>
        <Source href="https://www.openstreetmap.org/copyright">
          Cauces · © colaboradores de OpenStreetMap, licencia ODbL
        </Source>
        <Source href="/geo/cauces.json">
          Trazados adaptados del 25 de diciembre de 2026 · JSON
        </Source>
        <Source href="https://planesynormas.mma.gob.cl/archivos/2023/proyectos/DS_41_NSCA_rio_Aconcagua.pdf#page=5">
          Inicio del Aconcagua en la unión del Blanco y el Juncal · Decreto 41,
          tabla 1, p. 5
        </Source>
        <Source href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">
          Relieve · Mapzen Terrain Tiles, con datos de la NOAA y del USGS
        </Source>
        <Source href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/">
          Natural Earth · Regiones, escala 1 a 10 millones, dominio público
        </Source>
      </>,
    ],
    [
      glossaryTitle,
      <>
        {glossary.map(({ title, excerpt, document, meta }) => (
          <div key={title}>
            <h3 id={'termino-' + slug(title)} tabIndex={-1} className="mt-5">
              {title}
            </h3>
            <p>{excerpt}</p>
            <Source href={document}>{meta}</Source>
          </div>
        ))}
      </>,
    ],
    ['Recorrido en 3D', <Credits />],
    [
      'Créditos de fotografías',
      <>
        <h3>Ríos y esteros</h3>
        <p>
          El fondo del gráfico muestra el río o su valle.
          La foto puede corresponder a otro punto o fecha.
        </p>
        <p>
          La foto del Mapocho es una adaptación de Gran Torre Santiago, de
          Deensel, con{' '}
          <a
            className="link"
            href="https://creativecommons.org/licenses/by/2.0/"
          >
            licencia CC BY 2.0
          </a>
          .
        </p>
        <p>
          Las tres estaciones del San Francisco comparten una fotografía del
          cauce tomada por Elmergruñon en 2013. El encuadre y las imágenes para
          compartir que la incorporan se ofrecen con la{' '}
          <a className="link" href={photos['san-francisco'].license}>
            licencia CC BY-SA 3.0
          </a>
          .
        </p>
        {Object.values(photos).map((p) => (
          <div key={p.url}>
            <Source href={p.url}>
              {p.name} · {p.by}
            </Source>
          </div>
        ))}
        <h3 className="mt-5">Portadas de otros ríos</h3>
        <PhotoCredits />
        <h3>Captación, riego y agua potable</h3>
        <p>Los fondos ilustran cada uso. Se ajustaron el tamaño y el encuadre. La compuerta que aparece en Captación está junto al puente Pelvín, en otro sector del Mapocho. No corresponde a San Enrique.</p>
        <Source href="https://commons.wikimedia.org/wiki/File:Compuerta-toma_del_rio_Mapocho.JPG">Compuerta del Mapocho · Keysanger, 2015</Source>
        <p>Encuadre adaptado bajo <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a>.</p>
        <Source href="https://commons.wikimedia.org/wiki/File:Canal-mallarauco-5.jpg">Canal Mallarauco · Juan Villalobos, 2023</Source>
        <p><a className="link" href="https://creativecommons.org/publicdomain/zero/1.0/deed.es">CC0 1.0</a>.</p>
        <Source href="https://commons.wikimedia.org/wiki/File:Person_fills_a_glass_with_water_at_a_kitchen_sink_closeup.jpg">Vaso bajo la llave · Nenad Stojković, 2026</Source>
        <p>Encuadre adaptado bajo <a className="link" href="https://creativecommons.org/licenses/by/2.0/deed.es">CC BY 2.0</a>.</p>
        <h3 className="mt-5">Alimentos y cronología</h3>
        <p>
          En Alimentos, la fotografía de un cultivo de lechugas en Yuma, Estados
          Unidos, ilustra el riego por surcos. Es de dominio público.
        </p>
        <Source href="https://commons.wikimedia.org/wiki/File:NRCSAZ02046_-_Arizona_%28375%29%28NRCS_Photo_Gallery%29.tif">
          Riego de lechugas · Jeff Vanuga, USDA Natural Resources Conservation
          Service
        </Source>
        <p>
          La fotografía del campamento de Los Bronces en la cronología es de{' '}
          {minePhoto.year}. Se adaptaron el tamaño y el encuadre bajo licencia{' '}
          <a className="link" href={minePhoto.license}>
            CC BY-SA 3.0
          </a>
          .
        </p>
        <Source href={minePhoto.page}>
          {minePhoto.name} · {minePhoto.author}
        </Source>
        <h3 className="mt-5">Retratos de la cronología</h3>
        <Source href={presidentialHistory}>
          Biblioteca del Congreso Nacional · Períodos presidenciales
        </Source>
        <PortraitCredits />
        <p>
          Los retratos de representantes y ejecutivos se cargan desde sus
          fuentes originales. Son imágenes de referencia. Cada hito identifica
          por separado el documento que acredita la función de la persona en esa
          fecha.
        </p>
        {Object.values(companyPhotos).map((photo) => (
          <div key={photo.name}>
            <Source href={photo.page}>
              {photo.name} · {photo.source}
            </Source>
          </div>
        ))}
        {archivedPortraits.map(([name, href]) => (
          <div key={href}>
            <Source href={href}>{name}</Source>
          </div>
        ))}
      </>,
    ],
  ]
}

export default function Sources({
  data,
  clock,
  search,
}: {
  data: Snapshot
  clock: number
  search?: string
}) {
  const items = sourceSections(data)
  const params = new URLSearchParams(search)
  const selected = params.get('seccion')
  const target = items.find(([title]) => slug(title) === selected)
  const term = params.get('termino')
  useTarget(
    target?.[0] === glossaryTitle &&
      glossary.some((entry) => slug(entry.title) === term)
      ? 'termino-' + term
      : target
        ? 'fuente-' + selected
        : undefined,
  )
  return (
    <>
      <StudyNotes />
      <section className="station" id="archivo">
        <div>
          <h2>Metodología y archivo</h2>
          <p>
            SNIFA revisado el {date(data.checkedAt)} · {hour(data.checkedAt)} h
            · {age(data.checkedAt, clock)}
          </p>
        </div>
      </section>
      <Card className="panel">
        <Accordion
          key={selected}
          type="multiple"
          defaultValue={selected ? [selected] : []}
        >
          {items.map(([title, content], i) => {
            const Icon = [
              LibraryBig,
              FileClock,
              Scale,
              FileClock,
              ScrollText,
              Network,
              GraduationCap,
              MapIcon,
              MapIcon,
              LibraryBig,
              MapIcon,
              Images,
            ][i]
            // Mantener los originales en el HTML aunque su sección esté cerrada.
            const archive =
              i === 0 ||
              i === items.length - 1 ||
              title === 'Consulta histórica del Minsal y la DGA' ||
              title === 'Recorrido en 3D' ||
              title === 'Los Bronces y la fiscalización' ||
              title === 'Agua potable, riego y alimentos'
            return (
              <AccordionItem
                key={title}
                value={slug(title)}
                id={'fuente-' + slug(title)}
                tabIndex={-1}
              >
                <AccordionTrigger>
                  <span className="flex items-center gap-3">
                    <Icon className="size-5 text-primary" />
                    {title}
                  </span>
                </AccordionTrigger>
                <AccordionContent
                  forceMount={archive || undefined}
                  className={archive ? 'sourcesArchive' : undefined}
                >
                  {content}
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      </Card>
    </>
  )
}
