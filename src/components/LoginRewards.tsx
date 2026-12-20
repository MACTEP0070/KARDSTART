import type { DailyRewardMock } from '../types/game'
import { Icon } from './Icons'

interface LoginRewardsProps {
  rewards: DailyRewardMock[]
  currentDay: number
  claimedDays: number[]
  onClaim: (day: number) => void
}

export function LoginRewards({ rewards, currentDay, claimedDays, onClaim }: LoginRewardsProps) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#1b1724] p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-extrabold tracking-[0.12em] text-white">НАГРАДА ЗА ВХОД</h2>
        <span className="text-[8px] font-semibold text-slate-500">7 ДНЕЙ</span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {rewards.map((reward) => {
          const claimed = claimedDays.includes(reward.day)
          const available = reward.day === currentDay && !claimed
          const future = reward.day > currentDay
          const dayClass = claimed
            ? 'border-emerald-300/20 bg-emerald-400/[0.07] text-emerald-200'
            : available
              ? 'border-amber-200/50 bg-gradient-to-b from-amber-300/20 to-amber-500/[0.07] text-amber-100 shadow-[0_0_14px_rgba(234,179,8,0.12)]'
              : 'border-white/[0.06] bg-white/[0.025] text-slate-500'

          return (
            <button
              key={reward.day}
              aria-label={claimed ? `День ${reward.day}: получено` : `День ${reward.day}${available ? ': получить награду' : ': недоступно'}`}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-0.5 py-2 transition ${dayClass} ${available ? 'cursor-pointer hover:border-amber-100/80 hover:bg-amber-300/20 active:scale-95' : 'cursor-default'}`}
              disabled={!available}
              onClick={() => onClaim(reward.day)}
              type="button"
            >
              <span className="whitespace-nowrap text-[6px] font-extrabold leading-none tracking-tight">ДЕНЬ {reward.day}</span>
              <Icon
                name={reward.kind === 'chest' ? 'chest' : 'flame'}
                className={`size-[17px] ${claimed ? 'text-emerald-200' : available ? 'text-amber-100' : future ? 'text-slate-600' : 'text-slate-400'}`}
              />
              {claimed && (
                <span className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full border border-[#1b1724] bg-emerald-400 text-[#101b18]">
                  <Icon name="check" className="size-2.5" />
                </span>
              )}
              {available && <span className="text-[6px] font-bold uppercase">Забрать</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
