import { useEffect, useMemo, useState } from 'react'
import { mockForgeMergeDurationSeconds } from '../data/mockCasesAndMerge'
import type { CardRank, CardRarity, ForgeSlot, PlayerCard } from '../data/mockCasesAndMerge'
import { useCountdown } from '../hooks/useCountdown'
import { Icon } from './Icons'
import { CardArtwork } from './CardArtwork'

interface MergeScreenProps {
  balanceUsd: number
  forgeSlots: ForgeSlot[]
  inventory: PlayerCard[]
  onBack: () => void
  onClaimResult: (slotId: number) => void
  onFinishImmediately: (slotId: number) => void
  onStartMerge: (slotId: number, cardIds: string[], result: PlayerCard, durationSeconds: number) => boolean
  onToast: (message: string) => void
}

const ranks: CardRank[] = [3, 4, 5, 6, 7, 8]
const rankLabels: Record<CardRank, string> = { 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII' }
const rarities: CardRarity[] = ['обычная', 'редкая', 'эпическая', 'легендарная']
const rarityColors: Record<CardRarity, string> = {
  обычная: 'text-slate-300',
  редкая: 'text-sky-300',
  эпическая: 'text-fuchsia-300',
  легендарная: 'text-amber-200',
}

function createMergeResult(cards: PlayerCard[]): PlayerCard | null {
  if (cards.length < 2) return null
  const first = cards[0]
  const strongestRarity = Math.max(...cards.map((card) => rarities.indexOf(card.rarity)))
  const upgradedRarity = rarities[Math.min(rarities.length - 1, strongestRarity + 1)]
  return {
    ...first,
    id: `merged-${Date.now()}`,
    name: first.name,
    rank: Math.min(8, first.rank + 1) as CardRank,
    rarity: upgradedRarity,
    power: Math.round(cards.reduce((total, card) => total + card.power, 0) * 1.2),
  }
}

function PlayerCardTile({ card, selected, onClick }: { card: PlayerCard; selected: boolean; onClick: () => void }) {
  return (
    <button aria-pressed={selected} className={`relative min-w-0 overflow-hidden rounded-xl border p-2 text-left transition ${selected ? 'border-amber-200/35 bg-amber-200/[0.09] shadow-[0_0_14px_rgba(245,158,11,0.08)]' : 'border-white/[0.07] bg-[#191522] hover:border-white/15'}`} onClick={onClick} type="button">
      <span className={`relative flex h-[68px] items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-gradient-to-br ${card.art}`}>
        <span className="absolute inset-1 rounded-md border border-white/10" />
        <CardArtwork archetype={card.archetype} className="absolute inset-0 size-full" name={card.name} rarity={card.rarity} />
        {selected && <Icon className="absolute bottom-1 right-1 size-4 rounded-full bg-black/70 p-0.5 text-amber-100" name="check" />}
        <span className="absolute left-1 top-1 rounded bg-black/45 px-1 text-[7px] font-extrabold text-amber-100">{rankLabels[card.rank]}</span>
      </span>
      <span className="mt-1.5 block truncate text-[9px] font-extrabold text-white">{card.name}</span>
      <span className={`mt-0.5 block truncate text-[7px] font-bold ${rarityColors[card.rarity]}`}>{card.rarity}</span>
      <span className="mt-1 block text-[8px] font-extrabold text-amber-100">СИЛА {card.power}</span>
    </button>
  )
}

function ForgeTimer({ finishAt, onFinish }: { finishAt: number; onFinish: () => void }) {
  const secondsLeft = Math.max(0, Math.ceil((finishAt - Date.now()) / 1_000))
  const countdown = useCountdown(secondsLeft)

  useEffect(() => {
    if (finishAt <= Date.now() && countdown.seconds === 0 && countdown.minutes === 0 && countdown.hours === 0 && countdown.days === 0) {
      onFinish()
    }
  }, [countdown.days, countdown.hours, countdown.minutes, countdown.seconds, finishAt, onFinish])

  return (
    <>
      <p className="mt-0.5 font-mono text-[8px] text-violet-200">{countdown.eventTime}</p>
      <button className="mt-1 text-[7px] font-extrabold text-amber-200 hover:text-amber-100" onClick={onFinish} type="button">ЗАВЕРШИТЬ СЕЙЧАС</button>
    </>
  )
}

function ForgeSlotCard({
  slot,
  active,
  onSelect,
  onFinish,
  onClaim,
}: {
  slot: ForgeSlot
  active: boolean
  onSelect: () => void
  onFinish: () => void
  onClaim: () => void
}) {
  return (
    <article className={`min-w-0 rounded-xl border p-2 ${active ? 'border-amber-200/30 bg-amber-200/[0.07]' : 'border-white/[0.07] bg-[#191522]'}`}>
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <p className="text-[8px] font-extrabold tracking-wider text-slate-300">СЛОТ {slot.id}</p>
        <span className={`size-1.5 rounded-full ${slot.status === 'free' ? 'bg-emerald-300' : slot.status === 'ready' ? 'bg-amber-200' : 'bg-violet-300'}`} />
      </div>
      {slot.status === 'free' ? (
        <button aria-pressed={active} className="flex h-[80px] w-full flex-col items-center justify-center rounded-lg border border-dashed border-white/10 text-slate-500 transition hover:border-amber-200/20 hover:text-amber-100" onClick={onSelect} type="button">
          <Icon className="size-5" name="anvil" /><span className="mt-1 text-[7px] font-bold">СВОБОДЕН</span>
        </button>
      ) : slot.status === 'crafting' ? (
        <div className="rounded-lg bg-black/15 p-2 text-center">
          <div className={`mx-auto flex h-9 items-center justify-center rounded-lg bg-gradient-to-br ${slot.result?.art ?? 'from-amber-950 to-stone-950'}`}><Icon className="size-4 animate-pulse text-amber-100" name="anvil" /></div>
          <p className="mt-1 truncate text-[8px] font-bold text-white">{slot.result?.name}</p>
          {slot.finishAt !== null && <ForgeTimer finishAt={slot.finishAt} onFinish={onFinish} />}
        </div>
      ) : (
        <div className="rounded-lg bg-amber-200/[0.06] p-2 text-center">
          <div className={`mx-auto flex h-9 items-center justify-center rounded-lg bg-gradient-to-br ${slot.result?.art ?? 'from-amber-950 to-stone-950'}`}><Icon className="size-4 text-amber-100" name="sparkle" /></div>
          <p className="mt-1 truncate text-[8px] font-bold text-white">{slot.result?.name}</p>
          <p className="text-[7px] font-bold text-amber-200">РАНГ {slot.result ? rankLabels[slot.result.rank] : ''}</p>
          <button className="mt-1 text-[7px] font-extrabold text-emerald-200 hover:text-emerald-100" onClick={onClaim} type="button">ЗАБРАТЬ</button>
        </div>
      )}
    </article>
  )
}

export function MergeScreen({
  balanceUsd,
  forgeSlots,
  inventory,
  onBack,
  onClaimResult,
  onFinishImmediately,
  onStartMerge,
  onToast,
}: MergeScreenProps) {
  const [rankFilter, setRankFilter] = useState<CardRank | 'all'>('all')
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([])
  const firstFreeSlot = forgeSlots.find((slot) => slot.status === 'free')?.id ?? null
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(firstFreeSlot)

  useEffect(() => {
    if (selectedSlotId !== null && forgeSlots.some((slot) => slot.id === selectedSlotId && slot.status === 'free')) return
    const nextFree = forgeSlots.find((slot) => slot.status === 'free')?.id ?? null
    setSelectedSlotId(nextFree)
  }, [forgeSlots, selectedSlotId])

  const selectedCards = useMemo(() => selectedCardIds.map((id) => inventory.find((card) => card.id === id)).filter((card): card is PlayerCard => Boolean(card)), [inventory, selectedCardIds])
  const result = createMergeResult(selectedCards)
  const filteredCards = inventory.filter((card) => rankFilter === 'all' || card.rank === rankFilter)
  const freeSlotCount = forgeSlots.filter((slot) => slot.status === 'free').length
  const selectedSlot = forgeSlots.find((slot) => slot.id === selectedSlotId && slot.status === 'free')

  function toggleCard(card: PlayerCard) {
    if (selectedCardIds.includes(card.id)) {
      setSelectedCardIds((current) => current.filter((id) => id !== card.id))
      return
    }
    if (selectedCardIds.length >= 4) {
      onToast('В одно слияние можно добавить не больше 4 карт')
      return
    }
    if (selectedCards.length && selectedCards[0].rank !== card.rank) {
      onToast('Для слияния нужны карты одного ранга')
      return
    }
    setSelectedCardIds((current) => [...current, card.id])
  }

  function startCraft() {
    if (!selectedSlot || !result) return
    if (onStartMerge(selectedSlot.id, selectedCardIds, result, mockForgeMergeDurationSeconds)) {
      setSelectedCardIds([])
      const next = forgeSlots.find((slot) => slot.status === 'free' && slot.id !== selectedSlot.id)
      setSelectedSlotId(next?.id ?? null)
    }
  }

  return (
    <section className="-mx-1 space-y-3 pb-3">
      <header className="flex items-center gap-2">
        <button aria-label="Назад на главную" className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-amber-100 transition hover:bg-white/[0.08]" onClick={onBack} type="button"><Icon className="size-5" name="back" /></button>
        <h1 className="min-w-0 flex-1 font-display text-[18px] font-black tracking-[0.12em] text-white">СЛИЯНИЕ</h1>
        <div aria-label={`${freeSlotCount} свободных слотов кузницы`} className="shrink-0 rounded-xl border border-amber-200/20 bg-amber-200/[0.08] px-2.5 py-2 text-[9px] font-extrabold text-amber-100">СЛОТЫ {freeSlotCount}/{forgeSlots.length}</div>
      </header>

      <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#191522] px-3 py-2">
        <div><p className="text-[8px] font-extrabold tracking-[0.13em] text-slate-500">БАЛАНС И КОЛЛЕКЦИЯ</p><p className="mt-0.5 text-[10px] font-extrabold text-white">${balanceUsd.toFixed(2)} <span className="mx-1 text-slate-600">•</span>{inventory.length} карт</p></div>
        <Icon className="size-5 text-amber-200/60" name="anvil" />
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-slate-300">КУЗНИЦА</h2>
          <span className="text-[8px] text-slate-500">3 рабочих слота</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {forgeSlots.map((slot) => (
            <ForgeSlotCard
              active={slot.id === selectedSlotId && slot.status === 'free'}
              key={slot.id}
              onClaim={() => onClaimResult(slot.id)}
              onFinish={() => onFinishImmediately(slot.id)}
              onSelect={() => setSelectedSlotId(slot.id)}
              slot={slot}
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200/10 bg-gradient-to-r from-amber-300/[0.07] to-transparent p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div><p className="text-[8px] font-extrabold tracking-[0.14em] text-amber-200/70">ПРЕДПРОСМОТР СЛИЯНИЯ</p><p className="mt-0.5 text-[8px] text-slate-500">2–4 карты одного ранга → следующий ранг</p></div>
          {selectedCards.length > 0 && <span className="text-[8px] font-extrabold text-amber-100">{selectedCards.length}/4</span>}
        </div>
        {result ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200/15 bg-black/15 p-2">
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${result.art}`}><Icon className="size-6 text-amber-100" name="sparkle" /></div>
            <div className="min-w-0 flex-1"><p className="truncate text-[10px] font-extrabold text-white">{result.name}</p><p className={`mt-0.5 text-[8px] font-bold ${rarityColors[result.rarity]}`}>{result.rarity} • ранг {rankLabels[result.rank]} • сила {result.power}</p></div>
            <Icon className="size-4 shrink-0 text-amber-200" name="arrow" />
          </div>
        ) : (
          <div className="flex h-14 items-center justify-center rounded-xl border border-dashed border-white/10 text-[8px] font-bold text-slate-600">ВЫБЕРИ НЕ МЕНЬШЕ ДВУХ КАРТ</div>
        )}
        <button className="mt-2 w-full rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 py-2.5 text-[9px] font-black tracking-wider text-[#27170a] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40" disabled={!selectedSlot || selectedCards.length < 2 || !result} onClick={startCraft} type="button">
          {selectedSlot ? `ЗАПУСТИТЬ СЛИЯНИЕ · ${selectedCards.length}/2` : 'НЕТ СВОБОДНЫХ СЛОТОВ'}
        </button>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-slate-300">ИНВЕНТАРЬ КАРТ</h2>
          <span className="text-[8px] text-slate-500">{inventory.length} карт</span>
        </div>
        <div aria-label="Фильтр карт по рангу" className="mb-2 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(['all', ...ranks] as const).map((rank) => (
            <button aria-pressed={rankFilter === rank} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[8px] font-extrabold transition ${rankFilter === rank ? 'border-amber-200/30 bg-amber-200/10 text-amber-100' : 'border-white/[0.07] bg-white/[0.025] text-slate-500'}`} key={rank} onClick={() => { setRankFilter(rank); setSelectedCardIds([]) }} type="button">{rank === 'all' ? 'ВСЕ' : rankLabels[rank]}</button>
          ))}
        </div>
        {filteredCards.length ? (
          <div className="grid grid-cols-3 gap-1.5">
            {filteredCards.map((card) => (
              <PlayerCardTile card={card} key={card.id} onClick={() => toggleCard(card)} selected={selectedCardIds.includes(card.id)} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-[9px] text-slate-500">На этом ранге карт нет.</p>
        )}
      </section>
    </section>
  )
}
