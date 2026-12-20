import type { CardRank, CardRarity, PlayerCard } from '../data/mockCasesAndMerge'
import type { AuctionCard, AuctionCardType, AuctionListing, AuctionRank, AuctionRarity } from '../data/mockAuction'

export interface PlayerProfile {
  tg_id: number
  username: string | null
  title: string
  wallet_address: string | null
  balance_usd: number | string
  unopened_chests: number
  pass_level: number
  album_owned: number
  album_total: number
  login_day: number
  claimed_days: number[]
  chest_next_at: string | null
  forge_free_slots: number
  sound_enabled: boolean
  updated_at: string
}

export interface PlayerCardRow {
  id: string
  name: string
  rank: number
  rarity: string
  power: number
  in_squad: boolean
  created_at: string
}

export interface PlayerSession {
  profile: PlayerProfile
  cards: PlayerCardRow[]
  caseCounts: { case_id: string; quantity: number }[]
  auctionLots: AuctionLotRow[]
}

export interface AuctionLotRow {
  id: string
  seller_tg_id: number
  card_id: string
  start_price: number | string
  current_bid: number | string
  buyout_price: number | string | null
  highest_bidder_tg_id: number | null
  ends_at: string
  player_cards: { name: string; rank: number; rarity: string; power: number } | null
}

export interface AuctionLotCreated {
  id: string
  card_id: string
  ends_at: string
}

export interface AuctionBuyoutResult {
  balance_usd: number
  paid_usd: number
  card: PlayerCardRow
}

export interface RaidHitResult {
  damage: number
  hp_current: number
  hp_max: number
}

export interface OpenCasesResult {
  balance_usd: number
  unopened_chests: number
  case_quantity: number
  cards: PlayerCardRow[]
}

export interface TonDepositIntent {
  payloadRef: string
  comment: string
  treasuryAddress: string
  amountNano: string
  amountTon: string
  rateUsd: number
  estimatedUsd: number
}

export interface TonDepositVerification {
  status: 'pending' | 'credited'
  creditedUsd?: number
  balanceUsd?: number
}

export const gameApiConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL?.trim())

async function postGameAction<T>(initData: string, action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData, action, ...payload }),
  })
  const result: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
      ? result.error
      : 'Game API request failed.'
    throw new Error(message)
  }
  return result as T
}

