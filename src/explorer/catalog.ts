import type { Reading, Study } from './types'
import { date, hour, sma, type Snapshot } from '../data'
import { campaigns, magnitude, municipalCodes } from '../irrigation'
import type archiveFile from '../../public/data/archivo/RM-LA-mn.json'
import dga from '../../public/data/dga.json'
import regional from '../../public/data/gore.json'
import municipal from '../../public/data/lo-barnechea.json'
import potable from '../../public/data/potable.json'
import report from '../../public/data/reporte-mapocho.json'
import irrigation from '../../public/data/riego.json'
import schema from '../../public/data/schema.json'
import preliminaryDga from '../../public/data/dga-2026-12-28.json'
import followUpDga from '../../public/data/dga-2026-12-29.json'
import additionalReports from './data/dga-2026-12-22.json'
import laboratory from './data/laboratorio-mapocho-2026.json'
import maipo from './data/maipo-2026-12-20.json'
import government from './data/gob-2026-12-24.json'
import update from './data/gob-2026-12-25.json'
import update26 from './data/gob-2026-12-26.json' with { type: 'json' }
import update27 from './data/gob-2026-12-27.json' with { type: 'json' }
import update28 from './data/gob-2026-12-28.json' with { type: 'json' }
import update29 from './data/gob-2026-12-29.json' with { type: 'json' }

const archive = import.meta.glob<typeof archiveFile>(
  '../../public/data/archivo/*.json',
  {
    eager: true,
    import: 'default',
  },
)

function study(
  id: string,
  area: Study['area'],
  title: string,
  short: string,
  info: string,
  mode: Study['mode'] = 'spot',
): Study {
  return { id, area, title, short, info, mode, points: [] }
}

type Sample = Omit<
  Reading,
  'study' | 'parameter' | 'raw' | 'value' | 'limit' | 'method' | 'time'
> & {
  method?: string
  time?: string
}
type Numeric = {
  op: string
  value: number
  row: number
  ld?: number
  lq?: number
}

const decimals = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 9,
})
const integers = new Intl.NumberFormat('es-CL')
function digits(n: number) {
  return (Number.isInteger(n) ? integers : decimals).format(n)
}

// Un «<» conserva el umbral publicado. Una celda ausente no aporta una lectura.
function add(
  target: Study,
  sample: Sample,
  parameter: string,
  result: string | Numeric | null,
) {
  if (result == null) return
  const text = typeof result === 'string'
  const censored = text ? result.startsWith('<') : result.op === '<'
  const n = text ? magnitude(result.replace(/^<\s*/, '')) : result.value
  if (n === null || !Number.isFinite(n) || !parameter)
    throw Error(`Resultado inválido en ${sample.source} · ${parameter}`)
  target.points.push({
    study: target.id,
    time: '',
    method: 'Sin informar',
    dateLabel: 'Publicado',
    ...sample,
    parameter,
    raw: text ? result : (censored ? '<' : '') + digits(n),
    value: censored ? null : n,
    limit: censored ? n : null,
    ...(!text && { row: result.row, ld: result.ld, lq: result.lq }),
  })
}

function snifa(document: string, published: string) {
  return { source: 'SNIFA · ' + document, url: sma + document, published }
}

function daily(snapshot: Snapshot) {
  const series = study(
    'sma',
    'rio',
    'Anglo American · SMA',
    'Anglo American',
    'Muestras entregadas por la empresa a la SMA. Laboratorio ETFA 017-01. El límite de riego sirve como referencia de uso del agua.',
    'daily',
  )
  // El estado inicial de SSR solo contiene batches y checkedAt.
  const method =
    'method' in snapshot && typeof snapshot.method === 'string'
      ? snapshot.method
      : schema.properties.method.const
  for (const batch of snapshot.batches) {
    const document = snifa(batch.document, batch.published)
    for (const s of batch.samples) {
      const time = hour(s.sampledAt)
      const sample = {
        ...document,
        method,
        site: s.station,
        day: batch.day,
        time,
        sample: s.sample,
        note: s.fieldReport
          ? `El certificado y el acta de terreno señalan las ${time}. La planilla registra las ${hour(s.sheetAt)}.`
          : undefined,
      }
      for (const [key, result] of Object.entries(s.results))
        add(series, sample, key, result)
    }
  }
  return series
}

