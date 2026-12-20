import { useCountdown } from '../hooks/useCountdown'
import type { EventMock, GameTab } from '../types/game'
import { Icon } from './Icons'

interface EventBannerProps {
  event: EventMock
  onNavigate: (tab: GameTab) => void
}

export function EventBanner({ event, onNavigate }: EventBannerProps) {
  const countdown = useCountdown(event.countdownSeconds)

  return (
    <section className="relative flex min-h-[148px] items-center gap-2 overflow-hidden rounded-2xl border border-violet-300/20 bg-gradient-to-r from-[#291e3c] via-[#20182f] to-[#181525] p-3 shadow-[0_10px_35px_rgba(0,0,0,0.2)]">
      <div className="pointer-events-none absolute -left-12 -top-14 size-36 rounded-full bg-violet-400/10 blur-3xl" />
      <div className="relative z-[1] min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="rounded-md border border-fuchsia-200/20 bg-fuchsia-300/10 px-1.5 py-0.5 text-[8px] font-extrabold tracking-[0.12em] text-fuchsia-100">
            {event.label}
          </span>
          <span aria-label="До конца события" className="text-[9px] font-bold tabular-nums text-violet-100/80">
            {countdown.eventTime}
          </span>
        </div>
        <h2 className="mt-2 font-display text-[17px] font-extrabold leading-tight tracking-wide text-white">{event.title}</h2>
        <p className="mt-1 truncate text-[9px] font-medium text-violet-100/65">{event.subtitle}</p>
        <button
          className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-400 to-fuchsia-500 px-2.5 text-[8px] font-extrabold tracking-wide text-white shadow-md shadow-violet-900/30 transition hover:brightness-110"
          onClick={() => onNavigate('battle')}
          type="button"
        >
          К СОБЫТИЮ
          <Icon name="arrow" className="size-3" />
        </button>
      </div>

      <div aria-label={`Арт события ${event.title}`} className="relative flex h-[116px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-violet-200/35 bg-[radial-gradient(ellipse_at_55%_25%,rgba(195,182,255,0.26),transparent_35%),linear-gradient(155deg,#47365f_0%,#25223a_48%,#171823_100%)] shadow-[inset_0_0_22px_rgba(184,155,255,0.12)]">
        <div className="absolute inset-1 rounded-lg border border-white/10" />
        <span className="absolute left-2 top-2 text-[7px] font-bold tracking-[0.18em] text-violet-100/70">МЕТЕЛЬ {event.artLabel}</span>
        <Icon name="snowflake" className="relative size-12 text-violet-100/85 drop-shadow-[0_0_15px_rgba(196,181,253,0.65)]" />
        <div className="absolute bottom-1 right-2 size-8 rounded-full bg-violet-200/20 blur-md" />
      </div>
    </section>
  )
}
