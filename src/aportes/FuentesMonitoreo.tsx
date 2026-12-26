import { sma } from '@/data'
import edition from './edicion.json'

export function CeaFiles({ days }: { days?: string[] }) {
  const matches = edition.sma.filter(
    (source) => !days || days.includes(source.day),
  )
  return (
    <div className="broncesSourcesList ex-links">
      {matches.map(({ day, document, published }) => (
        <a key={day} href={sma + document} target="_blank" rel="noreferrer">
          CEA · Anexos del {Number(day.slice(-2))} dic
          {day === '2026-12-17' && ', con la complementaria'}
          {day !== published &&
            ', publicados el ' + Number(published.slice(-2))}{' '}
          (ZIP)
        </a>
      ))}
    </div>
  )
}

export function PublicSources({
  fieldReviewed = false,
}: {
  fieldReviewed?: boolean
}) {
  return (
    <>
      <h3>Cómo cruzamos el plan con las mediciones públicas</h3>
      <p>
        La planilla filtrada 544889 identifica los puntos de control. Las
        concentraciones provienen de los anexos que publicó la SMA y de los
        informes de la DGA.
      </p>
      <details className="researchReadings ex-fold">
        <summary>Puntos de control y cálculo de la baja del cobre</summary>
        <p>
          El registro de compromisos de Los Bronces, fechado el 15 de octubre de
          2026, menciona controles diarios de calidad del agua durante una
          descarga excepcional de drenajes y por uno o dos días más para
          verificar si bajan las concentraciones. El registro continuo
          corresponde al caudal vertido.
        </p>
        <p>
          Alerta Sanitaria cruzó los tres lugares de la planilla interna 544889
          (Hoja1, fila 70, compromiso LB-0014-0381) con los anexos de diciembre.
          Son Paso Marchant (SF-PMS) y el punto antes de Yerba Loca (SF-AYL), en
          el estero San Francisco, y Los Almendros (RM-LA), en el río Mapocho.
        </p>
        <p>
          El Centro de Ecología Aplicada (CEA) tomó 45 muestras puntuales entre
          el 9 y el 23 de diciembre. En cada una se revisaron siete resultados
          de metales. Una toma diaria no permite conocer el máximo de todo el
          día ni acreditar que se cumplió cada medida.
        </p>
        <p>
          Para calcular la baja del cobre total, comparamos la toma del 23 de
          diciembre con la del 19 en cada lugar. Dividimos la diferencia por la
          concentración del 19. También comparamos el 23 con el 18, el día
          anterior al alza. Las horas de toma varían.
        </p>
        <p>
          La procedencia de la planilla filtrada no cuenta con certificación
          independiente. Para identificar los lugares usamos el reporte del CEA
          del 23, tabla 2, páginas 5 y 6. La medida 3 de la SMA de diciembre
          abarca cinco puntos y tiene un alcance distinto.
        </p>

        <div className="broncesSourcesList ex-links">
          <a
            href="https://snifa.sma.gob.cl/General/Descargar/2070300009338#page=3"
            target="_blank"
            rel="noreferrer"
          >
            SMA · Plan ante descargas, pág. 3
          </a>
          <a
            href="https://www.ciperchile.cl/wp-content/uploads/6481_2007_11_26_RE.pdf#page=149"
            target="_blank"
            rel="noreferrer"
          >
            Resolución de 2007 · Códigos, pág. 149
          </a>
          <a
            href="https://firma.sea.gob.cl/publicaciones/2025/04/04/1743777259_2164849045#page=72"
            target="_blank"
            rel="noreferrer"
          >
            SEA · Paso Marchant, pág. 72
          </a>
          <a
            href="https://firma.sea.gob.cl/publicaciones/2025/04/04/1743777259_2164849045#page=154"
            target="_blank"
            rel="noreferrer"
          >
            SEA · Unidad de conductividad del control trimestral, págs. 154 y
            155
          </a>
        </div>
      </details>
      {fieldReviewed && (
        <details className="researchReadings ex-fold">
          <summary>Cómo cotejamos las 450 lecturas de terreno</summary>
          <p>
            Del 9 al 23 de diciembre de 2026 cotejamos 450 lecturas de 75 tomas
            en los cinco puntos de la SMA. Para cada toma revisamos pH,
            conductividad, oxígeno disuelto, potencial redox, sólidos disueltos
            y temperatura. Encontramos tres diferencias de valor. Los 75
            resultados de pH de laboratorio coinciden con sus certificados.
          </p>
          <p>
            Usamos la hoja DatosMonitoreo y las páginas 3 y 4 de cada acta. En
            las cinco actas del 13, el texto extraído omite un punto del
            identificador. El certificado de cada muestra, página 1, confirma el
            número del acta, la estación, la fecha y la hora inicial.
            Distinguimos la hora de inicio de la toma de la hora de lectura del
            equipo.
          </p>
          <p>
            La hora de inicio difiere en dos tomas. El 17 en Los Almendros, la
            planilla dice 10:26 y el acta E-IAT1580 dice 10:48. El 19 en San
            Francisco (SF-VTO), la planilla dice 08:25 y el acta E-IAT1711 dice
            08:08. Los certificados coinciden con las actas.
          </p>
          <p>
            Para las tres diferencias de valor contrastamos también la planilla
            complementaria del 17 de diciembre. Conservamos cada versión. No
            encontramos una explicación de las diferencias en los documentos
            revisados.
          </p>
        </details>
      )}
      <details className="researchReadings ex-fold">
        <summary>Manganeso, níquel y muestras de la DGA</summary>
        <p>
          En Los Almendros, el CEA identificó la muestra del 10 de diciembre
          como 69315-1/2026.0. La hora y el manganeso disuelto figuran en la
          página 1 del certificado y en la fila 70 de DatosMonitoreo. La
          Dirección General de Aguas (DGA) informa la hora de la muestra 1 en la
          página 1 del informe 411-A/26 y el resultado en la página 3.
        </p>
        <p>
          El informe 423/26 de la DGA identifica la muestra 1 del 17 de
          diciembre, a las 11:05. La hora está en la página 1, el cobre en la 2
          y el hierro y el manganeso en la 3. El CEA registró la muestra
          71674-1/2026.0 en las filas 176 a 183 del anexo de ese día. La
          planilla de compromisos identifica el lugar y la frecuencia de los
          controles. No contiene esas concentraciones.
        </p>
        <p>
          Para el período del 9 al 23 de diciembre de 2026 revisamos los cinco
          puntos de la SMA. Comparamos las 75 tomas del CEA con 26 registros de
          siete informes de la DGA. Seis pares coincidieron en fecha, sector y
          fracción. Ocho registros de la DGA eran de canales de riego, ocho
          correspondían a otros lugares y cuatro no informaban manganeso
          disuelto.
        </p>
        <p>
          San Francisco antes de Yerba Loca y Yerba Loca antes de San Francisco
          son dos cauces distintos. En los anexos del 10 y del 15, las filas 42
          y 56 de DatosMonitoreo corresponden a esos dos puntos. En la DGA son
          las muestras 1 y 2 del informe 412-A/26 y las muestras 5 y 6 del
          418/26. Los métodos fueron DI-212 v2 (CEA) y SM 3120 B (DGA).
        </p>
        <p>
          El 412/26 indica níquel en la página 2 donde seis cifras coinciden con
          las de manganeso del 412-A/26. Se conservaron los rótulos de cada
          informe y se dejó pendiente la causa. El 412/26 no se sumó a la serie
          de manganeso.
        </p>

        <div className="broncesSourcesList ex-links">
          <a
            href="https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20418-26.pdf#page=3"
            target="_blank"
            rel="noreferrer"
          >
            DGA · Informe 418/26, pág. 3
          </a>
          <a
            href="https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-A-26.pdf#page=3"
            target="_blank"
            rel="noreferrer"
          >
            DGA · Informe 412-A/26, págs. 3 y 4
          </a>
          <a
            href="https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20412-26.pdf#page=2"
            target="_blank"
            rel="noreferrer"
          >
            DGA · Informe 412/26, pág. 2
          </a>
          <a
            href="https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20423-26.pdf#page=3"
            target="_blank"
            rel="noreferrer"
          >
            DGA · Informe 423/26, pág. 3
          </a>
          <a
            href="https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/api/informes/Informe%20de%20ensayo%20411-A-26.pdf#page=3"
            target="_blank"
            rel="noreferrer"
          >
            DGA · Informe 411-A/26, pág. 3
          </a>
        </div>
      </details>
      <details className="researchReadings ex-fold">
        <summary>Los 15 anexos de diciembre de 2026</summary>
        <p>
          Cada enlace abre el archivo público de la SMA. Indicamos la fecha de
          toma y, si es distinta, la de publicación.
        </p>
        <CeaFiles />
      </details>
    </>
  )
}
