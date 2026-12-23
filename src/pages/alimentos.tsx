import {
  RiSeedlingFill,
  RiInformationFill as Info,
  RiRestaurantFill as Apple,
  RiWaterFlashFill as Dam,
} from '@remixicon/react'
import { Tabs, TabsContent, TabsTrigger, TabsList } from '@/components/ui/tabs'
import { Card, CardTitle, CardHeader, CardContent } from '@/components/ui/card'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { GatesReport } from '@/components/MapochoReport'
import report from '../../public/data/reporte-mapocho.json'
import { Irrigation } from '@/components/Irrigation'
import { Source } from '@/components/Source'
import { health } from '@/data'
import { sag, gates, gatesResolution } from '@/sources'

export default function Food() {
  return (
    <div className="foodPage">
      <div className="kicker">
        <RiSeedlingFill /> Región Metropolitana
      </div>
      <h2>Riego y alimentos</h2>
      <Tabs defaultValue="agua" className="foodTabs">
        <TabsList variant="line" aria-label="Información de riego">
          <TabsTrigger value="agua">Muestreos</TabsTrigger>
          <TabsTrigger value="food">Alimentos</TabsTrigger>
          <TabsTrigger value="gate">Captaciones</TabsTrigger>
        </TabsList>
        <TabsContent value="agua" forceMount>
          <Alert role="note" className="scope">
            <Info />
            <AlertDescription>
              Estas muestras son de agua de canal. No indican cuánto metal
              contiene un alimento.
            </AlertDescription>
          </Alert>
          <Irrigation />
        </TabsContent>
        <TabsContent value="food" className="foodText" forceMount>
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
                El Ministerio de Salud informó que evaluaba los alimentos
                regados con agua del Mapocho. La concentración de un metal en el
                agua de riego no indica cuánto hay en un alimento.
              </p>
              <Source href={health}>Alerta Minsal · 19 dic 2026</Source>
              <br />
              <Source href={sag}>Servicio Agrícola y Ganadero</Source>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="gate" className="foodText" forceMount>
          <Card>
            <CardHeader>
              <Dam className="text-primary mb-2" />
              <CardTitle>
                <h3>Riego y captaciones</h3>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <GatesReport />
              <Source href={report.url}>
                DGA vía Gob.cl · Reporte Mapocho
              </Source>
              <p>
                El 19 de diciembre de 2026, la Dirección General de Aguas (DGA)
                ordenó cerrar las bocatomas del río San Francisco y de los
                cauces, canales y sistemas que reciben sus aguas. La medida rige
                desde la notificación de la resolución.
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
