import { Icon } from './components/Icons'
import { PlaceholderTab } from './components/PlaceholderTab'
import { HomeScreen } from './components/HomeScreen'
import { ProfileScreen } from './components/ProfileScreen'
import { Toast } from './components/Toast'
import { TopBar } from './components/TopBar'
import { AuctionScreen } from './components/AuctionScreen'
import { BattleScreen } from './components/BattleScreen'
import { mockHome } from './data/mockHome'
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

const placeholderContent = {
  cases: { title: 'Кейсы', icon: 'cases', description: 'Открывай таинственные кейсы и находи редкие карты для своей коллекции.' },
  merge: { title: 'Слияние', icon: 'merge', description: 'Объединяй одинаковые карты, чтобы открыть более сильные и редкие версии.' },
  battle: { title: 'Арена боя', icon: 'battle', description: 'Собери команду героев и проверь свою стратегию в бою с другими игроками.' },
  auction: { title: 'Аукцион', icon: 'auction', description: 'Выставляй карты на торги и находи новые сокровища для своей коллекции.' },
} as const

export default function App() {
  const { user } = useTelegram()
  const {
    state,
    navigate,
    claimLoginReward,
    showToast,
    toggleSound,
    openProfileModal,
    closeProfileModal,
    bindEmail,
  } = useGameStore()
  const name = user?.first_name?.trim() || mockHome.player.name
  const activeTab = state.view === 'profile' ? 'home' : state.view

  return (
    <div className="app-shell mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-3 sm:px-5">
      {state.view !== 'profile' && state.view !== 'auction' && state.view !== 'battle' && (
        <div className="mb-3">
          <TopBar
            avatarUrl={user?.photo_url || mockHome.player.avatarUrl}
            balanceUsd={mockHome.balanceUsd}
            name={name}
            onOpenProfile={() => navigate('profile')}
            title={mockHome.player.title}
            unopenedChests={state.unopenedChests}
          />
        </div>
      )}

      <main className="relative flex-1">
        {state.view === 'profile' ? (
          <ProfileScreen
            avatarUrl={user?.photo_url || mockHome.player.avatarUrl}
            balanceUsd={mockHome.balanceUsd}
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
            data={mockHome}
            claimedDays={state.claimedLoginDays}
            onClaimReward={claimLoginReward}
            onNavigate={navigate}
            onShowTasks={() => showToast('Все задания на сегодня выполнены')}
          />
        ) : state.view === 'auction' ? (
          <AuctionScreen
            balanceUsd={mockHome.balanceUsd}
            onBack={() => navigate('home')}
            onToast={showToast}
          />
        ) : state.view === 'battle' ? (
          <BattleScreen
            onBack={() => navigate('home')}
            onToast={showToast}
          />
        ) : (
          <PlaceholderTab {...placeholderContent[state.view]} />
        )}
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
