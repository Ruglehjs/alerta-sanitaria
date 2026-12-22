import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip'
import { AreaChart, Area, XAxis, YAxis } from 'recharts'
import { ChartContainer } from '@/components/ui/chart'
import { Button } from '@/components/ui/button'
import {
  metals,
  date,
  hour,
  num,
  value,
  compare,
  limits,
  type Point,
  type Metal,
} from './data'
export default function Chart({
  points,
  metal,
  open,
}: {
  points: Point[]
  metal: Metal
  open: (p: Point) => void
}) {
  const maximum = Math.max(
    ...points.map((p) => p.results[metal].value),
    limits[metal] ?? 0,
  )
  const size = 10 ** Math.floor(Math.log10(maximum))
  const top =
    [1, 1.2, 1.6, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * size >= maximum)! *
    size
  const days = points.map((p) => Date.parse(p.day) / 86400000)
  const x = (i: number) =>
    days.length === 1
      ? 50
      : (100 * (days[i] - days[0])) / (days.at(-1)! - days[0])
  const y = (i: number) => 100 * (1 - points[i].results[metal].value / top)
  const rows = points.flatMap((p, i) => {
    const r = p.results[metal]
    const row = { x: x(i), amt: r.op === '<' ? null : r.value }
    return i && days[i] - days[i - 1] > 1
      ? [{ x: (x(i) + x(i - 1)) / 2, amt: null }, row]
      : [row]
  })
  return (
    <div
      className="chart"
      data-dense={points.length > 7}
      aria-label={'Evolución de ' + metals[metal][1] + ' en mg/L'}
      role="group"
    >
      {[4, 3, 2, 1, 0].map((n) => (
        <div key={n} className="gridline" style={{ bottom: n * 25 + '%' }}>
          <span>{num((top * n) / 4)}</span>
        </div>
      ))}
      <ChartContainer
        config={{ amt: { label: metals[metal][1], color: 'var(--trace)' } }}
        className="plot aspect-auto"
        aria-hidden="true"
      >
        <AreaChart
          data={rows}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="var(--trace)" stopOpacity=".21" />
              <stop offset="1" stopColor="var(--trace)" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <XAxis type="number" dataKey="x" domain={[0, 100]} hide />
          <YAxis type="number" domain={[0, top]} hide />
          <Area
            type="linear"
            dataKey="amt"
            stroke="var(--trace)"
            strokeWidth={3}
            fill="url(#fill)"
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
      {limits[metal] !== undefined && (
        <div
          className="threshold"
          style={{ bottom: (100 * limits[metal]!) / top + '%' }}
        />
      )}
      <TooltipProvider>
        {points.map((p, i) => {
          const r = p.results[metal],
            censored = r.op === '<'
          return (
            <div
              key={p.sample}
              className="absolute h-full top-0"
              style={{ left: x(i) + '%' }}
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    data-level={compare(metal, r).state}
                    className={'dot ' + (censored ? 'censored' : '')}
                    style={{ top: censored ? 'calc(100% - 15px)' : y(i) + '%' }}
                    aria-label={
                      date(p.day) +
                      ', ' +
                      value(r) +
                      ' mg/L. ' +
                      compare(metal, r).text +
                      '. Ver muestra'
                    }
                    onClick={() => open(p)}
                  >
                    {censored ? '<' : <i />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent collisionPadding={14}>
                  {date(p.day, false)} · {hour(p.sampledAt)}
                  <br />
                  <b>{value(r)} mg/L</b>
                  <br />
                  {compare(metal, r).text}
                </TooltipContent>
              </Tooltip>
              {(points.length <= 7 ||
                i === points.length - 1 ||
                (i % Math.ceil(points.length / 4) === 0 &&
                  points.length - 1 - i >= Math.ceil(points.length / 6))) && (
                <span className="xlabel">{date(p.day, false)}</span>
              )}
            </div>
          )
        })}
      </TooltipProvider>
    </div>
  )
}
