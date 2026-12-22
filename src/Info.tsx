import { Potable } from './Potable'
import { visit, newsPath } from './navigation'
import { ArrowUpRight, Dam, Apple, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle, CardHeader, CardContent } from '@/components/ui/card'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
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
} from './data'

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
} from './sources'
import type { NewsPage } from './reports'
import { presidents } from './portraits'
import { companyPhotos, minePhoto } from './company'
import { Pages } from './Pages'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Landmark,
  Building2,
  Newspaper,
  LibraryBig,
  ScrollText,
  FileClock,
  Scale,
  Network,
  Images,
} from 'lucide-react'
function Source({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Button asChild variant="link" className="sourceLink">
      <a href={href} target="_blank" rel="noreferrer">
        {children}
        <ArrowUpRight />
      </a>
    </Button>
  )
}
function News({ news }: { news: NewsPage }) {
  const { filter, current, pages, total, rows } = news
  const tabs = ['Todas', 'Oficial', 'Prensa', 'Empresa']
  return (
    <>
      <section className="station sectionIntro">
        <div>
          <h2>Noticias</h2>
          <p>Selección revisada el 21 dic 2026</p>
        </div>
      </section>
      <Tabs
        value={filter}
        activationMode="manual"
        onValueChange={(t) => visit(newsPath(t))}
        className="newsTabs"
      >
        <TabsList aria-label="Tipo de fuente" variant="line">
          {tabs.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t} value={t}>
            <p className="newsCount">
              {total} {total === 1 ? 'publicación' : 'publicaciones'} · Página{' '}
              {current} de {pages}
            </p>
            <div className="articles feed">
              {rows.map(([day, kind, source, title, body, href]) => {
                const Icon =
                  kind === 'Oficial'
                    ? Landmark
                    : kind === 'Empresa'
                      ? Building2
                      : Newspaper
                return (
                  <Card key={href}>
                    <CardHeader>
                      <div className="meta">
                        <Icon />
                        {kind} · {date('2026-12-' + day)}
                      </div>
                      <CardTitle>
                        <h3>{title}</h3>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p>{body}</p>
                      <Source href={href}>{source}</Source>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            <Pages
              current={current}
              total={pages}
              href={(n) => newsPath(filter, n)}
              label="Páginas de noticias"
            />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
function Supply({ food }: { food: boolean }) {
  if (!food) return <Potable />
  return (
    <>
      <section className="station">
        <div>
          <h2>Alimentos</h2>
          <p>Revisión editorial del 21 dic 2026</p>
        </div>
      </section>
      <div className="articles">
        <Card>
          <CardHeader>
            <Apple className="text-primary mb-2" />
            <CardTitle>
              <h3>Frutas y hortalizas</h3>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert role="note">
              <Info />
              <AlertTitle className="line-clamp-none">
                Sin resultados públicos verificados
              </AlertTitle>
              <AlertDescription>
                Este tablero no dispone de análisis por producto, lote y lugar
                de origen.
              </AlertDescription>
            </Alert>
            <p>
              El Ministerio de Salud informó que evaluaba los alimentos regados
              con agua del Mapocho. La concentración de un metal en el agua de
              riego no indica cuánto hay en un alimento.
            </p>
            <Source href={health}>Alerta Minsal · 19 dic 2026</Source>
            <br />
            <Source href={sag}>Servicio Agrícola y Ganadero</Source>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Dam className="text-primary mb-2" />
            <CardTitle>
              <h3>Riego y captaciones</h3>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>
              El 19 de diciembre de 2026, la Dirección General de Aguas (DGA)
              ordenó cerrar las bocatomas del río San Francisco y de los cauces,
              canales y sistemas que reciben sus aguas. La medida rige desde la
              notificación de la resolución.
            </p>
            <p>
              La orden no identifica qué cultivos recibieron esa agua ni
              determina la calidad del agua potable de la red.
            </p>
            <Source href={gatesResolution}>
              Res. Ex. DGA RMS N.º 2425 · PDF
            </Source>
            <br />
            <Source href={gates}>Comunicado de la DGA · 20 dic 2026</Source>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
function Sources({ data, clock }: { data: Snapshot; clock: number }) {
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
        <Source href={sma + '2071300009399'}>Carta del 20 dic 2026</Source>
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
      </>,
    ],
    [
      'Los Bronces y la fiscalización',
      <>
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
          laboratorios acreditados en tres comunas. La hoja Detalle contiene
          resultados de metales hasta el 19 de diciembre de 2026. El día 20 solo
          incluye mediciones en terreno. Los máximos se calculan con valores
          cuantificados y se comparan con las referencias de la hoja Resumen.
          Los registros con «&lt;» conservan ese signo. La serie del río se
          mantiene aparte.
        </p>
        <Source href={waterReport}>SISS · Comunicado del 21 dic 2026</Source>
        <br />
        <Source href={waterSheet}>SISS · Planilla original XLSX</Source>
        <br />
        <Source href={waterCharts}>SISS · Gráficos PDF</Source>
        <br />
        <Source href={siss}>SISS · Captaciones del 14 dic 2026</Source>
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
export default function InfoPage({
  page,
  data,
  clock,
  news,
}: {
  news?: NewsPage
  page: string
  data: Snapshot
  clock: number
}) {
  if (page === 'noticias' && news) return <News news={news} />
  if (page === 'fuentes') return <Sources data={data} clock={clock} />
  return <Supply food={page === 'alimentos'} />
}
