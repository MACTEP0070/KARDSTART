import { useState } from 'react'
import { mockCardPool, mockCases } from '../data/mockCasesAndMerge'
import type { CaseDefinition, CardRarity, PlayerCard } from '../data/mockCasesAndMerge'
import { Icon } from './Icons'
import { CardArtwork } from './CardArtwork'

interface CasesScreenProps {
  balanceUsd: number
  caseCounts: Record<string, number>
  inventory: PlayerCard[]
  unopenedChests: number
  onBack: () => void
  onOpenCases: (caseId: string, amount: number, drops: PlayerCard[], cost: number) => Promise<boolean>
}

const rarityColors: Record<CardRarity, string> = {
  обычная: 'text-slate-300',
  редкая: 'text-sky-300',
  эпическая: 'text-fuchsia-300',
  легендарная: 'text-amber-200',
}

function rollRarity(caseDefinition: CaseDefinition): CardRarity {
  const roll = Math.random() * 100
  let threshold = 0
  for (const entry of caseDefinition.chances) {
    threshold += entry.chance
    if (roll < threshold) return entry.rarity
  }
  return caseDefinition.chances.at(-1)?.rarity ?? 'обычная'
}

function openMockCards(caseDefinition: CaseDefinition, amount: number): PlayerCard[] {
  return Array.from({ length: amount }, (_, index) => {
    const rarity = rollRarity(caseDefinition)
    const pool = mockCardPool.filter((card) => card.rarity === rarity)
    const selected = pool[Math.floor(Math.random() * pool.length)] ?? mockCardPool[0]
    return {
      ...selected,
      id: `drop-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    }
  })
}

function CaseCard({ caseDefinition, available, balanceUsd, onOpen }: {
  caseDefinition: CaseDefinition
  available: number
  balanceUsd: number
  onOpen: (amount: number) => void
}) {
  const [amount, setAmount] = useState(1)
  const totalCost = Number((caseDefinition.price * amount).toFixed(2))
  const canOpen = available >= amount && balanceUsd >= totalCost

  return (
    <article className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#191522]">
      <div className={`relative overflow-hidden bg-gradient-to-br ${caseDefinition.art} p-3`}>
        <div className="absolute -right-2 -top-4 size-24 rounded-full bg-white/[0.04] blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/20 text-amber-100 shadow-[inset_0_0_18px_rgba(255,255,255,0.06)]"><Icon className="size-6" name={caseDefinition.icon} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[13px] font-extrabold text-white">{caseDefinition.title} кейс</h2>
            <p className="mt-0.5 truncate text-[9px] text-slate-300/75">{caseDefinition.description}</p>
            <p className="mt-1 text-[9px] font-extrabold text-amber-100">{caseDefinition.price === 0 ? 'БЕСПЛАТНО' : `$${caseDefinition.price.toFixed(2)} ЗА КЕЙС`}</p>
          </div>
          <div className="shrink-0 rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-center">
            <p className="text-[7px] font-bold tracking-wider text-slate-400">ДОСТУПНО</p>
            <p className="text-[13px] font-black text-white">{available}</p>
          </div>
        </div>
      </div>
      <div className="p-3">
        <p className="mb-1.5 text-[8px] font-extrabold tracking-[0.13em] text-slate-500">ШАНСЫ РЕДКОСТИ</p>
        <div className="flex flex-wrap gap-1">
          {caseDefinition.chances.map((chance) => (
            <span className={`rounded-md border border-white/[0.06] bg-black/10 px-1.5 py-1 text-[7px] font-bold ${rarityColors[chance.rarity]}`} key={chance.rarity}>{chance.rarity} {chance.chance}%</span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex gap-1 rounded-lg border border-white/[0.07] bg-black/15 p-0.5">
            {[1, 5].map((quantity) => (
              <button aria-pressed={amount === quantity} className={`rounded-md px-2.5 py-1.5 text-[8px] font-extrabold transition ${amount === quantity ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'} disabled:cursor-not-allowed disabled:opacity-30`} disabled={available < quantity} key={quantity} onClick={() => setAmount(quantity)} type="button">×{quantity}</button>
            ))}
          </div>
          <button className="min-w-0 flex-1 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-2 py-2 text-[8px] font-black tracking-wide text-[#27170a] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40" disabled={!canOpen} onClick={() => onOpen(amount)} type="button">
            ОТКРЫТЬ · {totalCost === 0 ? 'FREE' : `$${totalCost.toFixed(2)}`}
          </button>
        </div>
        {!canOpen && available >= amount && <p className="mt-1.5 text-right text-[8px] text-rose-300">Недостаточно средств</p>}
      </div>
    </article>
  )
}

