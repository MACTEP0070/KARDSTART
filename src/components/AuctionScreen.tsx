import { useEffect, useMemo, useState } from 'react'
import { auctionRanks, mockCompletedAuction, mockFusionNeed } from '../data/mockAuction'
import type { AuctionCard, AuctionListing, AuctionRank } from '../data/mockAuction'
import { useCountdown } from '../hooks/useCountdown'
import { Icon } from './Icons'
import { CardArtwork } from './CardArtwork'

type AuctionTab = 'buy' | 'mine' | 'bids'

interface AuctionScreenProps {
  balanceUsd: number
  initialListings: AuctionListing[]
  initialInventory: AuctionCard[]
  onBack: () => void
  onPlaceBid: (id: string, bidAmount: number) => Promise<boolean>
  onBuyout: (id: string, amount: number) => Promise<boolean>
  onRemoveLot: (id: string) => Promise<boolean>
  onCreateLot: (card: AuctionCard, startPrice: number, buyoutPrice: number | null) => Promise<AuctionListing | null>
  onToast: (message: string) => void
}

const tabLabels: Record<AuctionTab, string> = {
  buy: 'КУПИТЬ',
  mine: 'МОИ ЛОТЫ',
  bids: 'МОИ СТАВКИ',
}

function formatPrice(price: number) {
  return `$${price.toFixed(2)}`
}

function LotCard({
  lot,
  isMine,
  onBid,
  onBuyout,
  onRemove,
}: {
  lot: AuctionListing
  isMine: boolean
  onBid: (id: string) => void
  onBuyout: (id: string) => void
  onRemove: (id: string) => void
}) {
  const countdown = useCountdown(lot.endsInSeconds)
  const rarityClass = {
    обычная: 'text-slate-300',
    редкая: 'text-sky-300',
    эпическая: 'text-fuchsia-300',
    'легенд.': 'text-amber-200',
  }[lot.rarity]

  return (
    <article className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#191522] shadow-[0_8px_24px_rgba(0,0,0,0.2)]">
      <div className="flex gap-3 p-3">
        <div className={`relative flex h-[116px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-200/20 bg-gradient-to-br ${lot.art}`}>
          <CardArtwork archetype={lot.type} className="absolute inset-0 size-full" name={lot.name} rarity={lot.rarity} />
          <div className="absolute inset-1 rounded-lg border border-amber-100/20" />
          <span className="absolute left-2 top-1.5 font-display text-[11px] font-extrabold text-amber-100 drop-shadow">{['', '', '', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][lot.rank]}</span>
          <Icon name="auction" className="absolute bottom-2 right-2 size-4 text-white/75 drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)]" />
          <span className="absolute bottom-1.5 rounded-full bg-black/35 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white/80">{lot.type}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-[14px] font-extrabold leading-tight text-white">{lot.name}</h3>
              <p className={`mt-1 text-[9px] font-bold uppercase tracking-[0.12em] ${rarityClass}`}>{lot.rarity} <span className="text-slate-500">•</span> <span className="text-slate-400">{lot.rarityScore}/100</span></p>
            </div>
            {isMine && <span className="shrink-0 rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-[8px] font-extrabold text-amber-200">ВАШ ЛОТ</span>}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]">
            <span className="text-slate-500">Продавец</span>
            <span className="truncate text-right text-slate-300">{lot.seller}</span>
            <span className="text-slate-500">Лидер</span>
            <span className={`truncate text-right ${lot.leader === 'ХАРОН.' ? 'text-amber-200' : 'text-slate-300'}`}>{lot.leader}</span>
            <span className="text-slate-500">До конца</span>
            <span className="text-right font-mono text-rose-200">{countdown.eventTime}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] bg-black/10 px-3 py-2.5">
        <div>
          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">Текущая ставка</p>
          <p className="mt-0.5 text-[14px] font-extrabold text-amber-100">{formatPrice(lot.currentBid)}</p>
        </div>
        {isMine ? (
          <button className="rounded-lg border border-rose-300/20 bg-rose-400/10 px-3 py-2 text-[9px] font-extrabold tracking-wide text-rose-200 transition hover:bg-rose-400/20" onClick={() => onRemove(lot.id)} type="button">СНЯТЬ ЛОТ</button>
        ) : (
          <div className="flex gap-1.5">
            {lot.buyout !== null && (
              <button className="rounded-lg border border-amber-200/25 bg-amber-200/[0.08] px-2.5 py-2 text-[9px] font-extrabold text-amber-100 transition hover:bg-amber-200/15" onClick={() => onBuyout(lot.id)} type="button">
                ВЫКУП <span className="text-amber-300">{formatPrice(lot.buyout)}</span>
              </button>
            )}
            <button className="rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-3 py-2 text-[9px] font-extrabold tracking-wide text-[#27170a] shadow-[0_2px_12px_rgba(245,158,11,0.2)] transition hover:brightness-110" onClick={() => onBid(lot.id)} type="button">СТАВКА</button>
          </div>
        )}
      </div>
    </article>
  )
}

