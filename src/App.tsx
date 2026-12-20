import { useEffect, useMemo } from 'react'
import { useTonWallet } from '@tonconnect/ui-react'
import { Icon } from './components/Icons'
import { HomeScreen } from './components/HomeScreen'
import { ProfileScreen } from './components/ProfileScreen'
import { Toast } from './components/Toast'
import { TopBar } from './components/TopBar'
import { AuctionScreen } from './components/AuctionScreen'
import { BattleScreen } from './components/BattleScreen'
import { CasesScreen } from './components/CasesScreen'
import { MergeScreen } from './components/MergeScreen'
import { mockAuctionInventory } from './data/mockAuction'
import { mockHome } from './data/mockHome'
import { mapAuctionInventory } from './services/gameApi'
import { useGameStore } from './hooks/useGameStore'
import { useTelegram } from './hooks/useTelegram'
import type { GameTab } from './types/game'

const tabs: { id: GameTab; title: string; icon: 'home' | 'cases' | 'merge' | 'battle' | 'auction' }[] = [
  { id: 'home', title: 'Главная', icon: 'home' },
  { id: 'cases', title: 'Кейсы', icon: 'cases' },
  { id: 'merge', title: 'Слияние', icon: 'merge' },
  { id: 'battle', title: 'Бой', icon: 'battle' },
  { id: 'auction', title: 'Аукцион', icon: 'auction' },
]

export default function App() {
  const { user, initData } = useTelegram()
  const connectedWallet = useTonWallet()
  const {
    state,
    navigate,
    claimLoginReward,
    showToast,
    updateBalance,
    toggleSound,
    openProfileModal,
    closeProfileModal,
    bindEmail,
    openCases,
    startMerge,
    finishMerge,
    claimMerge,
    bindWalletAddress,
    placeBid,
    createAuctionLot,
    buyoutAuctionLot,
    removeAuctionLot,
    recordRaidHit,
  } = useGameStore(initData)
  const name = user?.first_name?.trim() || mockHome.player.name
  const activeTab = state.view === 'profile' ? 'home' : state.view
  const homeData = {
    ...mockHome,
    balanceUsd: state.balanceUsd,
    currentLoginDay: state.loginDay,
    casesWaiting: state.unopenedChests,
    forgeFreeSlots: state.forgeSlots.filter((slot) => slot.status === 'free').length,
  }
  const auctionInventory = useMemo(() => state.backendStatus === 'connected'
    ? mapAuctionInventory(state.inventory)
    : state.backendStatus === 'mock'
      ? mockAuctionInventory
      : [], [state.backendStatus, state.inventory])

  useEffect(() => {
    const address = connectedWallet?.account.address
    if (address && address !== state.walletAddress) void bindWalletAddress(address)
  }, [bindWalletAddress, connectedWallet?.account.address, state.walletAddress])

  return (
    <div className="app-shell mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-3 sm:px-5">
      {state.view !== 'profile' && state.view !== 'auction' && state.view !== 'battle' && state.view !== 'cases' && state.view !== 'merge' && (
        <div className="mb-3">
          <TopBar
            avatarUrl={user?.photo_url || mockHome.player.avatarUrl}
            balanceUsd={state.balanceUsd}
            name={name}
            initData={initData}
            onBalanceUpdate={updateBalance}
            onOpenProfile={() => navigate('profile')}
            title={mockHome.player.title}
            unopenedChests={state.unopenedChests}
            walletAddress={state.walletAddress}
          />
        </div>
      )}

      <div aria-live="polite" className={`mb-2 rounded-lg border px-2.5 py-1.5 text-[8px] leading-4 ${
        state.backendStatus === 'connected'
          ? 'border-emerald-300/10 bg-emerald-300/[0.04] text-emerald-200/75'
          : state.backendStatus === 'connecting'
            ? 'border-amber-200/10 bg-amber-200/[0.04] text-amber-100/70'
            : 'border-violet-200/10 bg-violet-300/[0.035] text-violet-100/60'
      }`}>{state.backendMessage}</div>

      <main className="relative flex-1">
        {state.view === 'profile' ? (
          <ProfileScreen
            avatarUrl={user?.photo_url || mockHome.player.avatarUrl}
            balanceUsd={state.balanceUsd}
            walletAddress={state.walletAddress}
            email={state.email}
            modal={state.profileModal}
            name={name}
            onBack={() => navigate('home')}
            onBindEmail={bindEmail}
            onCloseModal={closeProfileModal}
            onOpenModal={openProfileModal}
            onToast={showToast}
            title={mockHome.player.title}
            onToggleSound={toggleSound}
            soundEnabled={state.soundEnabled}
            telegramUserId={user?.id}
            username={user?.username}
          />
        ) : state.view === 'home' ? (
          <HomeScreen
            data={homeData}
            claimedDays={state.claimedLoginDays}
            onClaimReward={claimLoginReward}
            onNavigate={navigate}
            onShowTasks={() => showToast('Все задания на сегодня выполнены')}
          />
        ) : state.view === 'auction' ? (
          <AuctionScreen
            balanceUsd={state.balanceUsd}
            initialListings={state.auctionListings}
            initialInventory={auctionInventory}
            onBack={() => navigate('home')}
            onPlaceBid={placeBid}
            onCreateLot={createAuctionLot}
            onBuyout={buyoutAuctionLot}
            onRemoveLot={removeAuctionLot}
            onToast={showToast}
          />
        ) : state.view === 'battle' ? (
          <BattleScreen
            onBack={() => navigate('home')}
            onRecordRaidHit={recordRaidHit}
            onToast={showToast}
          />
        ) : state.view === 'cases' ? (
          <CasesScreen
            balanceUsd={state.balanceUsd}
            caseCounts={state.caseCounts}
            inventory={state.inventory}
            onBack={() => navigate('home')}
            onOpenCases={openCases}
            unopenedChests={state.unopenedChests}
          />
        ) : state.view === 'merge' ? (
          <MergeScreen
            balanceUsd={state.balanceUsd}
            forgeSlots={state.forgeSlots}
            inventory={state.inventory}
            onBack={() => navigate('home')}
            onClaimResult={claimMerge}
            onFinishImmediately={finishMerge}
            onStartMerge={startMerge}
            onToast={showToast}
          />
        ) : null}
      </main>

      <nav aria-label="Основная навигация" className="sticky bottom-0 z-10 -mx-4 mt-2 border-t border-white/[0.07] bg-[#100d18]/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur-xl sm:-mx-5">
        <div className="mx-auto flex max-w-md justify-between">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                aria-current={selected ? 'page' : undefined}
                aria-label={tab.title}
                className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[9px] font-semibold transition-colors ${
                  selected ? 'text-amber-200' : 'text-slate-500 hover:text-slate-300'
                }`}
                onClick={() => navigate(tab.id)}
                type="button"
              >
                <Icon name={tab.icon} className={`size-[19px] ${selected ? 'drop-shadow-[0_0_7px_rgba(253,230,138,0.45)]' : ''}`} />
                <span className="truncate">{tab.title}</span>
              </button>
            )
          })}
        </div>
      </nav>
      {state.toast && <Toast message={state.toast} />}
    </div>
  )
}
