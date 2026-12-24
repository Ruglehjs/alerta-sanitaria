import {
  RiSeedlingFill,
  RiInformationFill as Info,
  RiWaterFlashFill as Dam,
} from '@remixicon/react'
import { Tabs, TabsContent, TabsTrigger, TabsList } from '@/components/ui/tabs'
import { Card, CardTitle, CardHeader, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { GatesReport, mapocho } from '@/components/MapochoReport'
import { Irrigation } from '@/components/Irrigation'
import { FoodStudy } from '@/components/FoodStudy'
import { Source } from '@/components/Source'
import { gates, gatesResolution } from '@/sources'
import { visit } from '@/navigation'

export default function Food({ search }: { search?: string }) {
  const selected = new URLSearchParams(search).get('tab')
  const tab =
    selected === 'alimentos' || selected === 'captaciones'
      ? selected
      : 'muestreos'
  return (
    <div className="foodPage">
      <div className="kicker">
        <RiSeedlingFill /> Región Metropolitana
      </div>
      <h2>Riego y alimentos</h2>
      <Tabs
        value={tab}
        onValueChange={(value) =>
          visit(
            value === 'muestreos' ? '/alimentos' : '/alimentos?tab=' + value,
          )
        }
        className="foodTabs"
      >
        <TabsList variant="line" aria-label="Información de riego">
          <TabsTrigger value="muestreos">Muestreos</TabsTrigger>
          <TabsTrigger value="alimentos">Alimentos</TabsTrigger>
          <TabsTrigger value="captaciones">Captaciones</TabsTrigger>
        </TabsList>
        <TabsContent value="muestreos" forceMount>
          <Alert role="note" className="scope">
            <Info />
            <AlertDescription>
              Estas muestras son de agua de canal. No indican cuánto metal
              contiene un alimento.
              <a className="link" href="/alimentos?tab=alimentos">
                Ver el balance sobre las lechugas del 24 de diciembre
              </a>
            </AlertDescription>
          </Alert>
          <Irrigation />
          <div className="studyLinks mt-5">
            <a className="link" href="/mediciones?estudio=anam">
              Explorar las ocho tomas del 21 dic
            </a>
            <a className="link" href="/mediciones?estudio=pre">
              Resultados preliminares del 22 y 23 dic
            </a>
            <a className="link" href="/fuentes#once">
              Las cifras de Mallarauco del 11 dic
            </a>
          </div>
        </TabsContent>
        <TabsContent value="alimentos" forceMount>
          <FoodStudy />
        </TabsContent>
        <TabsContent value="captaciones" className="foodText" forceMount>
          <Card>
            <CardHeader>
              <Dam className="text-primary mb-2" />
              <CardTitle>
                <h3>Riego y captaciones</h3>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <GatesReport />
              <div className="studyLinks">
                <Source href={mapocho.url}>
                  DGA vía Gob.cl · Reporte Mapocho
                </Source>
                <Source href={mapocho.balance}>
                  Autorización de reapertura
                </Source>
                <a className="link" href="/mediciones?estudio=pre">
                  Ver los cuatro canales
                </a>
              </div>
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