function SellLotModal({
  inventory,
  onClose,
  onCreate,
}: {
  inventory: AuctionCard[]
  onClose: () => void
  onCreate: (card: AuctionCard, bid: number, buyout: number | null) => Promise<void>
}) {
  const [selectedId, setSelectedId] = useState(inventory[0]?.id ?? '')
  const [bidValue, setBidValue] = useState('0.25')
  const [buyoutValue, setBuyoutValue] = useState('0.75')
  const [error, setError] = useState('')
  const selectedCard = inventory.find((card) => card.id === selectedId)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const bid = Number(bidValue)
    const buyout = buyoutValue.trim() ? Number(buyoutValue) : null
    if (!selectedCard) {
      setError('Нет доступных карт для продажи.')
      return
    }
    if (!Number.isFinite(bid) || bid <= 0 || (buyout !== null && (!Number.isFinite(buyout) || buyout <= bid))) {
      setError('Укажи ставку больше нуля, а выкуп — выше ставки.')
      return
    }
    await onCreate(selectedCard, bid, buyout)
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <form aria-labelledby="sell-modal-title" aria-modal="true" className="w-full max-w-sm rounded-2xl border border-amber-200/15 bg-[#1a1522] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()} onSubmit={submit} role="dialog">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-amber-100" id="sell-modal-title">ВЫСТАВИТЬ КАРТУ</h2>
          <button aria-label="Закрыть" className="rounded-lg p-1 text-slate-400 hover:text-white" onClick={onClose} type="button"><Icon name="close" className="size-5" /></button>
        </div>
        {inventory.length ? (
          <>
            <label className="mb-3 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Карта
              <select className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#100d18] px-3 py-3 text-sm font-semibold text-white outline-none focus:border-amber-300/40" onChange={(event) => setSelectedId(event.target.value)} value={selectedId}>
                {inventory.map((card) => <option key={card.id} value={card.id}>{card.name} • ранг {['', '', '', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][card.rank]}</option>)}
              </select>
            </label>
            {selectedCard && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2">
                <div className="size-14 overflow-hidden rounded-lg">
                  <CardArtwork archetype={selectedCard.type} className="size-full" name={selectedCard.name} rarity={selectedCard.rarity} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-extrabold text-white">{selectedCard.name}</p>
                  <p className="mt-1 text-[8px] text-slate-400">Ранг {selectedCard.rank} · {selectedCard.rarity}</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Стартовая ставка ($)
                <input className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#100d18] px-3 py-3 text-sm text-white outline-none focus:border-amber-300/40" min="0.01" onChange={(event) => setBidValue(event.target.value)} step="0.01" type="number" value={bidValue} />
              </label>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Выкуп ($)
                <input className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#100d18] px-3 py-3 text-sm text-white outline-none focus:border-amber-300/40" min="0.01" onChange={(event) => setBuyoutValue(event.target.value)} placeholder="Без выкупа" step="0.01" type="number" value={buyoutValue} />
              </label>
            </div>
            {error && <p className="mt-3 text-xs text-rose-300" role="alert">{error}</p>}
            <button className="mt-4 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-xs font-extrabold tracking-wider text-[#27170a] transition hover:brightness-110" type="submit">ВЫСТАВИТЬ НА АУКЦИОН</button>
          </>
        ) : (
          <p className="rounded-xl bg-white/[0.04] p-4 text-sm text-slate-400">Нет свободных карт. Сними свой лот, чтобы вернуть карту в коллекцию.</p>
        )}
      </form>
    </div>
  )
}

