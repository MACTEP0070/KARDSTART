import { useCallback, useEffect, useReducer } from 'react'
import { mockHome } from '../data/mockHome'
import { mockCaseCounts, mockForgeSlots, mockPlayerInventory } from '../data/mockCasesAndMerge'
import type { ForgeSlot, PlayerCard } from '../data/mockCasesAndMerge'
import type { GameState, GameView, ProfileModalKey } from '../types/game'

type GameAction =
  | { type: 'navigate'; view: GameView }
  | { type: 'claim-login-reward'; day: number }
  | { type: 'show-toast'; message: string }
  | { type: 'spend-balance'; amount: number }
  | { type: 'toggle-sound' }
  | { type: 'open-profile-modal'; modal: ProfileModalKey }
  | { type: 'close-profile-modal' }
  | { type: 'bind-email'; email: string }
  | { type: 'open-cases'; caseId: string; amount: number; cost: number; drops: PlayerCard[] }
  | { type: 'start-merge'; slotId: number; cardIds: string[]; result: PlayerCard; finishAt: number }
  | { type: 'finish-merge'; slotId: number }
  | { type: 'claim-merge'; slotId: number }
  | { type: 'dismiss-toast' }

const SOUND_STORAGE_KEY = 'kardstart:sound-enabled'

function createInitialState(): GameState {
  let soundEnabled = true
  if (typeof window !== 'undefined') {
    try {
      soundEnabled = window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'false'
    } catch (error) {
      console.warn('Could not read the saved sound preference.', error)
    }
  }

  return {
    view: 'home',
    balanceUsd: mockHome.balanceUsd,
    unopenedChests: mockHome.unopenedChests,
    caseCounts: { ...mockCaseCounts },
    inventory: [...mockPlayerInventory],
    forgeSlots: mockForgeSlots.map((slot) => ({ ...slot })),
    claimedLoginDays: [...mockHome.claimedLoginDays],
    toast: null,
    soundEnabled,
    email: null,
    profileModal: null,
  }
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'navigate':
      return { ...state, view: action.view }
    case 'claim-login-reward':
      if (
        action.day !== mockHome.currentLoginDay
        || state.claimedLoginDays.includes(action.day)
      ) {
        return state
      }

      return {
        ...state,
        unopenedChests: state.unopenedChests + 1,
        claimedLoginDays: [...state.claimedLoginDays, action.day],
        toast: 'Награда получена! +1 сундук',
      }
    case 'show-toast':
      return { ...state, toast: action.message }
    case 'spend-balance':
      if (!Number.isFinite(action.amount) || action.amount <= 0 || state.balanceUsd < action.amount) return state
      return { ...state, balanceUsd: Number((state.balanceUsd - action.amount).toFixed(2)) }
    case 'toggle-sound':
      return { ...state, soundEnabled: !state.soundEnabled }
    case 'open-profile-modal':
      return { ...state, profileModal: action.modal }
    case 'close-profile-modal':
      return { ...state, profileModal: null }
    case 'bind-email':
      return {
        ...state,
        email: action.email,
        profileModal: null,
        toast: 'Email успешно привязан',
      }
    case 'open-cases': {
      if (
        action.amount < 1
        || action.drops.length !== action.amount
        || state.balanceUsd < action.cost
        || (action.caseId === 'free'
          ? state.unopenedChests < action.amount
          : (state.caseCounts[action.caseId] ?? 0) < action.amount)
      ) {
        return state
      }

      return {
        ...state,
        balanceUsd: Number((state.balanceUsd - action.cost).toFixed(2)),
        unopenedChests: action.caseId === 'free' ? state.unopenedChests - action.amount : state.unopenedChests,
        caseCounts: action.caseId === 'free'
          ? state.caseCounts
          : { ...state.caseCounts, [action.caseId]: state.caseCounts[action.caseId] - action.amount },
        inventory: [...action.drops, ...state.inventory],
        toast: `Открыто кейсов: ${action.amount}`,
      }
    }
    case 'start-merge': {
      const slot = state.forgeSlots.find((item) => item.id === action.slotId)
      const selectedIds = new Set(action.cardIds)
      const selectedCards = state.inventory.filter((card) => selectedIds.has(card.id))
      const sameRank = selectedCards.every((card) => card.rank === selectedCards[0]?.rank)
      if (
        !slot
        || slot.status !== 'free'
        || action.cardIds.length < 2
        || action.cardIds.length > 4
        || selectedIds.size !== action.cardIds.length
        || selectedCards.length !== action.cardIds.length
        || !sameRank
      ) {
        return state
      }

      const forgeSlot: ForgeSlot = {
        ...slot,
        status: 'crafting',
        finishAt: action.finishAt,
        result: action.result,
      }
      return {
        ...state,
        inventory: state.inventory.filter((card) => !selectedIds.has(card.id)),
        forgeSlots: state.forgeSlots.map((item) => item.id === action.slotId ? forgeSlot : item),
        toast: 'Слияние началось в кузнице',
      }
    }
    case 'finish-merge':
      return {
        ...state,
        forgeSlots: state.forgeSlots.map((slot) => slot.id === action.slotId && slot.status === 'crafting'
          ? { ...slot, status: 'ready' }
          : slot),
      }
    case 'claim-merge': {
      const slot = state.forgeSlots.find((item) => item.id === action.slotId)
      if (!slot || slot.status !== 'ready' || !slot.result) return state
      return {
        ...state,
        inventory: [slot.result, ...state.inventory],
        forgeSlots: state.forgeSlots.map((item) => item.id === action.slotId
          ? { ...item, status: 'free', finishAt: null, result: null }
          : item),
        toast: `${slot.result.name} добавлен в коллекцию`,
      }
    }
    case 'dismiss-toast':
      return { ...state, toast: null }
  }
}

