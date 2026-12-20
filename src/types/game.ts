export type GameTab = 'home' | 'cases' | 'merge' | 'battle' | 'auction'
export type GameView = GameTab | 'profile'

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
  unopenedChests: number
  claimedLoginDays: number[]
  toast: string | null
}
