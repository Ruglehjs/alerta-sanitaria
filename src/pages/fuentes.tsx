import { Source } from '@/components/Source'
import canals from '../../public/data/riego.json'
import municipal from '../../public/data/lo-barnechea.json'
import { Card } from '@/components/ui/card'
import {
  LibraryBig,
  ScrollText,
  FileClock,
  Scale,
  Network,
  Images,
} from 'lucide-react'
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
  siss,
  order,
  charges,
  caseTwo,
  sag,
  waterReport,
  waterSheet,
  waterCharts,
  gates,
  gatesResolution,
  dgaLab,
  dgaCampaigns,
  dgaReport2025,
  smaCase2024,
  smaCharges2024,
  letter21,
} from '@/sources'
import { presidents } from '@/portraits'
import { companyPhotos, minePhoto } from '@/company'
export default function Sources({
  data,
  clock,
}: {
  data: Snapshot
  clock: number
}) {
  const items: [string, React.ReactNode][] = [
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
        {data.batches.toReversed().map((b) => (
          <div key={b.document}>
            <Source href={sma + b.document}>
              Muestreo {date(b.day)} · publicación {date(b.published)} · Anexo
              ZIP
            </Source>
          </div>
        ))}
        <Source href={letter21}>Carta del 21 dic 2026</Source>
        <br />
        <Source href={sma + '2071300009399'}>Carta del 20 dic 2026</Source>
        <h3 className="mt-5">Laboratorio Ambiental de la DGA</h3>
        <p>
          La DGA informó de 13 campañas. Identificamos siete informes de la
          emergencia con 25 muestras de ríos, esteros y canales del 26 de
          noviembre al 10 de diciembre. Comprobamos los datos del portal con
          cada PDF. Se consultan aparte de la serie que entregó la empresa.
        </p>
        <Source href={dgaCampaigns}>DGA · Comunicado del 22 dic 2026</Source>
        <br />
        <Source href={dgaLab}>DGA · Informes de laboratorio</Source>
        <br />
        <Source href="/data/dga.json">Muestras de la DGA · JSON</Source>
      </>,
    ],
    [
      'Cómo leer las series y los colores',
      <>
        <p>
          Comparamos una estación, matriz, fracción y método por vez. Elige 7
          días, 1 mes o 1 año a partir de la última muestra. La curva solo reúne
          valores cotejados con certificado y método DI-212 v2. La planilla
          complementaria del 17 dic cubre fechas anteriores al 9 dic. Sus
          registros se presentan por laboratorio, sin unirlos en una tendencia
          porque no se indica el método de cada análisis. Los huecos no valen
          cero. El símbolo «&lt;» conserva el límite de cuantificación del
          laboratorio y la ficha distingue el de detección. La variación
          porcentual compara las dos últimas muestras cuantificadas
          consecutivas.
        </p>
        <p>
          Para los totales, el rombo rojo indica un valor superior a la
          referencia de riego y el círculo verde azulado, un valor dentro del
          límite. El azul indica que no se aplica esa comparación. El múltiplo
          se obtiene dividiendo la concentración por el límite. Los colores no
          califican la seguridad sanitaria de un lugar.
        </p>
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
      </>,
    ],
    [
      'Agua potable, riego y alimentos',
      <>
        <h3 className="mt-2">Agua potable de la red</h3>
        <p>
          La SISS revisó los controles de la sanitaria realizados por
          laboratorios acreditados en tres comunas. La pestaña Hoja1 contiene
          resultados de metales hasta el 21 de diciembre de 2026. Los máximos se
          calculan con valores cuantificados y se comparan con las referencias
          de los gráficos de la SISS. Los registros con «&lt;» conservan ese
          signo. La serie del río se mantiene aparte.
        </p>
        <Source href={waterReport}>SISS · Comunicado del 22 dic 2026</Source>
        <br />
        <Source href={waterSheet}>SISS · Planilla original XLSX</Source>
        <br />
        <Source href={waterCharts}>SISS · Gráficos PDF</Source>
        <br />
        <Source href={siss}>SISS · Captaciones del 14 dic 2026</Source>
        <h3 className="mt-5">Agua de riego</h3>
        <p>
          La Seremi de Agricultura RM encargó el monitoreo a {canals.laboratory}
          . En{' '}
          <a className="link" href="/alimentos">
            Alimentos
          </a>{' '}
          se transcriben las dos rondas del {date(canals.day)} publicadas por
          ACHIPIA. Las tablas informan seis metales totales y sulfato en mg/L,
          conductividad en µS/cm y pH sin unidad. {canals.method}
          La serie se mantiene separada de los datos del cauce y de la red.
        </p>
        <Source href={canals.source.pdf + '#page=9'}>
          ACHIPIA · Minuta 12 del {date(canals.source.dated)} · pp. 9 y 10
        </Source>
        <br />
        <Source href={canals.source.index}>ACHIPIA · Índice de minutas</Source>
        <h3 className="mt-5">Riego y captaciones</h3>
        <p>
          La orden de cierre de bocatomas se refiere al San Francisco y los
          sistemas que reciben sus aguas. No aporta análisis de alimentos.
        </p>
        <Source href={gatesResolution}>
          DGA RMS · Resolución exenta N.º 2425 del 19 dic 2026
        </Source>
        <br />
        <Source href={gates}>DGA · Comunicado del 20 dic 2026</Source>
        <h3 className="mt-5">Alimentos y otras redes de monitoreo</h3>
        <p>
          El pH, caudal y color no sustituyen los análisis de metales. La
          telemetría hidrométrica no se presenta como medición horaria de
          metales. Las noticias se seleccionan y fechan manualmente.
        </p>
        {[
          [health, 'Minsal · Alerta del 19 dic'],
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
      'Mapa y fotografías',
      <>
        <p>
          El mapa de Mi zona combina límites comunales del MINVU, territorios de
          la SISS, tranques de Sernageomin y direcciones de OpenStreetMap.
          Coordenadas de las estaciones según PuntosMonitoreo del anexo del 20
          dic, huso 19 sur. Consulta las capas y su cobertura en{' '}
          <a className="link" href="/zona">
            Mi zona
          </a>
          .
        </p>
        <p>
          Las fotografías dan contexto al curso de agua o su valle. No
          representan necesariamente la estación ni el día de la muestra.
        </p>
        <p>
          La portada muestra una vista adaptada de Gran Torre Santiago, de
          Deensel, con{' '}
          <a
            className="link"
            href="https://creativecommons.org/licenses/by/2.0/"
          >
            licencia CC BY 2.0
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
        <p>
          El{' '}
          <a className="link" href="/cronologia">
            recorrido por la cronología
          </a>{' '}
          reúne los documentos de cada decisión. Los retratos presidenciales son
          recortes en blanco y negro de las siguientes fotografías.
        </p>
        {presidents.map((p) => (
          <div key={p.id}>
            <Source href={p.url}>
              {p.name} · {p.author}
            </Source>
          </div>
        ))}
        <p>
          La imagen del campamento de Los Bronces es de {minePhoto.year}. Se
          adaptaron el tamaño y el encuadre bajo licencia{' '}
          <a className="link" href={minePhoto.license}>
            CC BY-SA 3.0
          </a>
          .
        </p>
        <Source href={minePhoto.page}>
          {minePhoto.name} · {minePhoto.author}
        </Source>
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
  ]
  return (
    <>
      <section className="station">
        <div>
          <h2>Fuentes y metodología</h2>
          <p>
            SNIFA revisado el {date(data.checkedAt)} · {hour(data.checkedAt)} h
            · {age(data.checkedAt, clock)}
          </p>
        </div>
      </section>
      <Card className="panel">
        <Accordion type="multiple" defaultValue={['0']}>
          {items.map(([title, content], i) => (
            <AccordionItem key={title} value={String(i)}>
              <AccordionTrigger>
                <span className="flex items-center gap-3">
                  {[
                    LibraryBig,
                    Scale,
                    FileClock,
                    ScrollText,
                    Network,
                    Images,
                  ].map((Icon, j) =>
                    i === j ? (
                      <Icon key={j} className="size-5 text-primary" />
                    ) : null,
                  )}
                  {title}
                </span>
              </AccordionTrigger>
              <AccordionContent>{content}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>
    </>
  )
}
