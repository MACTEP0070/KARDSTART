import type { HomeMockData, ProfileInfoSection } from '../types/game'

export const profileInfoSections: ProfileInfoSection[] = [
  {
    key: 'style',
    title: 'Мой стиль',
    body: 'Настрой внешний вид карточек и эффектов игры. Персонализация появится в одном из следующих обновлений.',
  },
  {
    key: 'language',
    title: 'Язык',
    body: 'Сейчас интерфейс игры доступен на русском языке. Выбор дополнительных языков появится позже.',
  },
  {
    key: 'support',
    title: 'Поддержка',
    body: 'Если нужна помощь, напиши команде поддержки. Контакт поддержки будет добавлен перед запуском игры.',
  },
  {
    key: 'terms',
    title: 'Условия использования',
    body: 'Это демо-раздел. Полные условия использования будут опубликованы вместе с запуском игры.',
  },
  {
    key: 'privacy',
    title: 'Политика конфиденциальности',
    body: 'Это демо-раздел. Политика конфиденциальности будет опубликована до начала обработки игровых данных.',
  },
  {
    key: 'disclaimer',
    title: 'Отказ от ответственности',
    body: 'Игровые балансы и награды на этом экране являются демонстрационными данными и не представляют денежную ценность.',
  },
  {
    key: 'refunds',
    title: 'Политика возврата средств',
    body: 'Это демо-раздел. Информация о возвратах будет опубликована до появления платных функций.',
  },
]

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
  forgeFreeSlots: 3,
}
