import { useState } from 'react'
import {
  RiDownload2Fill,
  RiListCheck,
  RiBarChartHorizontalFill,
  RiFlaskFill,
  RiArrowRightSLine,
  RiTimeFill,
  RiWaterFlashFill,
} from '@remixicon/react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CampaignPicker } from '@/components/CampaignPicker'
import { date, standard } from '@/data'
import {
  assess,
  referenceFor,
  irrigationSource,
  conductivityBands,
  campaigns,
  campaignSources,
  magnitude,
  type Canal,
  type Campaign,
} from '@/irrigation'
import { normalize as normal } from '@/geo'
import './irrigation.css'

const out = { target: '_blank', rel: 'noreferrer' }
function Pick({
  icon: Icon,
  label,
  value,
  items,
  change,
  extra,
}: {
  icon: typeof RiFlaskFill
  label: string
  value: string
  items: [string, string][]
  change: (value: string) => void
  extra?: string
}) {
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger aria-label={label} className={extra}>
        <Icon />
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {items.map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
// BC7 el 20 tiene dos rondas documentadas en minutas distintas.
function sourcesOf(c: Campaign, samples: Canal['samples']) {
  const links = new Map<string, number>()
  for (const s of samples) {
    const pdf = (s.source ?? c.source).pdf
    links.set(pdf + '#page=' + s.page, s.page)
    c.parameters.forEach(({ page }, i) => {
      if (page && s.values[i] != null) links.set(pdf + '#page=' + page, page)
    })
  }
  return [...links]
}

const siteKey = (site: Canal) => site.code ?? site.name

function Numbers({
  campaign: c,
  spot,
  field,
}: {
  campaign: Campaign
  spot: Canal
  field?: string
}) {
  const { samples } = spot
  const [h, set] = useState('all')
  const subset =
    samples.length > 3 && h !== 'all'
      ? samples.filter((s) => s.time === h)
      : samples
  return (
    <div className="numbers">
      <div className="readingTitle">
        <h3>{spot.name}</h3>
        {spot.code && <span className="code">{spot.code}</span>}
        <div>
          {sourcesOf(c, subset).map(([href, n]) => (
            <a key={href} href={href} {...out}>
              PDF · p. {n}
            </a>
          ))}
        </div>
      </div>
      {samples.length > 3 && (
        <Pick
          label="Filtrar por hora"
          icon={RiTimeFill}
          items={[
            ['all', 'Todas las tomas'],
            ...samples.map((s): [string, string] => [s.time, s.time]),
          ]}
          value={h}
          change={set}
        />
      )}
      {samples.length ? (
        <Table aria-label={'Mediciones en ' + spot.name}>
          <TableHeader>
            <TableRow>
              <TableHead>Parámetro</TableHead>
              {subset.map((s) => (
                <TableHead key={s.time}>
                  {s.time ? s.time + ' h' : c.slot + ' · Sin hora'}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody key={h}>
            {c.parameters.map((p, j) => {
              if (p.page && subset.every((s) => s.values[j] == null))
                return null
              const ref = referenceFor(p)
              return (
                <TableRow
                  key={p.code}
                  className={field === p.code ? 'pick' : ''}
                >
                  <TableCell>
                    {p.name}{' '}
                    {ref.kind !== 'max' && p.unit && <small>{p.unit}</small>}
                    <small className="refLabel">{ref.label}</small>
                  </TableCell>
                  {subset.map((s) => {
                    const state = assess(ref, s.values[j])
                    return (
                      <TableCell key={s.time}>
                        <b data-level={state.level}>
                          {s.values[j] ?? 'Sin dato'}
                        </b>
                        <small className="verdict" data-level={state.level}>
                          {state.label}
                        </small>
                      </TableCell>
                    )
                  })}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      ) : (
        <p>Sin tomas publicadas.</p>
      )}
      <div className="stamp">
        <a href={standard} {...out}>
          NCh 1333 · Riego
        </a>
        {c.parameters.some((p) => referenceFor(p).kind === 'salinity') && (
          <Salinity />
        )}
      </div>
      {samples.some((s) => s.values.some((v) => String(v).startsWith('<'))) && (
        <div className="stamp">
          «&lt;» indica un valor inferior al límite informado.
        </div>
      )}
    </div>
  )
}
function BySite({ campaign: c }: { campaign: Campaign }) {
  const [active, pick] = useState(siteKey(c.sites[0])),
    [term, search] = useState('')
  const list = c.sites.filter((s) =>
    normal(s.name + ' ' + (s.code ?? '')).includes(normal(term)),
  )
  const chosen = list.find((s) => siteKey(s) === active) || list[0]
  return (
    <div className="bySite">
      <aside>
        <div className="canalHead">
          Canales <small>{c.sites.length}</small>
        </div>
        {c.sites.length > 6 && (
          <Input
            placeholder="Buscar canal"
            aria-label="Buscar canal"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
        )}
        <div className="canalList">
          {list.map((spot) => (
            <Button
              key={siteKey(spot)}
              variant="ghost"
              aria-pressed={chosen === spot}
              onClick={() => pick(siteKey(spot))}
            >
              <RiWaterFlashFill />
              <span>{spot.name}</span>
              <RiArrowRightSLine size={16} />
            </Button>
          ))}
        </div>
        {chosen && (
          <Pick
            extra="mobileSpot"
            icon={RiWaterFlashFill}
            label="Canal"
            items={list.map((s) => [siteKey(s), s.name])}
            change={pick}
            value={siteKey(chosen)}
          />
        )}
        <div className="asideNote">
          <RiTimeFill size={16} />
          <span>Horas locales de Santiago.</span>
        </div>
      </aside>
      {chosen ? (
        <Numbers key={siteKey(chosen)} campaign={c} spot={chosen} />
      ) : (
        <p className="no">No se encontraron canales.</p>
      )}
    </div>
  )
}
function Salinity() {
  return (
    <details className="method salinity">
      <summary>Conductividad · Tramos orientativos</summary>
      <p>
        La NCh 1333 clasifica la salinidad según la conductividad en µS/cm a 25
        °C. La publicación no indica la temperatura de referencia. Los tramos se
        muestran solo como orientación.
      </p>
      {conductivityBands.map((b) => (
        <p key={b.max}>
          <b>{b.label}</b> · {b.note}
        </p>
      ))}
      <p>
        <b>&gt; 7.500</b> · Fuera de los tramos de la tabla.
      </p>
    </details>
  )
}

function ByParam({ campaign: c }: { campaign: Campaign }) {
  const [param, pick] = useState(c.parameters[0].code),
    [term, search] = useState('')
  const j = c.parameters.findIndex((p) => p.code === param),
    p = c.parameters[j]
  const ref = referenceFor(p)
  const values = c.sites.flatMap((s) => s.samples.map((t) => t.values[j]))
  const markers =
    ref.kind === 'max'
      ? [ref.max]
      : ref.kind === 'range'
        ? [ref.min, ref.max]
        : []
  const max =
    Math.max(...values.map((v) => magnitude(v) ?? 0), ...markers, 0) || 1
  const readings = values.map((v) => assess(ref, v))
  const compared = readings.filter((r) => r.level !== 'neutral').length
  const outside = readings.filter((r) => r.level === 'high').length
  const list = c.sites.filter((s) =>
    normal(s.name + ' ' + (s.code ?? '')).includes(normal(term)),
  )
  return (
    <section className="byParam">
      <div className="parTitle">
        <Pick
          label="Parámetro de riego"
          icon={RiFlaskFill}
          items={c.parameters.map((p) => [p.code, p.name])}
          value={param}
          change={pick}
        />
        <div>{p.unit || 'Sin unidad'} · Hora de Santiago</div>
        {campaignSources(c, j).map(({ source, href }) => (
          <a key={href} href={href} {...out}>
            {source.title.split(' · ').at(-1)} (PDF)
          </a>
        ))}
      </div>
      {c.sites.length > 6 && (
        <Input
          value={term}
          aria-label="Buscar canal"
          placeholder="Buscar canal"
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div className="normSummary" key={'reference' + param} aria-live="polite">
        <strong>{ref.label}</strong>
        {compared > 0 && (
          <span data-level={outside ? 'high' : 'within'}>
            {outside} de {compared} {compared === 1 ? 'toma' : 'tomas'}{' '}
            {ref.kind === 'range' ? 'fuera del rango' : 'sobre el límite'}
          </span>
        )}
        {ref.kind === 'salinity' && <Salinity />}
        {ref.kind !== 'none' && (
          <a href={p.code === 'pH' ? irrigationSource : standard} {...out}>
            NCh 1333 · Riego
          </a>
        )}
      </div>
      <div className="barRows" key={param}>
        {list.map((s) => (
          <div className="barRow" key={siteKey(s)}>
            <div>
              <b>{s.name}</b>
              {s.code && <span>{s.code}</span>}
            </div>
            <div className="bars">
              {!s.samples.length && <span>Sin tomas publicadas</span>}
              {s.samples.map((t) => {
                const val = t.values[j],
                  n = magnitude(val),
                  state = assess(ref, val)
                return (
                  <div
                    className="channelBar"
                    key={t.time}
                    data-level={state.level}
                  >
                    <time dateTime={t.time || c.day}>{t.time || c.slot}</time>
                    <span aria-hidden="true">
                      {n != null && (
                        <i style={{ width: (n / max) * 100 + '%' }} />
                      )}
                      {markers.map((m) => (
                        <em key={m} style={{ left: (m / max) * 100 + '%' }} />
                      ))}
                    </span>
                    <b>{val ?? 'Sin dato'}</b>
                    <small className="verdict" data-level={state.level}>
                      {state.label}
                      {state.factor && ' · ' + state.factor + '×'}
                    </small>
                  </div>
                )
              })}
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" aria-label={'Ver ' + s.name}>
                  Detalle <RiArrowRightSLine size={16} />
                </Button>
              </DialogTrigger>
              <DialogContent className="canalDetail">
                <DialogTitle>
                  {s.pointType ? 'Detalle del punto' : 'Detalle del canal'}
                </DialogTitle>
                <DialogDescription>
                  Muestreo del {date(c.day)}
                </DialogDescription>
                <Numbers campaign={c} spot={s} field={param} />
              </DialogContent>
            </Dialog>
          </div>
        ))}
      </div>
      {!list.length && <p className="no">No se encontraron canales.</p>}
      <div className="stamp">
        {ref.kind === 'max'
          ? 'La línea marca el límite de riego. El multiplicador indica cuántas veces se alcanza ese límite.'
          : ref.kind === 'range'
            ? 'Las dos marcas indican los extremos del rango de pH.'
            : 'Las barras se ajustan al máximo de la campaña.'}
        {c.sites.some((s) =>
          s.samples.some((t) => String(t.values[j]).startsWith('<')),
        ) &&
          ' «<» indica un resultado bajo el límite informado. Se conserva sin barra.'}
      </div>
    </section>
  )
}

function StaticTables({ campaign }: { campaign: Campaign }) {
  const { day, parameters, sites, slot } = campaign
  return (
    <div>
      <div className="canals">
        {sites.map(({ code, name, samples }, index) => (
          <details key={code ?? name} open={index === 0}>
            <summary>
              {name} <span>{code}</span>
            </summary>
            <table>
              <caption className="sr-only">
                Agua de riego en {name} el {date(day)}, hora de Chile
                continental
              </caption>
              <thead>
                <tr>
                  <th scope="col">Parámetro</th>
                  {samples.map(({ time }) => (
                    <th scope="col" key={time}>
                      {time ? (
                        <time dateTime={day + 'T' + time}>{time}</time>
                      ) : (
                        slot + ' · Sin hora'
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parameters.map(({ code, name, unit }, i) => (
                  <tr key={code}>
                    <th scope="row">
                      {name} {unit && <span>{unit}</span>}{' '}
                      <small>{referenceFor({ code, unit }).label}</small>
                    </th>
                    {samples.map(({ time, values }) => (
                      <td key={time}>{values[i] ?? 'Sin dato'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
      </div>

      {sourcesOf(
        campaign,
        sites.flatMap((s) => s.samples),
      ).map(([href, n]) => (
        <a className="link" key={href} href={href}>
          Informe · p. {n}
        </a>
      ))}
    </div>
  )
}

export function Irrigation() {
  const [campaign, select] = useState(campaigns[0])
  const { sites, parameters, source, url } = campaign
  const count = sites.reduce((n, s) => n + s.samples.length, 0)
  return (
    <section className="irrigation" aria-labelledby="irrigation-title">
      <div className="campaign">
        <div>
          <h3 id="irrigation-title">Agua de riego</h3>
          <p>
            {sites.length === 1 ? '1 punto' : sites.length + ' canales'} ·{' '}
            {count === 1 ? '1 toma' : count + ' tomas'} ·{' '}
            {parameters.length === 1
              ? '1 parámetro'
              : parameters.length + ' parámetros'}
          </p>
        </div>
        <CampaignPicker campaign={campaign} select={select} />
      </div>
      {campaign.note && <p className="campaignNote">{campaign.note}</p>}
      <noscript>
        {campaigns.map((item) => (
          <div key={item.url}>
            <p>
              Muestreo del {date(item.day)}
              {item.slot && ' · ' + item.slot}
            </p>
            {item !== campaign && item.note && <p>{item.note}</p>}
            <StaticTables campaign={item} />
          </div>
        ))}
      </noscript>
      {count && parameters.length ? (
        <Tabs className="switchView" defaultValue="param">
          <TabsList aria-label="Orden de los resultados">
            <TabsTrigger value="site">
              <RiListCheck />
              {sites.some((s) => s.pointType) ? 'Por punto' : 'Por canal'}
            </TabsTrigger>
            <TabsTrigger value="param">
              <RiBarChartHorizontalFill />
              Por parámetro
            </TabsTrigger>
          </TabsList>
          <TabsContent value="site">
            <BySite key={url} campaign={campaign} />
          </TabsContent>
          <TabsContent value="param">
            <ByParam key={url} campaign={campaign} />
          </TabsContent>
        </Tabs>
      ) : (
        <p role="status">Sin resultados publicados para esta fecha.</p>
      )}
      <div className="origin">
        {campaignSources(campaign).map(({ source, href }) => (
          <a key={href} {...out} href={href}>
            {source.title} · {date(source.dated)}
          </a>
        ))}
        <a href={url} download>
          <RiDownload2Fill size={16} />
          Datos en JSON
        </a>
      </div>
      <details className="method">
        <summary>Sobre este muestreo</summary>
        <p>
          {campaign.laboratory} · {campaign.commissionedBy}. {campaign.method}
        </p>
        <p>
          Las tomas de agua no acreditan la reapertura de bocatomas ni el cese
          de las descargas. La coma separa decimales y el punto separa miles.
        </p>
        <a {...out} href={source.index}>
          Publicación original
        </a>
      </details>
    </section>
  )
}