function DropModal({ drops, onClose }: { drops: PlayerCard[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <section aria-labelledby="drop-title" aria-modal="true" className="w-full max-w-sm rounded-2xl border border-amber-200/20 bg-[#1a1522] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="mb-3 text-center">
          <div className="mx-auto mb-2 flex size-12 animate-pulse items-center justify-center rounded-xl border border-amber-200/20 bg-amber-200/[0.08] text-amber-100"><Icon className="size-6" name="chest" /></div>
          <h2 className="font-display text-[15px] font-extrabold tracking-wide text-amber-100" id="drop-title">КЕЙС ОТКРЫТ</h2>
          <p className="mt-1 text-[9px] text-slate-400">Награда добавлена в твою коллекцию</p>
        </div>
        <div className={`grid gap-2 ${drops.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {drops.map((card) => (
            <article className={`relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br ${card.art} p-3`} key={card.id}>
              <span className="absolute right-2 top-2 rounded bg-black/35 px-1.5 py-1 text-[8px] font-extrabold text-amber-100">РАНГ {['', '', '', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][card.rank]}</span>
              <div className="mb-2 h-20 overflow-hidden rounded-lg border border-white/10">
                <CardArtwork archetype={card.archetype} className="size-full" name={card.name} rarity={card.rarity} />
              </div>
              <p className="truncate text-[10px] font-extrabold text-white">{card.name}</p>
              <p className={`mt-0.5 text-[8px] font-bold ${rarityColors[card.rarity]}`}>{card.rarity} • сила {card.power}</p>
            </article>
          ))}
        </div>
        <button className="mt-4 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-2.5 text-[9px] font-black tracking-wider text-[#27170a]" onClick={onClose} type="button">В КОЛЛЕКЦИЮ</button>
      </section>
    </div>
  )
}

export function CasesScreen({
  balanceUsd,
  caseCounts,
  inventory,
  unopenedChests,
  onBack,
  onOpenCases,
}: CasesScreenProps) {
  const [drops, setDrops] = useState<PlayerCard[] | null>(null)

  async function openCase(caseDefinition: CaseDefinition, amount: number, available: number) {
    const cost = Number((caseDefinition.price * amount).toFixed(2))
    if (available < amount || balanceUsd < cost) return
    const rewards = openMockCards(caseDefinition, amount)
    if (await onOpenCases(caseDefinition.id, amount, rewards, cost)) setDrops(rewards)
  }

  return (
    <section className="-mx-1 space-y-3 pb-3">
      <header className="flex items-center gap-2">
        <button aria-label="Назад на главную" className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-amber-100 transition hover:bg-white/[0.08]" onClick={onBack} type="button"><Icon className="size-5" name="back" /></button>
        <h1 className="min-w-0 flex-1 font-display text-[18px] font-black tracking-[0.12em] text-white">КЕЙСЫ</h1>
        <div aria-label={`Баланс $${balanceUsd.toFixed(2)}`} className="shrink-0 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-2 text-[10px] font-extrabold text-emerald-200">${balanceUsd.toFixed(2)} <span className="text-emerald-100">+</span></div>
      </header>

      <div className="flex items-center justify-between rounded-xl border border-violet-200/10 bg-violet-400/[0.06] px-3 py-2.5">
        <div><p className="text-[8px] font-extrabold tracking-[0.14em] text-violet-200/70">КОЛЛЕКЦИЯ</p><p className="mt-0.5 text-[11px] font-extrabold text-white">{inventory.length} карт <span className="mx-1 text-slate-600">•</span><span className="text-amber-100">{unopenedChests} сундука ждут</span></p></div>
        <Icon className="size-5 text-violet-200/60" name="chest" />
      </div>

      <div className="space-y-2.5">
        {mockCases.map((caseDefinition) => {
          const available = caseDefinition.id === 'free' ? unopenedChests : caseCounts[caseDefinition.id] ?? 0
          return (
            <CaseCard
              available={available}
              balanceUsd={balanceUsd}
              caseDefinition={caseDefinition}
              key={caseDefinition.id}
              onOpen={(amount) => openCase(caseDefinition, amount, available)}
            />
          )
        })}
      </div>
      {drops && <DropModal drops={drops} onClose={() => setDrops(null)} />}
    </section>
  )
}
