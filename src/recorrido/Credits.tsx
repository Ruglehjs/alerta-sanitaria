import { Source } from '@/components/Source'
import { date } from '@/data'
import aconcagua from '../../public/territorio/aconcagua.json'
import blanco from '../../public/territorio/blanco.json'
import choapa from '../../public/territorio/choapa.json'
import cruces from '../../public/territorio/cruces.json'
import damas from '../../public/territorio/damas.json'
import estrecho from '../../public/territorio/estrecho.json'
import ligua from '../../public/territorio/la-ligua.json'
import loa from '../../public/territorio/loa.json'
import maipo from '../../public/territorio/maipo.json'

const regions = {
  Aconcagua: aconcagua,
  Blanco: blanco,
  Choapa: choapa,
  Cruces: cruces,
  Damas: damas,
  Estrecho: estrecho,
  'La Ligua': ligua,
  Loa: loa,
  Maipo: maipo,
}

export function Credits() {
  return (
    <div className="mapSources">
      <h3>De Los Bronces al Mapocho</h3>
      <p>
        En azul se ve el cauce. En rojo se indican los rebalses y la conducción
        que informó la empresa. Un punto rojo en una estación indica que la
        muestra quedó fuera de su referencia. Los colores no representan el
        aspecto real del agua ni hasta dónde llegó la descarga.
      </p>
      <p>
        El movimiento indica hacia dónde baja el agua. En embalses y estuarios
        solo se ven ondas. El ancho y la velocidad son ilustrativos. Para pausar
        o reanudar la corriente, toca el punto junto a la fecha.
      </p>
      <p>
        El trazo azul sigue bajo los caminos donde hay un paso registrado. Las
        líneas punteadas indican túneles. En Pérez Caldera solo se conocen la
        entrada y la salida. La línea que las une sirve para seguir el
        recorrido.
      </p>
      <p>
        El rajo y las obras son una reconstrucción aproximada. El modelo de
        altura es anterior a las fotos y puede diferir del terreno que existía
        en noviembre de 2026. Las alturas de las construcciones son
        ilustrativas. Las vistas fijas se renderizaron en Blender.
      </p>
      <Source href="https://firma.sea.gob.cl/publicaciones/a2/56/2155784408#page=6">
        Servicio de Evaluación Ambiental · Sectores de la faena, p. 6
      </Source>
      <Source href="https://snifa.sma.gob.cl/General/Descargar/1104458097#page=42">
        SMA · Informe DFZ-2026-3207-XIII-RCA, pp. 21 a 26 y 42 a 43
      </Source>
      <Source href="https://snifa.sma.gob.cl/General/Descargar/1107458100">
        Anglo American Sur · Respuesta al acta del 26 nov 2026. Anexo 2, tabla
        1, pp. 5 a 7 y plano KMZ del punto 2
      </Source>
      <p>
        El primer informe de la empresa da coordenadas distintas para el muro.
        El plano y la segunda respuesta coinciden con el punto de descarga de la
        primera tabla. La quebrada La Disputada se dibuja según la carta E052
        del Instituto Geográfico Militar, digitalizada en 2017 y adjunta a la
        primera respuesta.
      </p>
      <Source href="https://snifa.sma.gob.cl/General/Descargar/1107458100#page=1">
        Anglo American Sur · Respuesta al acta del 1 dic 2026. Anexo 3, tablas 1
        y 2, pp. 2 a 6, y plano del punto 2, p. 7
      </Source>
      <h3 className="mt-5">Cómo se unen los cauces</h3>
      <p>
        Los planos de distintas fechas ubican la unión de La Disputada con
        Plomito y Dolores en lugares cercanos. Para el dibujo usamos el punto
        común de los dos anexos de la empresa, a unos 51 metros del final de la
        quebrada en la carta histórica. Los archivos descargables conservan los
        trazados originales.
      </p>
      <p>
        El punto rojo de la planta marca el inicio de la conducción del plano
        del 10 de diciembre. La línea termina a unos cuatro metros de la unión.
        La empresa informó que el día 2 habilitó un desvío. El plano no precisa
        la ruta de la primera noche.
      </p>
      <p>
        El 3 de diciembre la SMA vio que la descarga se unía al estero y que un
        muro de tierra y piedras los separaba de la quebrada. El dibujo
        simplifica ese sector.
      </p>
      <Source href="https://snifa.sma.gob.cl/General/Descargar/1104458097#page=28">
        SMA · Inspección del 3 dic 2026, p. 28, letra q
      </Source>
      <p>
        <a className="link" href="/territorio/obras.json" download>
          Descargar los trazados de la quebrada y la conducción
        </a>
        .
      </p>
      <Source href="https://www.diariooficial.interior.gob.cl/publicaciones/2026/01/16/44350/01/2752608.pdf#page=2">
        Diario Oficial · Confluencia de los ríos San Francisco y Molina, 16 ene
        2026, p. 2
      </Source>
      <p>Las estaciones se cotejaron en los siguientes informes.</p>
      <Source href="https://snifa.sma.gob.cl/General/Descargar/2071200009400">
        Estaciones, entrada y salida del túnel y toma aguas arriba de San
        Enrique · Anexo 2 del reporte del 20 dic 2026, planilla 3.3, hoja
        PuntosMonitoreo, filas 2 a 6, 14, 17 y 18 · ZIP de 41 MB
      </Source>
      <Source href="https://snifa.sma.gob.cl/General/DescargarInformeSeguimiento/1090365#page=17">
        Coordenadas de las estaciones · Segundo semestre de 2022, tabla 4-4, p.
        17
      </Source>
      <Source href="https://services1.arcgis.com/OyjvVdFTl5hfSdX3/arcgis/rest/services/Catastro_Relaves_Dashboard/FeatureServer/31">
        Sernageomin · Catastro 2026, Pérez Caldera 1 y 2, registros 0699-RM y
        0700-RM
      </Source>
      <Source href="https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797">
        Procedimiento de la SMA D-310-2026 · Consulta del 29 dic 2026
      </Source>
      <h3 className="mt-5">Imágenes satelitales</h3>
      <p>
        Las fechas indican cuándo se fotografió cada sector. El color de la
        imagen no permite conocer la calidad del agua. Las muestras tienen su
        propia fecha. Se combinaron las bandas visibles de Sentinel-2 y se
        ajustaron el encuadre y la exposición.
      </p>
      <Source href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2C_T19HCD_20261128T144108_L2A">
        Mapocho · 28 nov 2026
      </Source>
      {Object.entries(regions).map(([name, sector]) => (
        <div key={name}>
          <Source href={sector.source}>
            {name} · {sector.site} · {date(sector.date)}
          </Source>
        </div>
      ))}
      <p lang="en">Contains modified Copernicus Sentinel data 2026.</p>
      <h3 className="mt-5">Relieve, cauces y edificios</h3>
      <Source href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM">
        Copernicus DEM GLO-30 · Resolución aproximada de 30 m
      </Source>
      <p lang="en">
        produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus
        Defence and Space GmbH 2014-2018 provided under COPERNICUS by the
        European Union and ESA; all rights reserved.
      </p>
      <p>
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" className="link">
          colaboradores de OpenStreetMap
        </a>{' '}
        · Cauces, caminos y contornos de referencia,{' '}
        <a
          className="link"
          href="https://opendatacommons.org/licenses/odbl/1-0/"
        >
          ODbL 1.0
        </a>
        .{' '}
        <a className="link" href="/territorio/cauces.json" download>
          Descargar los trazados del recorrido
        </a>
        .
      </p>
      <p>
        Huellas de edificios en Confluencia de{' '}
        <a
          href="https://github.com/microsoft/GlobalMLBuildingFootprints"
          className="link"
        >
          Microsoft Global ML Building Footprints
        </a>
        , bajo CDLA Permissive 2.0. El{' '}
        <a className="link" href="/territorio/mina.json">
          modelo de las obras
        </a>{' '}
        conserva las fuentes, licencias y limitaciones por grupo.
      </p>
    </div>
  )
}
