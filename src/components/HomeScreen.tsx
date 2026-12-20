import type { HomeMockData, GameTab } from '../types/game'
import { AlbumCard, SeasonPassCard } from './ProgressCards'
import { EventBanner } from './EventBanner'
import { FreeChestCard } from './FreeChestCard'
import { LoginRewards } from './LoginRewards'
import { QuickActionCards } from './QuickActionCards'
import { TasksCard } from './TasksCard'

interface HomeScreenProps {
  data: HomeMockData
  claimedDays: number[]
  onClaimReward: (day: number) => void
  onNavigate: (tab: GameTab) => void
  onShowTasks: () => void
}

export function HomeScreen({ data, claimedDays, onClaimReward, onNavigate, onShowTasks }: HomeScreenProps) {
  return (
    <div className="space-y-2.5 pb-2">
      <EventBanner event={data.event} onNavigate={onNavigate} />
      <FreeChestCard
        countdownSeconds={data.freeChestCountdownSeconds}
        resetAfterSeconds={data.freeChestResetSeconds}
      />
      <SeasonPassCard season={data.seasonPass} />
      <AlbumCard album={data.album} />
      <LoginRewards
        claimedDays={claimedDays}
        currentDay={data.currentLoginDay}
        onClaim={onClaimReward}
        rewards={data.loginRewards}
      />
      <TasksCard onShowTasks={onShowTasks} />
      <QuickActionCards
        casesWaiting={data.casesWaiting}
        forgeFreeSlots={data.forgeFreeSlots}
        onNavigate={onNavigate}
      />
    </div>
  )
}
