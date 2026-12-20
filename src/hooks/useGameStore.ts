import { useCallback, useEffect, useReducer } from 'react'
import { mockHome } from '../data/mockHome'
import { mockCaseCounts, mockForgeSlots, mockPlayerInventory } from '../data/mockCasesAndMerge'
import type { ForgeSlot, PlayerCard } from '../data/mockCasesAndMerge'
import { mockAuctionListings } from '../data/mockAuction'
import type { AuctionCard, AuctionListing } from '../data/mockAuction'
import {
  claimLoginReward as claimRemoteLoginReward,
  buyoutAuctionLot as buyoutRemoteAuctionLot,
  createAuctionLot as createRemoteAuctionLot,
  gameApiConfigured,
  loadPlayerSession,
  mapAuctionLots,
  mapInventory,
  openPlayerCases,
  placeAuctionBid as placeRemoteAuctionBid,
  recordRaidHit as recordRemoteRaidHit,
  removeAuctionLot as removeRemoteAuctionLot,
  saveWalletAddress as saveRemoteWalletAddress,
  saveSoundPreference as saveRemoteSoundPreference,
  spendPlayerBalance,
} from '../services/gameApi'
import type { BackendStatus, GameState, GameView, ProfileModalKey } from '../types/game'

type GameAction =
  | { type: 'navigate'; view: GameView }
  | { type: 'claim-login-reward'; day: number }
  | { type: 'show-toast'; message: string }
  | { type: 'backend-status'; status: BackendStatus; message: string }
  | { type: 'hydrate-profile'; profile: Awaited<ReturnType<typeof loadPlayerSession>>['profile']; inventory: PlayerCard[]; auctionListings: ReturnType<typeof mapAuctionLots> }
  | { type: 'add-auction-listing'; listing: AuctionListing }
  | { type: 'update-auction-bid'; lotId: string; bidAmount: number }
  | { type: 'remove-auction-listing'; lotId: string }
  | { type: 'add-inventory-card'; card: PlayerCard }
  | { type: 'hydrate-case-counts'; counts: Record<string, number> }
  | { type: 'wallet-address'; address: string }
  | { type: 'set-sound'; enabled: boolean }
  | { type: 'sync-balance'; balance: number }
  | { type: 'sync-login-reward'; unopenedChests: number; claimedDays: number[] }
  | { type: 'spend-balance'; amount: number }
  | { type: 'toggle-sound' }
  | { type: 'open-profile-modal'; modal: ProfileModalKey }
  | { type: 'close-profile-modal' }
  | { type: 'bind-email'; email: string }
  | { type: 'open-cases'; caseId: string; amount: number; cost: number; drops: PlayerCard[] }
  | { type: 'open-cases-server'; caseId: string; amount: number; balance: number; unopenedChests: number; caseQuantity: number; drops: PlayerCard[] }
  | { type: 'start-merge'; slotId: number; cardIds: string[]; result: PlayerCard; finishAt: number }
  | { type: 'finish-merge'; slotId: number }
  | { type: 'claim-merge'; slotId: number }
  | { type: 'dismiss-toast' }

const SOUND_STORAGE_KEY = 'kardstart:sound-enabled'

