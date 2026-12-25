import { useState } from 'react'
import {
  RiCalendarEventFill,
  RiCheckLine,
  RiArrowDownSLine,
  RiArrowRightSLine,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { campaigns, type Campaign } from '@/irrigation'
import { date } from '@/data'

function month(day: string) {
  return new Intl.DateTimeFormat('es-CL', {
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Santiago',
  }).format(new Date(day + 'T12:00Z'))
}

export function CampaignPicker({
  campaign,
  select,
}: {
  campaign: Campaign
  select: (next: Campaign) => void
}) {
  const [open, setOpen] = useState(false)
  const [term, search] = useState('')
  const filtered = campaigns.filter(({ day, slot, campaign }) =>
    term
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) =>
        [date(day), month(day), day, slot, campaign]
          .join(' ')
          .toLowerCase()
          .includes(word),
      ),
  )
  return (
    <Dialog
      open={open}
      onOpenChange={(visible) => {
        setOpen(visible)
        search('')
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="archiveButton"
          aria-label={[
            'Historial de muestreos',
            date(campaign.day),
            campaign.slot,
          ]
            .filter(Boolean)
            .join(' · ')}
        >
          <RiCalendarEventFill />
          {date(campaign.day, !campaign.slot)}
          {campaign.slot && ' · ' + campaign.slot}
          <RiArrowDownSLine />
        </Button>
      </DialogTrigger>
      <DialogContent className="campaignArchive">
        <DialogTitle>Historial de muestreos</DialogTitle>
        <DialogDescription>
          {campaigns.length === 1
            ? 'Hay un muestreo publicado.'
            : 'Elige una fecha para consultar sus canales y resultados.'}
        </DialogDescription>
        {campaigns.length > 1 && (
          <Input
            aria-label="Buscar fecha"
            value={term}
            placeholder="Buscar mes, día o año"
            onChange={(e) => search(e.target.value)}
          />
        )}
        <div className="archiveList">
          {filtered.length ? (
            filtered.map((c, idx) => (
              <div key={c.url}>
                {c.day.slice(0, 7) !== filtered[idx - 1]?.day.slice(0, 7) && (
                  <div className="kicker">{month(c.day)}</div>
                )}
                <Button
                  variant="ghost"
                  onClick={() => {
                    select(c)
                    setOpen(false)
                  }}
                  aria-pressed={c.url === campaign.url}
                >
                  <b>
                    {date(c.day)}
                    {c.slot && ' · ' + c.slot}
                  </b>
                  <span>
                    {c.sites.length === 1
                      ? '1 canal'
                      : c.sites.length + ' canales'}
                  </span>
                  {c.url === campaign.url ? (
                    <RiCheckLine />
                  ) : (
                    <RiArrowRightSLine />
                  )}
                </Button>
              </div>
            ))
          ) : (
            <p role="status">No hay muestreos para esa búsqueda.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
