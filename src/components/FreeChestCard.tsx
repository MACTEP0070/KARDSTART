import { useCountdown } from '../hooks/useCountdown'
import { Icon } from './Icons'

interface FreeChestCardProps {
  countdownSeconds: number
  resetAfterSeconds: number
}

export function FreeChestCard({ countdownSeconds, resetAfterSeconds }: FreeChestCardProps) {
  const countdown = useCountdown(countdownSeconds, resetAfterSeconds)

  return (
    <section className="flex items-center gap-3 rounded-2xl border border-amber-200/15 bg-gradient-to-r from-[#292033] to-[#1d1927] p-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-amber-200/25 bg-amber-200/[0.08] text-amber-100 shadow-[inset_0_0_16px_rgba(234,179,8,0.06)]">
        <Icon name="chest" className="size-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[10px] font-extrabold tracking-[0.11em] text-amber-100">БЕСПЛАТНЫЙ СУНДУК</h2>
        <p className="mt-1 text-[9px] text-slate-400">
          Следующий через <span className="font-bold tabular-nums text-slate-200">{countdown.time}</span>
        </p>
      </div>
      <span className="rounded-lg border border-amber-200/10 bg-black/10 px-2 py-1 text-[8px] font-semibold text-amber-100/75">FREE</span>
    </section>
  )
}