function createInitialState(initData: string): GameState {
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
    backendStatus: initData && gameApiConfigured ? 'connecting' : 'mock',
    backendMessage: initData && gameApiConfigured
      ? 'Подключаем защищённую синхронизацию…'
      : 'Локальный демо-режим · настройте Telegram и Supabase для сохранения прогресса',
    balanceUsd: mockHome.balanceUsd,
    walletAddress: null,
    loginDay: mockHome.currentLoginDay,
    unopenedChests: mockHome.unopenedChests,
    caseCounts: { ...mockCaseCounts },
    inventory: [...mockPlayerInventory],
    auctionListings: mockAuctionListings,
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
    case 'backend-status':
      return {
        ...state,
        backendStatus: action.status,
        backendMessage: action.message,
        ...(action.status === 'connecting' || action.status === 'unavailable' ? { auctionListings: [] } : {}),
      }
    case 'hydrate-profile':
      return {
        ...state,
        balanceUsd: Number(action.profile.balance_usd),
        unopenedChests: action.profile.unopened_chests,
        walletAddress: action.profile.wallet_address,
        loginDay: action.profile.login_day,
        claimedLoginDays: action.profile.claimed_days ?? [],
        soundEnabled: action.profile.sound_enabled,
        inventory: action.inventory,
        auctionListings: action.auctionListings,
        backendStatus: 'connected',
        backendMessage: 'Профиль синхронизирован с Supabase',
      }
    case 'add-auction-listing':
      return { ...state, auctionListings: [action.listing, ...state.auctionListings] }
    case 'update-auction-bid':
      return {
        ...state,
        auctionListings: state.auctionListings.map((lot) => lot.id === action.lotId
          ? { ...lot, currentBid: action.bidAmount, leader: mockHome.player.name }
          : lot),
      }
    case 'remove-auction-listing':
      return { ...state, auctionListings: state.auctionListings.filter((lot) => lot.id !== action.lotId) }
    case 'add-inventory-card':
      return state.inventory.some((card) => card.id === action.card.id)
        ? state
        : { ...state, inventory: [action.card, ...state.inventory] }
    case 'hydrate-case-counts':
      return { ...state, caseCounts: action.counts }
    case 'wallet-address':
      return { ...state, walletAddress: action.address }
    case 'set-sound':
      return { ...state, soundEnabled: action.enabled }
    case 'sync-balance':
      return { ...state, balanceUsd: action.balance }
    case 'sync-login-reward':
      return {
        ...state,
        unopenedChests: action.unopenedChests,
        claimedLoginDays: action.claimedDays,
        toast: 'Награда получена! +1 сундук',
      }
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
    case 'open-cases-server':
      return {
        ...state,
        balanceUsd: action.balance,
        unopenedChests: action.unopenedChests,
        caseCounts: action.caseId === 'free'
          ? state.caseCounts
          : { ...state.caseCounts, [action.caseId]: action.caseQuantity },
        inventory: [...action.drops, ...state.inventory],
        toast: `Открыто кейсов: ${action.amount}`,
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

export function useGameStore(initData = '') {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => createInitialState(initData))

  useEffect(() => {
    if (!initData || !gameApiConfigured) return
    let active = true
    dispatch({ type: 'backend-status', status: 'connecting', message: 'Подключаем защищённую синхронизацию…' })
    void loadPlayerSession(initData)
      .then((session) => {
        if (!active) return
        dispatch({
          type: 'hydrate-profile',
          profile: session.profile,
          inventory: mapInventory(session.cards),
          auctionListings: mapAuctionLots(session.auctionLots, session.profile.tg_id),
        })
        dispatch({
          type: 'hydrate-case-counts',
          counts: Object.fromEntries(session.caseCounts.map((entry) => [entry.case_id, entry.quantity])),
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        console.error('Could not synchronize the player profile.', error)
        dispatch({
          type: 'backend-status',
          status: 'unavailable',
          message: 'Серверная синхронизация недоступна · игровые операции отключены',
        })
      })
    return () => { active = false }
  }, [initData])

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
  const showToast = useCallback((message: string) => {
    dispatch({ type: 'show-toast', message })
  }, [])
  const updateBalance = useCallback((balance: number) => {
    if (Number.isFinite(balance) && balance >= 0) dispatch({ type: 'sync-balance', balance })
  }, [])
  const claimLoginReward = useCallback(async (day: number) => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') {
      showToast('Синхронизация недоступна. Попробуй позже.')
      return
    }
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await claimRemoteLoginReward(initData, day)
        dispatch({
          type: 'sync-login-reward',
          unopenedChests: result.unopened_chests,
          claimedDays: result.claimed_days,
        })
      } catch (error) {
        console.error('Could not claim the login reward.', error)
        dispatch({ type: 'backend-status', status: 'unavailable', message: 'Серверная синхронизация недоступна · игровые операции отключены' })
        showToast('Не удалось получить награду. Попробуй позже.')
      }
      return
    }
    dispatch({ type: 'claim-login-reward', day })
  }, [initData, showToast, state.backendStatus])
  const spendBalance = useCallback(async (amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0 || state.balanceUsd < amount) {
      showToast('Недостаточно средств')
      return false
    }
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') {
      showToast('Серверная синхронизация недоступна')
      return false
    }
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await spendPlayerBalance(initData, amount)
        dispatch({ type: 'sync-balance', balance: result.balanceUsd })
        return true
      } catch (error) {
        console.error('Could not spend the player balance.', error)
        dispatch({ type: 'backend-status', status: 'unavailable', message: 'Серверная синхронизация недоступна · игровые операции отключены' })
        showToast('Платёж не прошёл. Попробуй позже.')
        return false
      }
    }
    dispatch({ type: 'spend-balance', amount })
    return true
  }, [initData, showToast, state.backendStatus, state.balanceUsd])
  const bindWalletAddress = useCallback(async (address: string) => {
    if (!address || address === state.walletAddress) return
    if (state.backendStatus === 'connecting') return
    if (state.backendStatus === 'unavailable') {
      showToast('Не удалось сохранить TON-кошелёк на сервере')
      return
    }
    if (state.backendStatus === 'connected' && initData) {
      try {
        await saveRemoteWalletAddress(initData, address)
      } catch (error) {
        console.error('Could not save the TON wallet address.', error)
        dispatch({ type: 'backend-status', status: 'unavailable', message: 'Серверная синхронизация недоступна · игровые операции отключены' })
        showToast('Не удалось сохранить TON-кошелёк')
        return
      }
    }
    dispatch({ type: 'wallet-address', address })
  }, [initData, showToast, state.backendStatus, state.walletAddress])
  const toggleSound = useCallback(async () => {
    const enabled = !state.soundEnabled
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') {
      showToast('Синхронизация настроек недоступна')
      return
    }
    if (state.backendStatus === 'connected' && initData) {
      try {
        await saveRemoteSoundPreference(initData, enabled)
        dispatch({ type: 'set-sound', enabled })
      } catch (error) {
        console.error('Could not save the sound preference to the server.', error)
        dispatch({ type: 'backend-status', status: 'unavailable', message: 'Серверная синхронизация недоступна · игровые операции отключены' })
        showToast('Не удалось сохранить настройку звука')
      }
      return
    }
    dispatch({ type: 'toggle-sound' })
  }, [initData, showToast, state.backendStatus, state.soundEnabled])
  const openProfileModal = useCallback((modal: ProfileModalKey) => {
    dispatch({ type: 'open-profile-modal', modal })
  }, [])
  const closeProfileModal = useCallback(() => dispatch({ type: 'close-profile-modal' }), [])
  const bindEmail = useCallback((email: string) => dispatch({ type: 'bind-email', email }), [])
  const openCases = useCallback(async (caseId: string, amount: number, drops: PlayerCard[], cost: number) => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') {
      showToast('Серверная синхронизация недоступна')
      return false
    }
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
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await openPlayerCases(initData, caseId, amount)
        dispatch({
          type: 'open-cases-server',
          caseId,
          amount,
          balance: Number(result.balance_usd),
          unopenedChests: result.unopened_chests,
          caseQuantity: result.case_quantity,
          drops: mapInventory(result.cards),
        })
        return true
      } catch (error) {
        console.error('Could not open cases on the server.', error)
        showToast('Не удалось открыть кейс. Проверь баланс и попробуй снова.')
        return false
      }
    }
    if (cost > 0) {
      const spendResult = await spendBalance(cost)
      if (!spendResult) return false
    }
    dispatch({ type: 'open-cases', caseId, amount, drops, cost: 0 })
    return true
  }, [showToast, spendBalance, state.backendStatus, state.balanceUsd, state.caseCounts, state.unopenedChests])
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
  const placeBid = useCallback(async (lotId: string, bidAmount: number) => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') return false
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await placeRemoteAuctionBid(initData, lotId, bidAmount)
        dispatch({ type: 'sync-balance', balance: Number(result.balance_usd) })
        dispatch({ type: 'update-auction-bid', lotId, bidAmount: Number(result.current_bid) })
      } catch (error) {
        console.error('Could not place an auction bid.', error)
        showToast('Ставка не прошла')
        return false
      }
    }
    return true
  }, [initData, showToast, state.backendStatus])
  const createAuctionLot = useCallback(async (
    card: AuctionCard,
    startPrice: number,
    buyoutPrice: number | null,
  ): Promise<AuctionListing | null> => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') {
      showToast('Серверная синхронизация недоступна')
      return null
    }

    let id = `player-lot-${Date.now()}`
    let endsAt = new Date(Date.now() + 24 * 60 * 60 * 1_000).toISOString()
    let cardId = card.id
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await createRemoteAuctionLot(initData, card.id, startPrice, buyoutPrice)
        id = result.id
        endsAt = result.ends_at
        cardId = result.card_id
      } catch (error) {
        console.error('Could not create an auction lot.', error)
        showToast('Не удалось выставить карту на аукцион')
        return null
      }
    }

    const listing: AuctionListing = {
      ...card,
      id,
      cardId,
      seller: mockHome.player.name,
      currentBid: startPrice,
      buyout: buyoutPrice,
      leader: 'Без лидера',
      endsInSeconds: Math.max(0, Math.ceil((Date.parse(endsAt) - Date.now()) / 1_000)),
      isMine: true,
    }
    dispatch({ type: 'add-auction-listing', listing })
    return listing
  }, [initData, showToast, state.backendStatus])
  const buyoutAuctionLot = useCallback(async (lotId: string, amount: number) => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') return false
    if (state.backendStatus === 'connected' && initData) {
      try {
        const result = await buyoutRemoteAuctionLot(initData, lotId)
        dispatch({ type: 'sync-balance', balance: Number(result.balance_usd) })
        const card = mapInventory([result.card])[0]
        if (card) dispatch({ type: 'add-inventory-card', card })
        dispatch({ type: 'remove-auction-listing', lotId })
        return true
      } catch (error) {
        console.error('Could not buy out the auction lot.', error)
        showToast('Не удалось выкупить лот')
        return false
      }
    }
    const spent = await spendBalance(amount)
    if (spent) dispatch({ type: 'remove-auction-listing', lotId })
    return spent
  }, [initData, showToast, spendBalance, state.backendStatus])
  const removeAuctionLot = useCallback(async (lotId: string) => {
    if (state.backendStatus === 'connecting' || state.backendStatus === 'unavailable') return false
    if (state.backendStatus === 'connected' && initData) {
      try {
        await removeRemoteAuctionLot(initData, lotId)
        dispatch({ type: 'remove-auction-listing', lotId })
        return true
      } catch (error) {
        console.error('Could not remove the auction lot.', error)
        showToast('Не удалось снять лот')
        return false
      }
    }
    dispatch({ type: 'remove-auction-listing', lotId })
    return true
  }, [initData, showToast, state.backendStatus])
  const recordRaidHit = useCallback(async () => {
    if (state.backendStatus === 'mock') return null
    if (state.backendStatus !== 'connected' || !initData) throw new Error('Raid is unavailable while the server is disconnected.')
    return recordRemoteRaidHit(initData)
  }, [initData, state.backendStatus])

  return {
    state,
    navigate,
    claimLoginReward,
    showToast,
    updateBalance,
    spendBalance,
    bindWalletAddress,
    toggleSound,
    openProfileModal,
    closeProfileModal,
    bindEmail,
    openCases,
    startMerge,
    finishMerge,
    claimMerge,
    placeBid,
    createAuctionLot,
    buyoutAuctionLot,
    removeAuctionLot,
    recordRaidHit,
  }
}