function dgaSite(name: string, id: string) {
  if (/Los Almendros/i.test(name)) return 'RM-LA'
  if (/^P cabimbao /i.test(name)) return 'Maipo en Cabimbao'
  // Los informes del 22 abrevian los puntos de las rondas del 18 y el 21.
  // fullSite conserva siempre la denominación que figura en el PDF.
  if (/^MP-2\.2\b|^RIO MAPOCHO DESPUES DE JUNTA E\. COLINA$/.test(name))
    return 'MP-CO'
  if (/^MP-2\.3\b|^RIO MAPOCHO D\/JUNTA CON ZANJON DE LA AGUADA$/.test(name))
    return 'MP-ZA'
  if (/^MP-2[- ]|^RIO MAPOCHO EN EL MONTE$/.test(name)) return 'MP-EM'
  if (name === 'MP-2.1 Mapocho en las Hualtatas')
    return 'MP-2.1 Mapocho en Las Hualtatas'
  if (name === 'Confluencia/La Disputada') return 'Confluencia / La Disputada'
  if (name === 'P PUENTE(PUENTE LO GALLARDO)') return 'Puente Lo Gallardo'
  if (name === 'RIO MAIPO EN NALTAHUA') return 'Maipo en Naltahua'
  if (/^P desemboca /.test(name)) return 'Desembocadura del Maipo'
  if (/San Francisco antes|^FRA NSCA OBS/i.test(name) || id === '391/26')
    return 'DGA-SF'
  if (/Yerba Loca antes/i.test(name)) return 'DGA-YL'
  if (/Molina antes/i.test(name)) return 'DGA-MO'
  return name.replace(/^P\d+\s*[-–]?\s*/, '').replace(/\s*\(Bidón.*$/, '')
}

function dgaStudies() {
  const spill = study(
    'dga',
    'rio',
    'DGA · Seguimiento del derrame',
    'DGA · Derrame',
    'Laboratorio Ambiental DGA. Cada punto conserva su hora y número de informe. Los días sin muestreo quedan vacíos.',
  )
  const nsca = study(
    'nsca',
    'rio',
    'DGA · Seguimiento NSCA Maipo',
    'DGA · NSCA',
    'Campaña de seguimiento del Maipo. Estación MP1, BNA 05722002-3. El informe no establece la causa del resultado.',
  )
  const canals = study(
    'dagua',
    'riego',
    'DGA · Canales de riego',
    'DGA · Canales',
    'Campañas de la DGA del 7 y 9 de diciembre. Los puntos se identifican según cada informe.',
  )
  for (const { report: id, day, samples, issued, pdf } of [
    ...dga.reports,
    ...additionalReports,
  ]) {
    const target =
      id === '423/26'
        ? nsca
        : ['407/26', '408/26'].includes(id)
          ? canals
          : spill
    for (const s of samples) {
      const sample = {
        site: dgaSite(s.station, id),
        fullSite: s.station,
        day,
        time: s.time,
        sample: 'Muestra ' + s.number,
        source: 'Informe DGA ' + id,
        url: pdf,
        published: issued,
        dateLabel: 'Emitido',
        note:
          target === nsca
            ? 'Control 20261309 · Seguimiento NSCA Maipo.'
            : undefined,
      }
      for (const [key, raw] of Object.entries(s.values)) {
        const method =
          key === 'ph' || key === 'As'
            ? dga.methods[key]
            : dga.methods.metalsExceptAs
        add(
          target,
          { ...sample, method },
          key.toLowerCase().replace('-', ''),
          raw,
        )
      }
    }
  }
  for (const r of [...preliminaryDga.reports, ...followUpDga.reports]) {
    const columns: Partial<
      Record<
        string,
        { page: number; method: string | null; ld: number | null; unit: string }
      >
    > = r.parameters
    for (const s of r.samples) {
      for (const [key, value] of Object.entries(s.values)) {
        const p = columns[value.column]
        if (!p) throw Error('Falta la columna DGA ' + value.column)
        add(
          spill,
          {
            site: dgaSite(s.station, r.report),
            fullSite: s.station,
            day: s.day,
            time: s.time,
            sample: 'Muestra ' + s.number,
            preliminary: true,
            source: 'Informe preliminar DGA ' + r.report + ' · pág. ' + p.page,
            url: r.pdf + '#page=' + p.page,
            published: r.issued,
            dateLabel: 'Emitido',
            method: p.method ?? 'Parámetro de terreno · ' + p.unit,
            ld: p.ld ?? undefined,
            note:
              'Control ' +
              r.control +
              '. El catálogo de la DGA distingue metales totales y disueltos. Consulta del ' +
              date(r.checkedAt) +
              ' a las ' +
              hour(r.checkedAt) +
              ' h de Chile. No consta la primera publicación.' +
              (s.station === 'MA-06'
                ? ' La DGA identifica el punto solo como MA-06. No precisa el cauce.'
                : '') +
              (p.page === 3 && ['432/26', '433/26', '440/26'].includes(r.report)
                ? ' La página 3 tiene la cabecera incompleta. Los valores y números de muestra coinciden con el índice de la DGA.'
                : ''),
          },
          key,
          value.raw,
        )
      }
    }
  }
  return [spill, nsca, canals]
}

function mapochoLaboratory() {
  const target = study(
    'laboratorio',
    'rio',
    'DGA · Otros controles del Mapocho',
    'DGA · Laboratorio',
    'El Laboratorio Ambiental de la DGA midió la calidad del agua en cinco puntos del Mapocho. Los resultados ya publicados del derrame y de la norma ambiental siguen en sus propios estudios.',
  )
  for (const { report, issued, pdf, samples } of laboratory.reports) {
    for (const s of samples) {
      const sample = {
        site: s.site,
        fullSite: s.bna ? `${s.station} · BNA ${s.bna}` : s.station,
        day: s.day,
        time: s.time,
        sample: 'Muestra ' + s.number,
        url: pdf,
        published: issued,
        dateLabel: 'Emitido',
      }
      // Todas las páginas de una misma toma comparten el PDF y la muestra.
      // Las columnas sin fracción explícita se identifican con el sufijo x.
      for (const [page, values] of s.pages.entries()) {
        for (const [key, raw] of Object.entries(values)) {
          const p =
            laboratory.parameters[key as keyof typeof laboratory.parameters]
          const ld = p?.ld ? magnitude(p.ld) : undefined
          if (!p || ld === null)
            throw Error(`Columna de la DGA inválida en ${report} · ${key}`)
          add(
            target,
            {
              ...sample,
              source: `Informe DGA ${report} · pág. ${page + 1}`,
              method: p.method,
              ld,
              note: `Columna «${p.column}» (${p.unit}).`,
            },
            key,
            raw,
          )
        }
      }
    }
  }
  return target
}

function localStudies() {
  const gore = study(
    'gore',
    'rio',
    'Gobierno de Santiago',
    'GORE',
    'Dos muestras del 4 de diciembre. La publicación no informa hora, método ni fracción.',
  )
  for (const p of regional.points) {
    add(
      gore,
      {
        site: p.station,
        day: regional.day,
        source: regional.publisher,
        url: regional.source,
        published: regional.published,
      },
      'mnx',
      digits(p.value),
    )
  }

  const first = study(
    'muni',
    'rio',
    'Lo Barnechea · Informe inicial',
    'AirTestLab',
    `Análisis municipal de metales totales y pH. Cadena de custodia ${municipal.custody}.`,
  )
  for (const [i, p] of municipal.points.entries()) {
    const sample = {
      site: p.location,
      fullSite: p.stream + ' · ' + p.location,
      day: municipal.day,
      time: p.time,
      sample: 'Punto ' + p.point,
      source: municipal.lab + ' ' + p.report,
      url: municipal.source,
      published: municipal.published,
    }
    for (const { parameter, values } of municipal.results)
      add(first, sample, municipalCodes[parameter], values[i])
  }

  const follow = study(
    'muni2',
    'rio',
    'Lo Barnechea · Segundo informe',
    'AirTestLab',
    'La segunda publicación omite la hora y la fracción de los metales. Los puntos se mantienen separados del primer informe.',
  )
  const { followUp } = municipal
  for (const p of followUp.points) {
    const sample = {
      site: p.location,
      fullSite: p.stream + ' · ' + p.location,
      day: followUp.day,
      source: followUp.lab + ' · Seguimiento municipal',
      url: followUp.source,
      published: followUp.published,
    }
    add(follow, sample, 'mnx', p.manganese)
    add(follow, sample, 'cux', p.copper)
  }
  return [gore, first, follow]
}

function universityStudies() {
  const river = study(
    'maipo',
    'rio',
    'Maipo · PUCV y UPLA',
    'PUCV y UPLA',
    'M1, M3 y M4 son puntos del río Maipo en la provincia de San Antonio. La PUCV y la UPLA analizaron muestras de cada punto por separado.',
    'labs',
  )
  const well = study(
    'cuncumen',
    'captacion',
    'Cuncumén · PUCV y UPLA',
    'PUCV y UPLA',
    'Agua subterránea del pozo de Cuncumén antes del tratamiento. Estos resultados preliminares no describen el agua de la red.',
    'labs',
  )
  for (const point of maipo.points) {
    const target = { rio: river, captacion: well }[point.matrix]
    if (!target) throw Error('Matriz desconocida en el informe del Maipo')
    for (const [lab, results] of Object.entries(point.results)) {
      const sample = {
        site: point.site,
        fullSite: point.location + ' · ' + point.code,
        day: maipo.day,
        sample: lab,
        source: maipo.source,
        url: maipo.report + '#page=3',
        published: maipo.published,
        dateLabel: 'Difundido',
        method: maipo.methods[lab as keyof typeof maipo.methods],
        note: 'Resultado preliminar. El informe identifica la fracción total en la página 1 y los métodos en las páginas 2 y 3. La referencia es para riego.',
      }
      // El extracto conserva las claves originales de la figura. La página 1
      // del informe completo precisa que los dos metales son totales.
      add(target, sample, 'mn', results.mnx)
      add(target, sample, 'cu', results.cux)
    }
  }
  return [river, well]
}

function archiveStudies() {
  const labs = new Map(
    ['017-01', '023-01'].map((lab) => [
      lab,
      study(
        'arc' + lab,
        'rio',
        'Archivo SMA · ETFA ' + lab,
        'ETFA ' + lab,
        `Planilla complementaria de la empresa. Laboratorio ${lab}. Se conservan las muestras simultáneas y sus códigos. Técnica instrumental sin informar.`,
      ),
    ]),
  )
  for (const file of Object.values(archive)) {
    const document = snifa(file.document, file.published)
    for (const r of file.readings) {
      const target = labs.get(r.lab)
      if (!target) throw Error('Laboratorio fuera de catálogo · ' + r.lab)
      add(
        target,
        {
          ...document,
          site: file.station,
          day: r.at.slice(0, 10),
          time: r.at.slice(11, 16),
          sample: r.sample,
        },
        file.metal,
        r,
      )
    }
  }
  return [...labs.values()]
}

function intakeStudies() {
  const maxima = study(
    'peak',
    'captacion',
    'Aguas Andinas · Máximo diario',
    'Aguas Andinas',
    'Agua del río antes del tratamiento. Falta confirmar si la cifra del 22 es un máximo diario. El 24 incluye solo datos hasta las 12:00.',
    'max',
  )
  const { peak } = government
  const { intake } = report
  const { site, earlier } = intake
  for (const [day, raw] of Object.entries(peak.values)) {
    add(
      maxima,
      {
        site,
        day,
        source: 'Aguas Andinas vía Gob.cl',
        url: peak.url,
        published: government.consulted,
        dateLabel: 'Consultado',
        sample:
          day === peak.partialDay
            ? 'Máximo hasta las ' + peak.until
            : 'Máximo diario',
      },
      'mnx',
      raw,
    )
  }
  const siss = study(
    'siss',
    'captacion',
    'San Enrique · Lecturas puntuales',
    'San Enrique',
    'Agua cruda de la captación. Cada registro corresponde a una hora concreta comunicada por el Gobierno. La fracción y el método no están publicados.',
  )
  const readings: (Pick<Reading, 'day' | 'time' | 'url' | 'note'> & {
    value: string
    source?: string
  })[] = [
    { day: report.day, ...earlier },
    {
      day: report.day,
      time: intake.time,
      value: intake.value,
      url: report.url,
    },
    {
      ...update.previous,
      url: update.figure,
      source: 'Aguas Andinas vía Gob.cl',
    },
    { ...government.intake, url: government.url },
    { ...update.intake, url: update.url },
    { ...update.evening, url: update.url },
    { ...update26.intake, url: update26.bulletin },
    {
      ...update27.intake,
      url: update27.bulletin,
      note:
        update27.note +
        ' Consulta del ' +
        date(update27.bulletinCheckedAt) +
        ' a las ' +
        hour(update27.bulletinCheckedAt) +
        ' h de Chile.',
    },
    {
      ...update28.intake,
      url: update28.figure,
      note:
        update28.note +
        ' Consulta del ' +
        date(update28.figureCheckedAt) +
        ' a las ' +
        hour(update28.figureCheckedAt) +
        ' h de Chile.',
    },
    {
      ...update29.intake,
      source: update29.provider + ' vía Gob.cl',
      url: update29.figure,
      note:
        update29.note +
        ' Consulta del ' +
        date(update29.checkedAt) +
        ' a las ' +
        hour(update29.checkedAt) +
        ' h de Chile.',
    },
  ]
  for (const { day, time, value, url, note, source } of readings) {
    add(
      siss,
      {
        site,
        day,
        time,
        source: source ?? 'SISS vía Gob.cl',
        url,
        published:
          url === update.figure
            ? update.consulted
            : url === update27.bulletin
              ? update27.published
              : day,
        dateLabel: url === update.figure ? 'Consultado' : 'Reporte',
        note,
      },
      'mnx',
      value,
    )
  }
  return [maxima, siss]
}

function irrigationStudies() {
  const anam = study(
    'anam',
    'riego',
    'ANAM · Minuta de ACHIPIA',
    'ANAM · ACHIPIA',
    'La Seremi de Agricultura RM encargó los análisis a ANAM. La bocatoma de Las Mercedes y la toma dentro del canal se muestran por separado. Esperanza Bajo estaba seco el 23 y volvió a tener agua el 26. Quedan lecturas de conductividad del 22 y del 26 en revisión.',
  )
  for (const campaign of campaigns) {
    const canals = [...campaign.sites].sort(
      (a, b) => Number(b.code === 'MAL') - Number(a.code === 'MAL'),
    )
    for (const canal of canals) {
      for (const {
        time,
        page,
        values,
        source: sampleSource = campaign.source,
      } of canal.samples) {
        for (const [i, parameter] of campaign.parameters.entries()) {
          const source = parameter.source ?? sampleSource
          const sample = {
            site: canal.name,
            day: campaign.day,
            time,
            sample: canal.pointType
              ? [campaign.campaign, canal.code, campaign.slot]
                  .filter(Boolean)
                  .join(' · ')
              : 'Canal ' + canal.code,
            source: source.title + ' · pág. ' + page,
            url: source.pdf + '#page=' + page,
            published: source.dated,
            ...(source.checkedAt && {
              dateLabel: 'Documento fechado',
              slot: campaign.slot,
              note: [
                campaign.note,
                'Compuertas según el calendario revisado de ACHIPIA (minuta 15 del 27 dic, pp. 8 y 31) · ' +
                  campaign.gatesCalendar +
                  '.',
                'Consulta del ' +
                  date(source.checkedAt) +
                  ' a las ' +
                  hour(source.checkedAt) +
                  ' h de Chile. Sin fecha confirmada de primera publicación.',
              ].join(' '),
            }),
          }
          const extra = parameter.page
          const origin = extra
            ? {
                ...sample,
                source: source.title + ' · pág. ' + extra,
                url: source.pdf + '#page=' + extra,
                note:
                  'La hora corresponde a la toma del canal en la página ' +
                  page +
                  ' de la misma minuta.',
              }
            : sample
          add(anam, origin, parameter.code.toLowerCase(), values[i])
        }
      }
    }
  }
  const preliminary = study(
    'pre',
    'riego',
    'ANAM · Preliminares en Gob.cl',
    'ANAM · Preliminar',
    'Resultados preliminares sin fracción informada. En Esperanza Bajo se tomó la última muestra el 22. El 23 el canal estaba seco.',
  )
  for (const [code, { day, time, values }] of Object.entries(
    government.preliminary,
  )) {
    const canal = irrigation.sites.find((s) => s.code === code)
    if (!canal) throw Error('Canal fuera de catálogo · ' + code)
    const sample = {
      site: canal.name,
      day,
      time,
      sample: 'Preliminar',
      source: 'Gob.cl · ANAM',
      url: government.url,
      published: government.consulted,
      dateLabel: 'Consultado',
    }
    for (const [key, raw] of Object.entries(values))
      add(preliminary, sample, key, raw)
  }
  return [anam, preliminary]
}

function network() {
  const red = study(
    'red',
    'potable',
    'SISS · Agua de la red',
    'SISS · Red',
    'Resultados agrupados por comuna. Puede haber varias direcciones y horas en el mismo día. No describen una vivienda particular.',
  )
  for (const r of potable.readings) {
    add(
      red,
      {
        site: r.town,
        day: r.date.slice(0, 10),
        time: r.date.slice(11, 16),
        source: 'SISS · Aguas Cordillera',
        url: potable.source,
        published: potable.published,
        sample: 'Hoja1 · Fila ' + r.row,
      },
      r.metal,
      r,
    )
  }
  return red
}

export function catalog(snapshot: Snapshot): Study[] {
  // El orden de aparición define los selectores. El modelo ordena cada serie por fecha y hora.
  return [
    daily(snapshot),
    ...dgaStudies(),
    mapochoLaboratory(),
    ...universityStudies(),
    ...localStudies(),
    ...archiveStudies(),
    ...intakeStudies(),
    ...irrigationStudies(),
    network(),
  ]
}