export function useGameStore() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState)

  useEffect(() => {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(state.soundEnabled))
    } catch (error) {
      console.warn('Could not save the sound preference.', error)
    }
  }, [state.soundEnabled])

  useEffect(() => {
    if (!state.toast) return

    const timeoutId = window.setTimeout(() => dispatch({ type: 'dismiss-toast' }), 2_400)
    return () => window.clearTimeout(timeoutId)
  }, [state.toast])

  const navigate = useCallback((view: GameView) => dispatch({ type: 'navigate', view }), [])
  const claimLoginReward = useCallback((day: number) => {
    dispatch({ type: 'claim-login-reward', day })
  }, [])
  const showToast = useCallback((message: string) => {
    dispatch({ type: 'show-toast', message })
  }, [])
  const spendBalance = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0 || state.balanceUsd < amount) {
      showToast('Недостаточно средств')
      return false
    }
    dispatch({ type: 'spend-balance', amount })
    return true
  }, [showToast, state.balanceUsd])
  const toggleSound = useCallback(() => dispatch({ type: 'toggle-sound' }), [])
  const openProfileModal = useCallback((modal: ProfileModalKey) => {
    dispatch({ type: 'open-profile-modal', modal })
  }, [])
  const closeProfileModal = useCallback(() => dispatch({ type: 'close-profile-modal' }), [])
  const bindEmail = useCallback((email: string) => dispatch({ type: 'bind-email', email }), [])
  const openCases = useCallback((caseId: string, amount: number, drops: PlayerCard[], cost: number) => {
    const available = caseId === 'free'
      ? state.unopenedChests
      : state.caseCounts[caseId] ?? 0
    if (available < amount) {
      showToast('Недостаточно кейсов этого типа')
      return false
    }
    if (state.balanceUsd < cost) {
      showToast('Недостаточно средств')
      return false
    }
    dispatch({ type: 'open-cases', caseId, amount, drops, cost })
    return true
  }, [showToast, state.balanceUsd, state.caseCounts, state.unopenedChests])
  const startMerge = useCallback((slotId: number, cardIds: string[], result: PlayerCard, durationSeconds: number) => {
    const slot = state.forgeSlots.find((item) => item.id === slotId)
    if (!slot || slot.status !== 'free') {
      showToast('Нет свободного слота кузницы')
      return false
    }
    const selectedIds = new Set(cardIds)
    const selectedCards = state.inventory.filter((card) => selectedIds.has(card.id))
    if (cardIds.length < 2 || cardIds.length > 4 || selectedIds.size !== cardIds.length || selectedCards.length !== cardIds.length) {
      showToast('Выбери от 2 до 4 карт')
      return false
    }
    if (!selectedCards.every((card) => card.rank === selectedCards[0].rank)) {
      showToast('Для слияния нужны карты одного ранга')
      return false
    }
    dispatch({ type: 'start-merge', slotId, cardIds, result, finishAt: Date.now() + durationSeconds * 1_000 })
    return true
  }, [showToast, state.forgeSlots, state.inventory])
  const finishMerge = useCallback((slotId: number) => dispatch({ type: 'finish-merge', slotId }), [])
  const claimMerge = useCallback((slotId: number) => dispatch({ type: 'claim-merge', slotId }), [])

  return {
    state,
    navigate,
    claimLoginReward,
    showToast,
    spendBalance,
    toggleSound,
    openProfileModal,
    closeProfileModal,
    bindEmail,
    openCases,
    startMerge,
    finishMerge,
    claimMerge,
  }
}
