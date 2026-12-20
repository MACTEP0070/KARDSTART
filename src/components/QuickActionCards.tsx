import type { GameTab } from '../types/game'
import { Icon } from './Icons'

interface QuickActionCardsProps {
  casesWaiting: number
  forgeFreeSlots: number
  onNavigate: (tab: GameTab) => void
}

export function QuickActionCards({ casesWaiting, forgeFreeSlots, onNavigate }: QuickActionCardsProps) {
  return (
    <section className="grid grid-cols-2 gap-2">
      <button
        className="flex min-h-[66px] min-w-0 items-center gap-2 rounded-2xl border border-violet-300/15 bg-gradient-to-br from-[#29213a] to-[#1c1926] p-2.5 text-left transition hover:border-violet-200/30 active:scale-[0.98]"
        onClick={() => onNavigate('cases')}
        type="button"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-300/10 text-violet-100">
          <Icon name="chest" className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[8px] font-extrabold tracking-wide text-white">ОТКРЫТЬ КЕЙСЫ</span>
          <span className="mt-1 block truncate text-[7px] text-slate-400">{casesWaiting} ждут открытия</span>
        </span>
      </button>
      <button
        className="flex min-h-[66px] min-w-0 items-center gap-2 rounded-2xl border border-amber-200/15 bg-gradient-to-br from-[#2b251e] to-[#1d1925] p-2.5 text-left transition hover:border-amber-100/30 active:scale-[0.98]"
        onClick={() => onNavigate('merge')}
        type="button"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-200/10 text-amber-100">
          <Icon name="anvil" className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[8px] font-extrabold tracking-wide text-white">КУЗНИЦА</span>
          <span className="mt-1 block truncate text-[7px] text-slate-400">Свободно слотов: {forgeFreeSlots}</span>
        </span>
      </button>
    </section>
  )
}
