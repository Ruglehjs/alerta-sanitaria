// Solo para la compilación. Usar las mismas síntesis que las fichas consultables.
// El servidor de preguntas no necesita permisos sobre los archivos de trabajo.
import { date, type Snapshot } from '../data'
import { antecedentes, antecedentPath } from '../aportes/antecedentes'
import { compareReports } from '../aportes/cotejo'
import {
  archiveReview,
  archiveSummary,
  findingPath,
  findingViews,
  investigationPath,
} from '../aportes/informe'
import { archiveLabel } from '../aportes/monitoreo'
import { summaryFor, type Summary } from '../aportes/resumen'
import { colinaPath } from '../aportes/colina'
import { lawPath } from '../aportes/ley'
import { lawVersion, overview, topics } from '../aportes/guiaLey'
import { readingPath, readings } from '../aportes/referencias'
import findings from '../explorer/data/los-bronces.json'
import { archiveQueries } from './archiveQueries'
import type { Entry } from './model'

function table(item: Pick<Summary, 'filas' | 'rotulo' | 'columnas'>) {
  const lines = item.filas.map(({ etiqueta, valor, hora, otro, otraHora }) => {
    const [a, b] = item.columnas ?? []
    return [etiqueta, a, valor, hora, b, otro, otraHora]
      .filter(Boolean)
      .join(' · ')
  })
  return [item.rotulo, ...lines].join('. ')
}

export function contributions(snapshot: Snapshot) {
  const entries: Entry[] = []
  function add(entry: Omit<Entry, 'group'>) {
    entries.push({ group: 'aportes', ...entry })
  }

  add({
    title: 'Bibliografía del Mapocho y el Maipo',
    href: readingPath('mapocho'),
    meta: 'Lecturas de la comunidad · Aporte ciudadano sin firma',
    excerpt:
      'Estas ' +
      readings.length +
      ' lecturas ayudan a entender qué se ha estudiado. No indican si hoy es seguro usar el agua.',
  })
  for (const r of readings) {
    add({
      title: r.titulo,
      href: readingPath(
        r.tema === 'Cuenca del Maipo' ? 'maipo' : 'mapocho',
        r.numero,
      ),
      meta: [r.autor, r.fecha, r.lugar, r.acceso].join(' · '),
      keywords: [
        r.tema,
        r.resumen,
        r.documento,
        r.doi,
        r.otroDoi,
        r.alcance,
      ].join(' '),
      excerpt: r.resumen + ' ' + r.alcance,
      passages: [
        [r.documento, r.ubicacion, r.nota].filter(Boolean).join(' · '),
      ],
    })
  }

  for (const topic of [undefined, ...topics]) {
    const row = topic ?? overview
    const details = topic?.detalles ?? []
    add({
      title: row.titulo,
      href: lawPath('mapocho', topic?.id),
      meta: 'Guía ciudadana · Ley 19.300 · Chile',
      excerpt: row.resumen + ' ' + row.alcance,
      passages: [table(row) + '. ' + row.referencia, ...details],
      keywords: [row.resumen, row.alcance, row.referencia, ...details].join(
        ' ',
      ),
      ...(!topic && { document: lawVersion }),
    })
  }

  const facts = compareReports(snapshot)
  add({
    title: '¿Qué dicen los archivos de Los Bronces?',
    href: investigationPath,
    meta: archiveLabel + ' · Alerta Sanitaria',
    excerpt: archiveSummary + ' ' + archiveReview,
    keywords: findings.map((f) => f.corto).join(' '),
    sections: findings.map((f) => findingPath(f.id)),
  })
  for (const item of findings) {
    const meta = [item.lugar, item.fecha, item.tema, 'Los Bronces'].join(' · ')
    // Las fechas de los otros aportes corresponden a documentos o revisiones.
    const incident =
      item.id === 'quilapilun' && item.fecha === '11 mar 2019'
        ? { eventDay: '2019-03-11' }
        : item.id === 'colina' && item.fecha === '1 y 2 ene 2019'
          ? { eventDay: '2019-01-01', eventEnd: '2019-01-02' }
          : {}
    const keys = [
      archiveLabel,
      item.metodo,
      ...item.fuentes.map((s) => s.nombre),
    ]
    for (const view of [undefined, ...findingViews(item, facts)]) {
      const href = findingPath(item.id, view)
      if (view === 'fuentes') {
        add({
          href,
          meta,
          title: 'Fuentes y método · ' + item.corto,
          place: item.lugar,
          ...incident,
          excerpt: archiveReview,
          passages: item.fuentes.map((s) => s.nombre + '. ' + s.lugar),
          keywords: keys.join(' '),
        })
        continue
      }
      const s = summaryFor(item, view, facts)
      const method = view === 'analisis' && item.id !== 'monitoreo'
      // Si el cotejo de esta edición retiró una comparación del Mapocho,
      // summaryFor devuelve la ficha principal. No crear una cita duplicada.
      if (view && !method && s.titulo === item.titulo) continue
      const summary = method ? item.metodo : s.resumen
      const excerpt = summary + ' ' + s.alcance
      const rows = table(s)
      add({
        href,
        place: s.lugar,
        ...incident,
        title: method ? 'Análisis · ' + item.corto : s.titulo,
        meta: [
          s.lugar,
          s.fecha,
          s.referencia.startsWith(s.origen)
            ? s.referencia
            : s.origen + ' · ' + s.referencia,
        ].join(' · '),
        excerpt,
        passages: [
          rows + '. ' + s.alcance,
          ...(!view ? [item.metodo + ' ' + item.alcance] : []),
        ],
        keywords: [
          item.tema,
          'Los Bronces',
          excerpt,
          rows,
          ...(!view ? keys : []),
        ].join(' '),
      })
    }
    if (item.id === 'colina') {
      add({
        title: 'Registro de caudal en Colina',
        href: colinaPath(),
        meta: meta + ' · Presentación 50, lámina 10',
        excerpt: item.metodo + ' ' + item.alcance,
      })
    }
  }
  // Cada documento conserva su ubicación. Su fecha no es una publicación de hoy.
  for (const record of antecedentes) {
    const excerpt = record.texto + ' ' + record.alcance
    const meta = [
      record.lugar,
      record.fecha
        ? 'Documento del ' + date(record.fecha)
        : 'Documento sin fecha confirmada',
      ...(record.lugar === 'Los Bronces' ? [] : ['Los Bronces']),
      'Copia de origen sin certificar',
      ...record.fuentes.map(
        ({ tipo, codigo, ubicacion }) => tipo + ' ' + codigo + ', ' + ubicacion,
      ),
    ]
      .map((part) => part.replaceAll(' · ', ', '))
      .join(' · ')
    // Si el servicio no puede citar el pasaje completo, no truncar su alcance.
    if (
      record.titulo.length > 500 ||
      meta.length > 500 ||
      excerpt.length > 1200
    )
      throw new Error(
        `La ficha ${record.id} excede el largo de una cita completa`,
      )
    add({
      title: record.titulo,
      place: record.lugar,
      href: antecedentPath(record.id),
      meta,
      excerpt,
      limitationAt: record.texto.length + 1,
      questions: archiveQueries[record.id],
      keywords: archiveLabel + ' ' + excerpt,
    })
  }
  return entries
}
