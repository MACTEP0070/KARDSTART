import { useState } from 'react'
import { useTonConnectUI } from '@tonconnect/ui-react'
import { Icon } from './Icons'
import { TonDepositModal } from './TonDepositModal'

interface TopBarProps {
  name: string
  title: string
  avatarUrl?: string
  unopenedChests: number
  balanceUsd: number
  walletAddress: string | null
  initData: string
  onOpenProfile: () => void
  onBalanceUpdate: (balance: number) => void
}

export function TopBar({
  name,
  title,
  avatarUrl,
  unopenedChests,
  balanceUsd,
  walletAddress,
  initData,
  onOpenProfile,
  onBalanceUpdate,
}: TopBarProps) {
  const [tonConnectUI] = useTonConnectUI()
  const [depositOpen, setDepositOpen] = useState(false)
  const initials = name.trim().slice(0, 1).toLocaleUpperCase('ru-RU') || 'Х'

  return (
    <header className="flex min-w-0 items-center gap-2.5">
      <button
        aria-label="Открыть профиль"
        className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/80 bg-gradient-to-br from-amber-200/20 to-violet-500/30 text-sm font-extrabold text-amber-100 shadow-[0_0_16px_rgba(234,179,8,0.2)]"
        onClick={onOpenProfile}
        type="button"
      >
        {avatarUrl ? (
          <img alt="" className="size-full object-cover" src={avatarUrl} />
        ) : (
          initials
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-extrabold leading-tight text-white">{name}</p>
        <p className="mt-1 truncate text-[9px] font-medium leading-tight text-amber-200/75">{title}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div
          aria-label={`${unopenedChests} нераспакованных сундука`}
          className="flex h-8 min-w-8 items-center justify-center gap-1 rounded-xl border border-amber-200/15 bg-amber-200/[0.07] px-1.5 text-[11px] font-bold text-amber-100"
        >
          <Icon name="chest" className="size-4" />
          {unopenedChests}
        </div>
        <button
          aria-label={`Баланс ${balanceUsd.toFixed(2)} доллара, пополнить`}
          className="h-8 whitespace-nowrap rounded-xl border border-emerald-300/20 bg-emerald-400/15 px-2 text-[10px] font-extrabold text-emerald-200 transition hover:bg-emerald-400/25"
          onClick={() => setDepositOpen(true)}
          type="button"
        >
          ${balanceUsd.toFixed(2)} <span className="text-emerald-100">+</span>
        </button>
        <button
          aria-label={walletAddress ? `TON-кошелёк ${walletAddress}` : 'Подключить TON-кошелёк'}
          className="flex size-8 items-center justify-center rounded-xl border border-violet-200/15 bg-violet-300/[0.08] text-violet-100 transition hover:bg-violet-300/15"
          onClick={() => void tonConnectUI.openModal()}
          type="button"
        >
          <Icon name="wallet" className="size-4" />
        </button>
      </div>
      {depositOpen && (
        <TonDepositModal
          initData={initData}
          onBalanceUpdate={onBalanceUpdate}
          onClose={() => setDepositOpen(false)}
        />
      )}
    </header>
  )
}