export function AuctionScreen({
  balanceUsd,
  initialListings,
  initialInventory,
  onBack,
  onPlaceBid,
  onBuyout,
  onRemoveLot,
  onCreateLot,
  onToast,
}: AuctionScreenProps) {
  const [tab, setTab] = useState<AuctionTab>('buy')
  const [rank, setRank] = useState<AuctionRank | 'all'>('all')
  const [listings, setListings] = useState(initialListings)
  const [inventory, setInventory] = useState(initialInventory)
  const [showSellModal, setShowSellModal] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false)
  const [fusionFilter, setFusionFilter] = useState(false)
  const [bids, setBids] = useState<string[]>([])
  const [purchased, setPurchased] = useState<string[]>([])

  useEffect(() => setListings(initialListings), [initialListings])
  useEffect(() => setInventory(initialInventory), [initialInventory])

  const phrase = {
    buy: 'Ищешь силу? Лучшие карты не ждут.',
    mine: 'Каждый лот найдёт своего хозяина.',
    bids: 'Сделай ставку — и судьба карты решена.',
  }[tab]

  const filteredListings = useMemo(() => listings.filter((lot) => {
    if (purchased.includes(lot.id)) return false
    if (tab === 'mine' && !lot.isMine) return false
    if (tab === 'bids' && !bids.includes(lot.id)) return false
    if (tab === 'buy' && lot.isMine) return false
    if (rank !== 'all' && lot.rank !== rank) return false
    if (fusionFilter && (lot.type !== mockFusionNeed.name || lot.rank !== mockFusionNeed.rank)) return false
    return true
  }), [bids, fusionFilter, listings, purchased, rank, tab])

  const bidTotal = listings.filter((lot) => bids.includes(lot.id) && !purchased.includes(lot.id)).reduce((total, lot) => total + lot.currentBid, 0)
  const ownLotCount = listings.filter((lot) => lot.isMine).length
  const listTitle = showCompleted ? 'ЗАВЕРШЁННЫЕ ЛОТЫ' : tabLabels[tab]
  const availableInventory = inventory.filter(
    (card) => !listings.some((lot) => lot.isMine && lot.cardId === card.id),
  )

  async function placeBid(id: string) {
    const lot = listings.find((item) => item.id === id)
    if (!lot || !(await onPlaceBid(id, Number((lot.currentBid + 0.1).toFixed(2))))) return
    setListings((current) => current.map((lot) => lot.id === id
      ? { ...lot, currentBid: Number((lot.currentBid + 0.1).toFixed(2)), leader: 'ХАРОН.' }
      : lot))
    setBids((current) => current.includes(id) ? current : [...current, id])
    onToast('Ставка принята! Теперь ты лидер')
  }

  async function buyoutLot(id: string) {
    const lot = listings.find((item) => item.id === id)
    if (!lot?.buyout) return
    const balanceRequired = lot.leader === 'ХАРОН.' ? Math.max(0, lot.buyout - lot.currentBid) : lot.buyout
    if (balanceUsd < balanceRequired) {
      onToast('Недостаточно средств для выкупа')
      return
    }
    if (!(await onBuyout(lot.id, lot.buyout))) return
    setPurchased((current) => [...current, id])
    setBids((current) => current.filter((bidId) => bidId !== id))
    setListings((current) => current.filter((item) => item.id !== lot.id))
    setInventory((current) => current.some((card) => card.id === lot.cardId)
      ? current
      : [{
          id: lot.cardId ?? `bought-${lot.id}`,
          name: lot.name,
          type: lot.type,
          rank: lot.rank,
          rarity: lot.rarity,
          rarityScore: lot.rarityScore,
          art: lot.art,
        }, ...current])
    onToast(`${lot.name} куплен за ${formatPrice(lot.buyout)}`)
  }

  async function removeLot(id: string) {
    const lot = listings.find((item) => item.id === id)
    if (!lot || !(await onRemoveLot(id))) return
    setListings((current) => current.filter((item) => item.id !== id))
    if (!lot.cardId || !inventory.some((card) => card.id === lot.cardId)) {
      setInventory((current) => [{
        id: lot.cardId ?? `returned-${lot.id}`,
        name: lot.name,
        type: lot.type,
        rank: lot.rank,
        rarity: lot.rarity,
        rarityScore: lot.rarityScore,
        art: lot.art,
      }, ...current])
    }
    onToast('Лот снят, карта возвращена в коллекцию')
  }

  async function createLot(card: AuctionCard, bid: number, buyout: number | null) {
    const newLot = await onCreateLot(card, bid, buyout)
    if (!newLot) return
    setListings((current) => [newLot, ...current.filter((lot) => lot.id !== newLot.id)])
    setShowSellModal(false)
    setTab('mine')
    setRank('all')
    setFusionFilter(false)
    setShowCompleted(false)
    onToast(`${card.name} выставлен на аукцион`)
  }

  return (
    <section className="-mx-1 pb-3">
      <header className="mb-3 flex items-center gap-2">
        <button aria-label="Назад на главную" className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-amber-100 transition hover:bg-white/[0.08]" onClick={onBack} type="button"><Icon name="back" className="size-5" /></button>
        <h1 className="min-w-0 flex-1 font-display text-[18px] font-black tracking-[0.12em] text-white">АУКЦИОН</h1>
        <div aria-label={`Баланс ${formatPrice(balanceUsd)}`} className="shrink-0 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-2 text-[11px] font-extrabold text-emerald-200">{formatPrice(balanceUsd)} <span className="text-emerald-100">+</span></div>
      </header>

      <div className="mb-3 flex items-center gap-3 overflow-hidden rounded-2xl border border-violet-200/10 bg-gradient-to-r from-[#272035] to-[#1a1522] p-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-amber-200/25 bg-gradient-to-br from-amber-200/20 to-violet-500/30 font-display text-sm font-black text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.12)]">В</div>
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200/70">Хранитель торгов</p>
          <p className="font-display text-[12px] font-extrabold tracking-wider text-white">МАЭСТРО ВАРОС</p>
          <p className="mt-0.5 truncate text-[10px] italic text-slate-400">«{phrase}»</p>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-[1fr_1fr_1fr_auto] gap-1 rounded-xl border border-white/[0.06] bg-black/20 p-1">
        {(Object.keys(tabLabels) as AuctionTab[]).map((key) => (
          <button aria-pressed={tab === key} className={`relative min-w-0 rounded-lg px-1 py-2.5 text-[8px] font-extrabold tracking-wide transition sm:text-[9px] ${tab === key ? 'bg-white/[0.09] text-amber-100' : 'text-slate-500 hover:text-slate-300'}`} key={key} onClick={() => { setTab(key); setShowCompleted(false) }} type="button">
            {tabLabels[key]}
            {key === 'mine' && <span className="ml-1 rounded-full bg-amber-300/15 px-1 text-[8px] text-amber-200">{ownLotCount}</span>}
          </button>
        ))}
        <button className="rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-2.5 py-2 text-[8px] font-black tracking-wide text-[#27170a] shadow-[0_2px_12px_rgba(245,158,11,0.18)] transition hover:brightness-110 sm:text-[9px]" onClick={() => setShowSellModal(true)} type="button">ПРОДАТЬ</button>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200/15 bg-gradient-to-r from-amber-300/[0.09] to-transparent p-3">
        <div className="min-w-0">
          <p className="text-[8px] font-extrabold tracking-[0.16em] text-amber-200/70">НУЖНО ДЛЯ СЛИЯНИЯ</p>
          <p className="mt-1 truncate text-[11px] font-bold text-white">{mockFusionNeed.name} <span className="text-amber-200">• ранг VII</span></p>
          <p className="mt-0.5 text-[9px] text-slate-400">есть {mockFusionNeed.have} / {mockFusionNeed.required}</p>
        </div>
        <button aria-pressed={fusionFilter} className={`shrink-0 rounded-lg px-3 py-2 text-[9px] font-extrabold tracking-wide transition ${fusionFilter ? 'bg-amber-300 text-[#27170a]' : 'border border-amber-200/20 bg-amber-200/[0.07] text-amber-100 hover:bg-amber-200/15'}`} onClick={() => { setFusionFilter((current) => !current); setRank('all'); setTab('buy'); setShowCompleted(false) }} type="button">{fusionFilter ? 'ПОКАЗАТЬ ВСЕ' : 'НАЙТИ  ›'}</button>
      </div>

      <div aria-label="Фильтр по рангу" className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(['all', ...auctionRanks] as const).map((item) => (
          <button aria-pressed={rank === item} className={`shrink-0 rounded-lg border px-3 py-2 text-[9px] font-extrabold tracking-wide transition ${rank === item ? 'border-amber-200/35 bg-amber-200/15 text-amber-100' : 'border-white/[0.07] bg-white/[0.025] text-slate-500 hover:text-slate-300'}`} key={item} onClick={() => { setRank(item); setFusionFilter(false); setShowCompleted(false) }} type="button">{item === 'all' ? 'ВСЕ' : ['','','','III','IV','V','VI','VII','VIII'][item]}</button>
        ))}
      </div>

      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[9px] font-bold text-slate-400"><span className="text-white">{showCompleted ? 12 : filteredListings.length} лотов</span><span className="mx-1.5 text-slate-700">•</span>ставки {formatPrice(bidTotal)}</p>
        <button className="shrink-0 text-[9px] font-bold text-amber-200/80 transition hover:text-amber-100" onClick={() => { setShowCompleted((current) => !current); setFusionFilter(false) }} type="button">{showCompleted ? '← К торгам' : 'Завершённые лоты  ›'}</button>
      </div>

      <div className="mb-3 flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.025] px-2.5 py-2">
        <span className="size-1.5 shrink-0 rounded-full bg-emerald-300 shadow-[0_0_7px_rgba(110,231,183,0.7)]" />
        <p className="min-w-0 truncate text-[9px] text-slate-400">Последняя продажа: <span className="text-slate-200">{mockCompletedAuction.card}</span></p>
        <span className="ml-auto shrink-0 text-[10px] font-extrabold text-emerald-200">продано за {formatPrice(mockCompletedAuction.price)}</span>
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-slate-300">{showCompleted ? 'ЗАВЕРШЁННЫЕ ЛОТЫ' : tab === 'buy' ? 'АКТИВНЫЕ ЛОТЫ' : listTitle}</h2>
        {purchased.length > 0 && <span className="text-[8px] text-emerald-300">куплено: {purchased.length}</span>}
      </div>
      <div className="space-y-2.5">
        {showCompleted ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#191522] p-4">
            <div className="flex items-center justify-between"><div><p className="font-display text-sm font-bold text-white">{mockCompletedAuction.card}</p><p className="mt-1 text-[9px] text-slate-500">Покупатель: {mockCompletedAuction.buyer}</p></div><p className="text-sm font-extrabold text-emerald-200">{formatPrice(mockCompletedAuction.price)}</p></div>
          </div>
        ) : filteredListings.length ? filteredListings.map((lot) => (
          <LotCard isMine={lot.isMine} key={lot.id} lot={lot} onBid={placeBid} onBuyout={buyoutLot} onRemove={removeLot} />
        )) : (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-9 text-center">
            <p className="font-display text-sm font-bold text-slate-300">Лотов пока нет</p>
            <p className="mt-1 text-[10px] text-slate-500">{tab === 'bids' ? 'Сделай ставку, чтобы следить за торгами.' : 'Попробуй другой ранг или выставь карту.'}</p>
          </div>
        )}
      </div>
      {showSellModal && <SellLotModal inventory={availableInventory} onClose={() => setShowSellModal(false)} onCreate={createLot} />}
    </section>
  )
}
