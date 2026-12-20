export type CardRarity = 'обычная' | 'редкая' | 'эпическая' | 'легендарная'
export type CardRank = 3 | 4 | 5 | 6 | 7 | 8

export interface PlayerCard {
  id: string
  name: string
  archetype: string
  rank: CardRank
  rarity: CardRarity
  power: number
  art: string
  inSquad?: boolean
}

export interface RarityChance {
  rarity: CardRarity
  chance: number
}

export interface CaseDefinition {
  id: string
  title: string
  description: string
  price: number
  icon: 'chest' | 'sparkle' | 'flame'
  art: string
  chances: RarityChance[]
}

export interface ForgeSlot {
  id: number
  status: 'free' | 'crafting' | 'ready'
  finishAt: number | null
  result: PlayerCard | null
}

export const mockCases: CaseDefinition[] = [
  {
    id: 'free',
    title: 'Бесплатный',
    description: 'Первый шаг к новой легенде',
    price: 0,
    icon: 'chest',
    art: 'from-emerald-950 via-teal-900 to-stone-800',
    chances: [
      { rarity: 'обычная', chance: 70 },
      { rarity: 'редкая', chance: 24 },
      { rarity: 'эпическая', chance: 5 },
      { rarity: 'легендарная', chance: 1 },
    ],
  },
  {
    id: 'rare',
    title: 'Редкий',
    description: 'Осколки давно забытых героев',
    price: 0.2,
    icon: 'sparkle',
    art: 'from-sky-950 via-blue-900 to-violet-950',
    chances: [
      { rarity: 'обычная', chance: 35 },
      { rarity: 'редкая', chance: 50 },
      { rarity: 'эпическая', chance: 13 },
      { rarity: 'легендарная', chance: 2 },
    ],
  },
  {
    id: 'epic',
    title: 'Эпический',
    description: 'Сокровища из павших крепостей',
    price: 0.45,
    icon: 'flame',
    art: 'from-fuchsia-950 via-purple-900 to-rose-950',
    chances: [
      { rarity: 'обычная', chance: 10 },
      { rarity: 'редкая', chance: 38 },
      { rarity: 'эпическая', chance: 45 },
      { rarity: 'легендарная', chance: 7 },
    ],
  },
  {
    id: 'legendary',
    title: 'Легендарный',
    description: 'Древняя реликвия с высокой вероятностью',
    price: 0.95,
    icon: 'flame',
    art: 'from-amber-950 via-orange-800 to-rose-950',
    chances: [
      { rarity: 'обычная', chance: 2 },
      { rarity: 'редкая', chance: 18 },
      { rarity: 'эпическая', chance: 50 },
      { rarity: 'легендарная', chance: 30 },
    ],
  },
]

export const mockCaseCounts: Record<string, number> = {
  rare: 10,
  epic: 5,
  legendary: 2,
}

export const mockCardPool: PlayerCard[] = [
  { id: 'drop-ash-knight', name: 'Пепельный рыцарь', archetype: 'Воин', rank: 3, rarity: 'обычная', power: 94, art: 'from-orange-950 via-red-950 to-stone-950' },
  { id: 'drop-mire-witch', name: 'Ведьма топи', archetype: 'Маг', rank: 3, rarity: 'редкая', power: 115, art: 'from-emerald-950 via-teal-950 to-stone-950' },
  { id: 'drop-night-hunter', name: 'Ночной охотник', archetype: 'Стрелок', rank: 4, rarity: 'редкая', power: 142, art: 'from-violet-950 via-indigo-950 to-slate-950' },
  { id: 'drop-frost-keeper', name: 'Хранитель льда', archetype: 'Страж', rank: 4, rarity: 'эпическая', power: 168, art: 'from-cyan-950 via-blue-950 to-slate-950' },
  { id: 'drop-iron-oracle', name: 'Железный оракул', archetype: 'Маг', rank: 5, rarity: 'эпическая', power: 196, art: 'from-amber-950 via-stone-800 to-zinc-950' },
  { id: 'drop-dread-knight', name: 'Рыцарь ужаса', archetype: 'Воин', rank: 6, rarity: 'легендарная', power: 248, art: 'from-rose-950 via-red-900 to-amber-800' },
]

export const mockPlayerInventory: PlayerCard[] = [
  { id: 'inv-ash-1', name: 'Пепельный рыцарь', archetype: 'Воин', rank: 3, rarity: 'обычная', power: 92, art: 'from-orange-950 via-red-950 to-stone-950' },
  { id: 'inv-ash-2', name: 'Пепельный рыцарь', archetype: 'Воин', rank: 3, rarity: 'обычная', power: 95, art: 'from-orange-950 via-red-950 to-stone-950' },
  { id: 'inv-mire-1', name: 'Ведьма топи', archetype: 'Маг', rank: 3, rarity: 'редкая', power: 118, art: 'from-emerald-950 via-teal-950 to-stone-950' },
  { id: 'inv-mire-2', name: 'Ведьма топи', archetype: 'Маг', rank: 3, rarity: 'редкая', power: 121, art: 'from-emerald-950 via-teal-950 to-stone-950' },
  { id: 'inv-hunter-1', name: 'Ночной охотник', archetype: 'Стрелок', rank: 4, rarity: 'редкая', power: 145, art: 'from-violet-950 via-indigo-950 to-slate-950' },
  { id: 'inv-hunter-2', name: 'Ночной охотник', archetype: 'Стрелок', rank: 4, rarity: 'редкая', power: 149, art: 'from-violet-950 via-indigo-950 to-slate-950' },
  { id: 'inv-frost-1', name: 'Хранитель льда', archetype: 'Страж', rank: 4, rarity: 'эпическая', power: 170, art: 'from-cyan-950 via-blue-950 to-slate-950' },
  { id: 'inv-iron-1', name: 'Железный оракул', archetype: 'Маг', rank: 5, rarity: 'эпическая', power: 196, art: 'from-amber-950 via-stone-800 to-zinc-950' },
]

export const mockForgeSlots: ForgeSlot[] = [1, 2, 3].map((id) => ({
  id,
  status: 'free',
  finishAt: null,
  result: null,
}))

export const mockForgeMergeDurationSeconds = 90
