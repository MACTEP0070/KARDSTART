export type AuctionRarity = 'обычная' | 'редкая' | 'эпическая' | 'легенд.'
export type AuctionRank = 3 | 4 | 5 | 6 | 7 | 8
export type AuctionCardType = 'Рыцарь ужаса' | 'Маг' | 'Страж' | 'Охотник'

export interface AuctionCard {
  id: string
  cardId?: string
  name: string
  type: AuctionCardType
  rank: AuctionRank
  rarity: AuctionRarity
  rarityScore: number
  art: string
}

export interface AuctionListing extends AuctionCard {
  seller: string
  currentBid: number
  buyout: number | null
  leader: string
  endsInSeconds: number
  isMine: boolean
}

export const auctionRanks: AuctionRank[] = [3, 4, 5, 6, 7, 8]

export const mockAuctionListings: AuctionListing[] = [
  {
    id: 'lot-dread-knight-1',
    name: 'Рыцарь ужаса',
    type: 'Рыцарь ужаса',
    rank: 7,
    rarity: 'эпическая',
    rarityScore: 87,
    art: 'from-rose-950 via-red-900 to-amber-700',
    seller: 'Ворон',
    currentBid: 0.72,
    buyout: 1.05,
    leader: 'Сумрак',
    endsInSeconds: 8 * 60 + 42,
    isMine: false,
  },
  {
    id: 'lot-frost-mage',
    name: 'Ледяной провидец',
    type: 'Маг',
    rank: 6,
    rarity: 'редкая',
    rarityScore: 65,
    art: 'from-cyan-950 via-blue-900 to-violet-700',
    seller: 'Эйра',
    currentBid: 0.35,
    buyout: 0.9,
    leader: 'Без лидера',
    endsInSeconds: 32 * 60 + 16,
    isMine: false,
  },
  {
    id: 'lot-player-guardian',
    name: 'Страж руин',
    type: 'Страж',
    rank: 5,
    rarity: 'обычная',
    rarityScore: 42,
    art: 'from-emerald-950 via-teal-900 to-stone-700',
    seller: 'ХАРОН.',
    currentBid: 0.18,
    buyout: 0.6,
    leader: 'ХАРОН.',
    endsInSeconds: 2 * 60 * 11,
    isMine: true,
  },
  {
    id: 'lot-shadow-hunter',
    name: 'Теневой охотник',
    type: 'Охотник',
    rank: 8,
    rarity: 'легенд.',
    rarityScore: 96,
    art: 'from-violet-950 via-fuchsia-900 to-amber-600',
    seller: 'Нокт',
    currentBid: 1.4,
    buyout: 2.2,
    leader: 'Нокт',
    endsInSeconds: 4 * 60 * 55,
    isMine: false,
  },
  {
    id: 'lot-dread-knight-2',
    name: 'Рыцарь ужаса',
    type: 'Рыцарь ужаса',
    rank: 7,
    rarity: 'редкая',
    rarityScore: 65,
    art: 'from-orange-950 via-red-900 to-stone-700',
    seller: 'Морвен',
    currentBid: 0.55,
    buyout: null,
    leader: 'Без лидера',
    endsInSeconds: 18 * 60 + 3,
    isMine: false,
  },
]

export const mockAuctionInventory: AuctionCard[] = [
  {
    id: 'inventory-dread-knight',
    name: 'Рыцарь ужаса',
    type: 'Рыцарь ужаса',
    rank: 7,
    rarity: 'эпическая',
    rarityScore: 82,
    art: 'from-rose-950 via-red-900 to-amber-700',
  },
  {
    id: 'inventory-frost-mage',
    name: 'Ледяной провидец',
    type: 'Маг',
    rank: 6,
    rarity: 'редкая',
    rarityScore: 65,
    art: 'from-cyan-950 via-blue-900 to-violet-700',
  },
  {
    id: 'inventory-ruin-guardian',
    name: 'Страж руин',
    type: 'Страж',
    rank: 5,
    rarity: 'обычная',
    rarityScore: 42,
    art: 'from-emerald-950 via-teal-900 to-stone-700',
  },
]

export const mockCompletedAuction = {
  card: 'Клинок полнолуния',
  price: 11.5,
  buyer: 'Лис',
}

export const mockFusionNeed = {
  name: 'Рыцарь ужаса' as const,
  rank: 7 as const,
  have: 2,
  required: 4,
}
