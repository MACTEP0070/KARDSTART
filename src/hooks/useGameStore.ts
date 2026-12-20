import { useCallback, useEffect, useReducer } from 'react'
import { mockHome } from '../data/mockHome'
import type { GameState, GameView, ProfileModalKey } from '../types/game'

type GameAction =
  | { type: 'navigate'; view: GameView }
  | { type: 'claim-login-reward'; day: number }
  | { type: 'show-toast'; message: string }
  | { type: 'toggle-sound' }
  | { type: 'open-profile-modal'; modal: ProfileModalKey }
  | { type: 'close-profile-modal' }
  | { type: 'bind-email'; email: string }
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
    unopenedChests: mockHome.unopenedChests,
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
  const toggleSound = useCallback(() => dispatch({ type: 'toggle-sound' }), [])
  const openProfileModal = useCallback((modal: ProfileModalKey) => {
    dispatch({ type: 'open-profile-modal', modal })
  }, [])
  const closeProfileModal = useCallback(() => dispatch({ type: 'close-profile-modal' }), [])
  const bindEmail = useCallback((email: string) => dispatch({ type: 'bind-email', email }), [])

  return {
    state,
    navigate,
    claimLoginReward,
    showToast,
    toggleSound,
    openProfileModal,
    closeProfileModal,
    bindEmail,
  }
}
