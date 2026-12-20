import type { ForgeSlot, PlayerCard } from '../data/mockCasesAndMerge'
import type { AuctionListing } from '../data/mockAuction'

export type BackendStatus = 'mock' | 'connecting' | 'connected' | 'unavailable'
export type GameTab = 'home' | 'cases' | 'merge' | 'battle' | 'auction'
export type GameView = GameTab | 'profile'
export type ProfileSectionKey =
  | 'style'
  | 'language'
  | 'support'
  | 'terms'
  | 'privacy'
  | 'disclaimer'
  | 'refunds'
export type ProfileModalKey = ProfileSectionKey | 'email'

export interface ProfileInfoSection {
  key: ProfileSectionKey
  title: string
  body: string
}

export interface PlayerMock {
  name: string
  title: string
  avatarUrl?: string
}

export interface EventMock {
  label: string
  title: string
  subtitle: string
  countdownSeconds: number
  artLabel: string
}

export interface SeasonPassMock {
  level: number
  maxLevel: number
  progressPercent: number
}

export interface AlbumMock {
  collected: number
  total: number
}

export interface DailyRewardMock {
  day: number
  kind: 'chest' | 'streak'
}

export interface HomeMockData {
  player: PlayerMock
  unopenedChests: number
  balanceUsd: number
  event: EventMock
  freeChestCountdownSeconds: number
  freeChestResetSeconds: number
  seasonPass: SeasonPassMock
  album: AlbumMock
  currentLoginDay: number
  claimedLoginDays: number[]
  loginRewards: DailyRewardMock[]
  casesWaiting: number
  forgeFreeSlots: number
}

export interface GameState {
  view: GameView
  backendStatus: BackendStatus
  backendMessage: string
  balanceUsd: number
  walletAddress: string | null
  loginDay: number
  unopenedChests: number
  caseCounts: Record<string, number>
  inventory: PlayerCard[]
  auctionListings: AuctionListing[]
  forgeSlots: ForgeSlot[]
  claimedLoginDays: number[]
  toast: string | null
  soundEnabled: boolean
  email: string | null
  profileModal: ProfileModalKey | null
}