async function postTonAction<T>(endpoint: 'intent' | 'verify', initData: string, payload: Record<string, unknown>) {
  const response = await fetch(`/api/ton/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData, ...payload }),
  })
  const result: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
      ? result.error
      : 'TON deposit request failed.'
    throw Object.assign(new Error(message), {
      status: response.status,
      retryAfter: Number(response.headers.get('Retry-After')) || null,
    })
  }
  return result as T
}

export function createTonDepositIntent(initData: string, currency: 'usd' | 'ton', amount: number) {
  return postTonAction<TonDepositIntent>('intent', initData, { currency, amount })
}

export function verifyTonDeposit(initData: string, payloadRef: string) {
  return postTonAction<TonDepositVerification>('verify', initData, { payloadRef })
}

function mapPlayerCard(row: PlayerCardRow): PlayerCard | null {
  const validRarities: CardRarity[] = ['обычная', 'редкая', 'эпическая', 'легендарная']
  if (
    !row.id
    || !row.name
    || !Number.isInteger(row.rank)
    || row.rank < 3
    || row.rank > 8
    || !validRarities.includes(row.rarity as CardRarity)
    || !Number.isFinite(row.power)
  ) {
    return null
  }
  const rank = row.rank as CardRank
  return {
    id: row.id,
    name: row.name,
    archetype: 'Герой',
    rank,
    rarity: row.rarity as CardRarity,
    power: row.power,
    inSquad: row.in_squad,
    art: rank >= 7
      ? 'from-amber-950 via-rose-950 to-stone-950'
      : rank >= 5
        ? 'from-violet-950 via-indigo-950 to-stone-950'
        : 'from-emerald-950 via-teal-950 to-stone-950',
  }
}

export function mapInventory(rows: PlayerCardRow[]): PlayerCard[] {
  return rows.map(mapPlayerCard).filter((card): card is PlayerCard => card !== null)
}

export function mapAuctionLots(rows: AuctionLotRow[], playerId: number): AuctionListing[] {
  return rows.flatMap((row) => {
    const card = row.player_cards
    const rank = Number(card?.rank)
    const rarityMap: Record<string, AuctionRarity> = {
      обычная: 'обычная',
      редкая: 'редкая',
      эпическая: 'эпическая',
      легендарная: 'легенд.',
      'легенд.': 'легенд.',
    }
    const rarity = card ? rarityMap[card.rarity] : undefined
    const endsAt = Date.parse(row.ends_at)
    const currentBid = Number(row.current_bid)
    const buyout = row.buyout_price === null ? null : Number(row.buyout_price)
    if (
      !card
      || !row.id
      || !Number.isInteger(rank)
      || rank < 3
      || rank > 8
      || !rarity
      || !Number.isFinite(currentBid)
      || !Number.isFinite(endsAt)
      || (buyout !== null && !Number.isFinite(buyout))
    ) {
      return []
    }
    const cardType: AuctionCardType = /рыцарь ужаса/i.test(card.name)
      ? 'Рыцарь ужаса'
      : /маг|ведьм|оракул/i.test(card.name)
        ? 'Маг'
        : /охотник|стрелок/i.test(card.name)
          ? 'Охотник'
          : 'Страж'
    const auctionRank = rank as AuctionRank
    const art = auctionRank >= 7
      ? 'from-rose-950 via-red-900 to-amber-700'
      : auctionRank >= 5
        ? 'from-violet-950 via-indigo-900 to-stone-800'
        : 'from-emerald-950 via-teal-900 to-stone-800'

    return [{
      id: row.id,
      cardId: row.card_id,
      name: card.name,
      type: cardType,
      rank: auctionRank,
      rarity,
      rarityScore: Math.min(100, Math.max(0, Math.round(Number(card.power) / 3))),
      art,
      seller: row.seller_tg_id === playerId ? 'ХАРОН.' : `Игрок ${row.seller_tg_id}`,
      currentBid,
      buyout,
      leader: row.highest_bidder_tg_id === null
        ? 'Без лидера'
        : row.highest_bidder_tg_id === playerId
          ? 'ХАРОН.'
          : `Игрок ${row.highest_bidder_tg_id}`,
      endsInSeconds: Math.max(0, Math.ceil((endsAt - Date.now()) / 1_000)),
      isMine: row.seller_tg_id === playerId,
    }]
  })
}

export function mapAuctionInventory(cards: PlayerCard[]): AuctionCard[] {
  return cards.flatMap((card) => {
    const rarityMap: Record<CardRarity, AuctionRarity> = {
      обычная: 'обычная',
      редкая: 'редкая',
      эпическая: 'эпическая',
      легендарная: 'легенд.',
    }
    const type: AuctionCardType = /рыцарь ужаса/i.test(card.name)
      ? 'Рыцарь ужаса'
      : /маг|ведьм|оракул/i.test(`${card.name} ${card.archetype}`)
        ? 'Маг'
        : /охотник|стрелок/i.test(`${card.name} ${card.archetype}`)
          ? 'Охотник'
          : 'Страж'
    if (!card.id || !card.name || card.inSquad || !rarityMap[card.rarity]) return []
    return [{
      id: card.id,
      name: card.name,
      type,
      rank: card.rank as AuctionRank,
      rarity: rarityMap[card.rarity],
      rarityScore: Math.min(100, Math.max(0, Math.round(card.power / 3))),
      art: card.art,
    }]
  })
}

export function loadPlayerSession(initData: string) {
  return postGameAction<PlayerSession>(initData, 'session')
}

export function claimLoginReward(initData: string, day: number) {
  return postGameAction<{ success: boolean; unopened_chests: number; claimed_days: number[] }>(
    initData,
    'claim_login_reward',
    { day },
  )
}

export function saveWalletAddress(initData: string, walletAddress: string) {
  return postGameAction<{ walletAddress: string }>(initData, 'save_wallet', { walletAddress })
}

export function saveSoundPreference(initData: string, soundEnabled: boolean) {
  return postGameAction<{ soundEnabled: boolean }>(initData, 'save_sound', { soundEnabled })
}

export function spendPlayerBalance(initData: string, amount: number) {
  return postGameAction<{ balanceUsd: number }>(initData, 'spend_balance', { amount })
}

export function openPlayerCases(initData: string, caseId: string, amount: number) {
  return postGameAction<OpenCasesResult>(initData, 'open_cases', { caseId, amount })
}

export function placeAuctionBid(initData: string, lotId: string, bidAmount: number) {
  return postGameAction<{ current_bid: number; balance_usd: number }>(initData, 'place_bid', { lotId, bidAmount })
}

export function buyoutAuctionLot(initData: string, lotId: string) {
  return postGameAction<AuctionBuyoutResult>(initData, 'buyout_lot', { lotId })
}

export function removeAuctionLot(initData: string, lotId: string) {
  return postGameAction<{ success: boolean }>(initData, 'remove_lot', { lotId })
}

export function createAuctionLot(initData: string, cardId: string, startPrice: number, buyoutPrice: number | null) {
  return postGameAction<AuctionLotCreated>(initData, 'create_lot', { cardId, startPrice, buyoutPrice })
}

export function recordRaidHit(initData: string) {
  return postGameAction<RaidHitResult>(initData, 'raid_hit')
}
