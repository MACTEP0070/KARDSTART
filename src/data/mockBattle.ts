export type BattleMode = 'arena' | 'raid' | 'campaign'

export interface BattleHero {
  id: string
  name: string
  title: string
  rank: string
  level: number
  power: number
  hpPercent: number
  art: string
}

export type BattleEnemy = BattleHero

export interface CampaignStage {
  id: number
  title: string
  enemies: BattleEnemy[]
  reward: string
  rewardDetail: string
}

export interface RaidLeader {
  rank: number
  name: string
  title: string
  reward: string
}

export interface RaidLogEntry {
  player: string
  title: string
  damage: string
  time: string
}

export interface ExpeditionLocation {
  id: number
  name: string
  subtitle: string
  art: string
  stars: number
  maxStars: number
  unlocked: boolean
  recommendedPower: number
}

export const mockBattleHeroes: BattleHero[] = [
  { id: 'khaan', name: 'Кхаан', title: 'Пепельный король', rank: 'VIII', level: 30, power: 240, hpPercent: 100, art: 'from-amber-900 via-red-950 to-stone-950' },
  { id: 'mira', name: 'Мира', title: 'Лунная ведьма', rank: 'VII', level: 28, power: 208, hpPercent: 84, art: 'from-violet-900 via-indigo-950 to-slate-950' },
  { id: 'grom', name: 'Гром', title: 'Каменный страж', rank: 'VII', level: 27, power: 184, hpPercent: 72, art: 'from-emerald-900 via-stone-900 to-zinc-950' },
  { id: 'serega', name: 'Серега', title: 'Клинок сумрака', rank: 'VI', level: 26, power: 166, hpPercent: 93, art: 'from-blue-900 via-slate-900 to-zinc-950' },
  { id: 'nyx', name: 'Никс', title: 'Воронья стрела', rank: 'VI', level: 25, power: 140, hpPercent: 66, art: 'from-fuchsia-950 via-purple-950 to-stone-950' },
  { id: 'bronn', name: 'Бронн', title: 'Железный изгнанник', rank: 'V', level: 23, power: 132, hpPercent: 88, art: 'from-orange-950 via-stone-900 to-zinc-950' },
  { id: 'syl', name: 'Силь', title: 'Хранительница рун', rank: 'V', level: 22, power: 124, hpPercent: 76, art: 'from-cyan-950 via-teal-950 to-stone-950' },
]

function enemy(name: string, title: string, rank: string, level: number, power: number, art: string): BattleEnemy {
  return { id: `${name}-${level}`, name, title, rank, level, power, hpPercent: 100, art }
}

export const mockCampaignStages: CampaignStage[] = [
  {
    id: 1,
    title: 'Застава пепла',
    enemies: [
      enemy('Пепельный гончий', 'Охотник пустоши', 'IV', 18, 245, 'from-orange-950 via-red-950 to-stone-950'),
      enemy('Культист праха', 'Служитель бездны', 'IV', 19, 278, 'from-violet-950 via-purple-950 to-stone-950'),
      enemy('Костяной голем', 'Страж заставы', 'V', 20, 302, 'from-stone-700 via-zinc-900 to-black'),
    ],
    reward: '120',
    rewardDetail: 'сундук разведчика',
  },
  {
    id: 2,
    title: 'Чёрный перевал',
    enemies: [
      enemy('Воронья ведьма', 'Хозяйка тумана', 'V', 22, 322, 'from-violet-950 via-indigo-950 to-stone-950'),
      enemy('Падший рыцарь', 'Изгнанник ордена', 'V', 23, 340, 'from-red-950 via-stone-900 to-black'),
      enemy('Мрачный палач', 'Страж перевала', 'VI', 24, 365, 'from-amber-950 via-zinc-900 to-black'),
    ],
    reward: '160',
    rewardDetail: 'сундук следопыта',
  },
  {
    id: 3,
    title: 'Затонувший храм',
    enemies: [
      enemy('Болотный дух', 'Утопленник', 'V', 25, 390, 'from-emerald-950 via-teal-950 to-black'),
      enemy('Жрица прилива', 'Голос глубин', 'VI', 26, 420, 'from-cyan-950 via-blue-950 to-black'),
      enemy('Храмовый страж', 'Пробуждённый', 'VI', 27, 445, 'from-slate-800 via-teal-950 to-black'),
    ],
    reward: '200',
    rewardDetail: 'сундук глубин',
  },
  ...[4, 5, 6, 7, 8].map((id) => ({
    id,
    title: ['Кровавый лес', 'Крепость костей', 'Пустошь эха', 'Трон теней', 'Последний рубеж'][id - 4],
    enemies: [
      enemy('Страж теней', 'Воин забвения', 'VI', 27 + id, 450 + id * 20, 'from-indigo-950 via-violet-950 to-black'),
      enemy('Демон праха', 'Порождение бездны', 'VII', 28 + id, 470 + id * 20, 'from-red-950 via-rose-950 to-black'),
      enemy('Владыка руин', 'Босс этапа', 'VII', 30 + id, 500 + id * 20, 'from-amber-950 via-orange-950 to-black'),
    ],
    reward: `${200 + id * 20}`,
    rewardDetail: 'сундук чемпиона',
  })),
]

