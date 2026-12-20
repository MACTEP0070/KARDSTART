import type { HomeMockData } from '../types/game'

export const mockHome: HomeMockData = {
  player: {
    name: 'ХАРОН.',
    title: 'Хранитель легенд',
  },
  unopenedChests: 2,
  balanceUsd: 1.1,
  event: {
    label: 'СОБЫТИЕ',
    title: 'НОЧЬ МЕТЕЛИ',
    subtitle: 'Твоя Метель IV • $0.12',
    countdownSeconds: 14 * 24 * 60 * 60 + 9 * 60 * 60 + 17 * 60 + 16,
    artLabel: 'IV',
  },
  freeChestCountdownSeconds: 3 * 60 * 60 + 42 * 60 + 15,
  freeChestResetSeconds: 24 * 60 * 60,
  seasonPass: {
    level: 30,
    maxLevel: 30,
    progressPercent: 100,
  },
  album: {
    collected: 30,
    total: 48,
  },
  currentLoginDay: 4,
  claimedLoginDays: [1, 2, 3],
  loginRewards: Array.from({ length: 7 }, (_, index) => ({
    day: index + 1,
    kind: index % 2 === 0 ? 'chest' : 'streak',
  })),
  casesWaiting: 0,
  forgeFreeSlots: 1,
}
