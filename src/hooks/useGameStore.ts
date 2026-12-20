import { useCallback, useEffect, useReducer } from 'react'
import { mockHome } from '../data/mockHome'
import type { GameState, GameView } from '../types/game'

type GameAction =
  | { type: 'navigate'; view: GameView }
  | { type: 'claim-login-reward'; day: number }
  | { type: 'show-toast'; message: string }
  | { type: 'dismiss-toast' }

const initialState: GameState = {
  view: 'home',
  unopenedChests: mockHome.unopenedChests,
  claimedLoginDays: [...mockHome.claimedLoginDays],
  toast: null,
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
    case 'dismiss-toast':
      return { ...state, toast: null }
  }
}

export function useGameStore() {
  const [state, dispatch] = useReducer(gameReducer, initialState)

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

  return { state, navigate, claimLoginReward, showToast }
}