export const mockRaidLeaders: RaidLeader[] = [
  { rank: 1, name: 'Сумрак', title: 'Палач дивизиона', reward: '3 сундука' },
  { rank: 2, name: 'Лунная', title: 'Воительница Кхаана', reward: '2 сундука' },
  { rank: 3, name: 'ХАРОН.', title: 'Хранитель легенд', reward: '1 сундук' },
  { rank: 4, name: 'Клык', title: 'Охотник на титанов', reward: '800 очков' },
  { rank: 5, name: 'Седой', title: 'Ветеран рейда', reward: '500 очков' },
]

export const mockRaidLog: RaidLogEntry[] = [
  { player: 'Сумрак', title: 'Критический удар', damage: '84 250', time: '2 мин назад' },
  { player: 'Лунная', title: 'Лунный разлом', damage: '61 800', time: '8 мин назад' },
  { player: 'ХАРОН.', title: 'Удар отряда', damage: '42 600', time: '14 мин назад' },
]

export const mockExpeditionLocations: ExpeditionLocation[] = [
  { id: 1, name: 'Пепельные копи', subtitle: 'Старые шахты • 3 этапа', art: 'from-orange-950 via-red-950 to-stone-950', stars: 2, maxStars: 3, unlocked: true, recommendedPower: 750 },
  { id: 2, name: 'Гнилая топь', subtitle: 'Затонувшие руины • 4 этапа', art: 'from-emerald-950 via-teal-950 to-stone-950', stars: 0, maxStars: 3, unlocked: true, recommendedPower: 900 },
  { id: 3, name: 'Ледяной пик', subtitle: 'Замок вечной зимы • 5 этапов', art: 'from-cyan-950 via-blue-950 to-indigo-950', stars: 0, maxStars: 3, unlocked: false, recommendedPower: 1100 },
]

export const mockBattle = {
  championTitle: 'ЧЕМПИОН КХААН',
  totalPower: 938,
  pass: {
    level: 30,
    maxLevel: 30,
    progressPercent: 82,
    description: 'Прокачивай боевой пропуск боями, рейдами и слияниями.',
  },
  raid: {
    boss: 'РЖАВЫЙ ГОЛЕМ',
    division: 'Железная пустошь • дивизион III',
    hp: 2_840_000,
    maxHp: 14_900_000,
    raiders: 128,
    weeklySeconds: 4 * 86_400 + 7 * 3_600 + 18 * 60,
    hitRecoverySeconds: 3 * 3_600 + 24 * 60,
    hitsPerWeek: 5,
    playerDamage: 42_600,
  },
  excursion: {
    energy: 30,
    maxEnergy: 30,
    energyRecoverySeconds: 30 * 60,
  },
  arenaOpponent: {
    name: 'Владыка бездны',
    title: 'Соперник арены',
    power: 875,
    art: 'from-violet-950 via-rose-950 to-black',
  },
}
