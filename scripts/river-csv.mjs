// One CSV per case. Keep operators separate from numbers. Never substitute
// a limit, a zero or an assumed time for an unreported measurement.
export function writeRiverDownloads({ cases, samples }, write) {
  const quote = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  for (const river of cases) {
    if (!/^[a-z0-9-]+$/.test(river.id))
      throw Error('Identificador de río inválido')
    const rows = samples.filter((r) => r.caso === river.id)
    if (!rows.length) continue
    const table = [
      [
        'Río',
        'Lugar',
        'Fecha de toma',
        'Hora Chile',
        'Parámetro',
        'Fracción',
        'Operador',
        'Valor o umbral',
        'Unidad',
        'Método',
        'Muestra',
        'Fuente',
        'Documento',
        'Página o fila',
        'Publicación',
        'Consulta',
        'URL',
        'Estudio',
        'Alcance',
        'Valor original',
        'Fila original',
      ],
      ...rows.map((r) => [
        river.nombre,
        r.lugar,
        r.fecha,
        r.hora,
        r.parametro,
        r.fraccion,
        r.signo,
        String(r.valor).replace('.', ','),
        r.unidad,
        r.metodo,
        r.muestra,
        r.fuente,
        r.documento,
        r.ubicacion,
        r.publicacion,
        r.consulta,
        r.url,
        r.estudio,
        r.alcance,
        r.original,
        r.fila,
      ]),
    ]
    write(
      'series/rios/' + river.id + '.csv',
      '\uFEFF' +
        table.map((row) => row.map(quote).join(';')).join('\r\n') +
        '\r\n',
    )
  }
}
