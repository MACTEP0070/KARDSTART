import { useEffect, useMemo, useState } from 'react'
import { mockBattle, mockBattleHeroes, mockCampaignStages, mockExpeditionLocations, mockRaidLeaders, mockRaidLog } from '../data/mockBattle'
import type { BattleHero, BattleMode, ExpeditionLocation, RaidLogEntry } from '../data/mockBattle'
import type { RaidHitResult } from '../services/gameApi'
import { useCountdown } from '../hooks/useCountdown'
import { Icon } from './Icons'

type BattlePage = 'main' | 'raid' | 'expedition'
type RaidTab = 'raid' | 'rating' | 'log'
type BattleContext = 'campaign' | 'arena' | 'expedition'
type BattleResult = 'running' | 'won' | 'lost' | null

interface BattleScreenProps {
  onBack: () => void
  onRecordRaidHit: () => Promise<RaidHitResult | null>
  onToast: (message: string) => void
}

const modes: { id: BattleMode; title: string }[] = [
  { id: 'arena', title: 'АРЕНА' },
  { id: 'raid', title: 'РЕЙД' },
  { id: 'campaign', title: 'КАМПАНИЯ' },
]

const modeDescriptions: Record<BattleMode, string> = {
  arena: 'Испытай отряд в поединке с чемпионами.',
  raid: 'Объедини силы и сокруши железного титана.',
  campaign: 'Пробивай путь через земли, захваченные тьмой.',
}

function formatCompact(value: number) {
  return value >= 1_000_000
    ? `${(value / 1_000_000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}M`
    : value.toLocaleString('ru-RU')
}

function Stars({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <span aria-label={`${value} из ${max} звёзд`} className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, index) => (
        <Icon className={`size-3 ${index < value ? 'fill-amber-300 text-amber-200' : 'text-slate-700'}`} key={index} name="sparkle" />
      ))}
    </span>
  )
}

function HeroCard({ hero, raid = false }: { hero: BattleHero; raid?: boolean }) {
  return (
    <div className="w-[66px] shrink-0 text-center">
      <div className={`relative mx-auto flex h-[68px] w-[60px] items-center justify-center overflow-hidden rounded-xl border border-amber-200/20 bg-gradient-to-br ${hero.art}`}>
        <div className="absolute inset-1 rounded-lg border border-white/10" />
        <span className="font-display text-[18px] font-black text-white/75 drop-shadow">{hero.name.slice(0, 1)}</span>
        <span className="absolute left-1 top-1 rounded bg-black/45 px-1 text-[8px] font-extrabold text-amber-100">{hero.rank}</span>
        <span className="absolute bottom-1 right-1 rounded bg-black/50 px-1 text-[8px] font-bold text-white">УР. {hero.level}</span>
      </div>
      <p className="mt-1 truncate text-[9px] font-bold text-slate-200">{hero.name}</p>
      {raid ? (
        <div aria-label={`Здоровье ${hero.hpPercent}%`} className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-emerald-400" style={{ width: `${hero.hpPercent}%` }} />
        </div>
      ) : (
        <p className="text-[9px] font-extrabold text-amber-200">СИЛА {hero.power}</p>
      )}
    </div>
  )
}

function TeamStrip({ heroes, raid = false }: { heroes: BattleHero[]; raid?: boolean }) {
  return (
    <div aria-label="Отряд из пяти героев" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {heroes.map((hero) => <HeroCard hero={hero} key={hero.id} raid={raid} />)}
    </div>
  )
}

function SectionTitle({ children, trailing }: { children: string; trailing?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-slate-300">{children}</h2>
      {trailing}
    </div>
  )
}

export function BattleScreen({ onBack, onRecordRaidHit, onToast }: BattleScreenProps) {
  const [mode, setMode] = useState<BattleMode>('campaign')
  const [page, setPage] = useState<BattlePage>('main')
  const [raidTab, setRaidTab] = useState<RaidTab>('raid')
  const [stageId, setStageId] = useState(1)
  const [team, setTeam] = useState(mockBattleHeroes.slice(0, 5).map((hero) => hero.id))
  const [draftTeam, setDraftTeam] = useState(team)
  const [replaceSlot, setReplaceSlot] = useState<number | null>(null)
  const [showTeamModal, setShowTeamModal] = useState(false)
  const [battleContext, setBattleContext] = useState<BattleContext | null>(null)
  const [battleResult, setBattleResult] = useState<BattleResult>(null)
  const [stageStars, setStageStars] = useState<Record<number, number>>({})
  const [raidHits, setRaidHits] = useState(0)
  const [raidHp, setRaidHp] = useState(mockBattle.raid.hp)
  const [raidLog, setRaidLog] = useState<RaidLogEntry[]>(mockRaidLog)
  const [bandReady, setBandReady] = useState(false)
  const [energy, setEnergy] = useState(mockBattle.excursion.energy)
  const [locations, setLocations] = useState(mockExpeditionLocations)
  const [locationId, setLocationId] = useState(1)
  const [showExpeditionHelp, setShowExpeditionHelp] = useState(false)

  const heroes = useMemo(() => team.map((id) => mockBattleHeroes.find((hero) => hero.id === id)).filter((hero): hero is BattleHero => Boolean(hero)), [team])
  const draftHeroes = useMemo(() => draftTeam.map((id) => mockBattleHeroes.find((hero) => hero.id === id)).filter((hero): hero is BattleHero => Boolean(hero)), [draftTeam])
  const teamPower = heroes.reduce((total, hero) => total + hero.power, 0)
  const stage = mockCampaignStages.find((item) => item.id === stageId) ?? mockCampaignStages[0]
  const enemyPower = stage.enemies.reduce((total, enemy) => total + enemy.power, 0)
  const raidPercent = (raidHp / mockBattle.raid.maxHp) * 100
  const raidWeek = useCountdown(mockBattle.raid.weeklySeconds)
  const attackRecovery = useCountdown(mockBattle.raid.hitRecoverySeconds)
  const energyRecovery = useCountdown(mockBattle.excursion.energyRecoverySeconds)
  const selectedLocation = locations.find((location) => location.id === locationId) ?? locations[0]

  const bannerSubtitle = page === 'expedition'
    ? 'Исследуй забытые земли и собирай звёзды.'
    : modeDescriptions[mode]

  useEffect(() => {
    if (!battleResult || battleResult !== 'running' || !battleContext) return

    const timerId = window.setTimeout(() => {
      const targetPower = battleContext === 'campaign'
        ? enemyPower
        : battleContext === 'arena'
          ? mockBattle.arenaOpponent.power
          : selectedLocation.recommendedPower
      const result = teamPower >= targetPower ? 'won' : 'lost'
      setBattleResult(result)

      if (result === 'won' && battleContext === 'campaign') {
        setStageStars((current) => ({ ...current, [stageId]: Math.max(current[stageId] ?? 0, 3) }))
      }

      if (battleContext === 'expedition') {
        setLocations((current) => current.map((location) => {
          if (location.id === selectedLocation.id && result === 'won') {
            return { ...location, stars: Math.min(location.maxStars, location.stars + 1) }
          }
          if (location.id === selectedLocation.id + 1 && result === 'won') {
            return { ...location, unlocked: true }
          }
          return location
        }))
      }
    }, 850)

    return () => window.clearTimeout(timerId)
  }, [battleContext, battleResult, enemyPower, selectedLocation, stageId, teamPower])

  function startBattle(context: BattleContext) {
    if (context === 'expedition') {
      if (energy <= 0) {
        onToast('Недостаточно энергии для вылазки')
        return
      }
      if (!selectedLocation.unlocked) {
        onToast('Эта локация пока закрыта')
        return
      }
      setEnergy((current) => current - 1)
    }
    setBattleContext(context)
    setBattleResult('running')
  }

  function closeBattleResult() {
    setBattleResult(null)
    setBattleContext(null)
  }

  async function hitRaidBoss() {
    if (raidHits >= mockBattle.raid.hitsPerWeek) {
      onToast('Все удары на эту неделю потрачены')
      return
    }
    let remoteResult: RaidHitResult | null
    try {
      remoteResult = await onRecordRaidHit()
    } catch (error) {
      console.error('Could not register raid hit.', error)
      onToast('Не удалось ударить босса. Попробуй позже.')
      return
    }
    const damage = remoteResult?.damage ?? mockBattle.raid.playerDamage * (bandReady ? 2 : 1)
    setRaidHits((current) => current + 1)
    setRaidHp(remoteResult
      ? remoteResult.hp_current
      : (current) => Math.max(0, current - damage))
    setRaidLog((current) => [
      { player: 'ХАРОН.', title: bandReady ? 'Удар банды ×2' : 'Удар отряда', damage: damage.toLocaleString('ru-RU'), time: 'только что' },
      ...current,
    ])
    onToast(`Нанесено ${damage.toLocaleString('ru-RU')} урона`)
  }

  function openTeamEditor() {
    setDraftTeam(team)
    setReplaceSlot(0)
    setShowTeamModal(true)
  }

  function swapHero(slot: number, heroId: string) {
    setDraftTeam((current) => current.map((id, index) => index === slot ? heroId : id))
  }

  function moveHero(index: number, direction: -1 | 1) {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= draftTeam.length) return
    setDraftTeam((current) => {
      const copy = [...current]
      ;[copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]]
      return copy
    })
  }

  function enterRaid() {
    setMode('raid')
    setPage('raid')
    setRaidTab('raid')
  }

  function goBack() {
    if (page !== 'main') {
      setPage('main')
      return
    }
    onBack()
  }

  return (
    <section className="-mx-1 space-y-3 pb-3">
      <header className="flex items-center gap-2">
        <button aria-label={page === 'main' ? 'Назад на главную' : 'Назад к режимам боя'} className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-amber-100 transition hover:bg-white/[0.08]" onClick={goBack} type="button">
          <Icon className="size-5" name="back" />
        </button>
        <h1 className="min-w-0 flex-1 font-display text-[18px] font-black tracking-[0.12em] text-white">БОЙ</h1>
        <div aria-label={`Сила отряда ${teamPower}`} className="shrink-0 rounded-xl border border-amber-200/20 bg-amber-200/[0.08] px-2.5 py-2 text-[9px] font-extrabold tracking-wide text-amber-100">СИЛА {teamPower}</div>
      </header>

      <div className="flex items-center gap-3 overflow-hidden rounded-2xl border border-violet-200/10 bg-gradient-to-r from-[#282035] to-[#191522] p-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-amber-200/30 bg-gradient-to-br from-amber-300/30 via-red-500/20 to-violet-800/50 font-display text-sm font-black text-amber-100 shadow-[0_0_22px_rgba(245,158,11,0.15)]">К</div>
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-200/70">{mockBattle.championTitle}</p>
          <p className="mt-0.5 truncate text-[10px] italic text-slate-400">«{bannerSubtitle}»</p>
        </div>
        <Icon className="ml-auto size-5 shrink-0 text-amber-200/40" name="battle" />
      </div>

      {page === 'main' && (
        <>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-black/20 p-1">
            {modes.map((item) => (
              <button aria-pressed={mode === item.id} className={`rounded-lg px-1 py-2.5 text-[9px] font-extrabold tracking-wide transition ${mode === item.id ? 'bg-white/[0.09] text-amber-100' : 'text-slate-500 hover:text-slate-300'}`} key={item.id} onClick={() => setMode(item.id)} type="button">{item.title}</button>
            ))}
          </div>
          <button className="flex w-full items-center justify-between rounded-xl border border-violet-200/15 bg-gradient-to-r from-violet-400/[0.11] to-violet-900/[0.08] px-3 py-2.5 text-left transition hover:border-violet-200/25" onClick={() => setPage('expedition')} type="button">
            <span className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-lg bg-violet-300/10 text-violet-200"><Icon className="size-4" name="map" /></span><span className="text-[10px] font-extrabold tracking-[0.13em] text-violet-100">ВЫЛАЗКА</span></span>
            <span className="flex items-center gap-1 text-[9px] font-bold text-violet-200/70">Открыть <Icon className="size-3.5" name="chevron" /></span>
          </button>
        </>
      )}

      <div className="flex items-center gap-3 rounded-xl border border-amber-200/10 bg-gradient-to-r from-amber-300/[0.08] to-transparent p-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/20 bg-amber-200/[0.08] font-display text-sm font-black text-amber-100">{mockBattle.pass.level}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[9px] font-extrabold tracking-[0.12em] text-amber-100">БОЕВОЙ ПРОПУСК</p>
            <span className="shrink-0 text-[8px] font-bold text-slate-500">УР. {mockBattle.pass.level}/{mockBattle.pass.maxLevel}</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200" style={{ width: `${mockBattle.pass.progressPercent}%` }} />
          </div>
          <p className="mt-1 truncate text-[8px] text-slate-500">{mockBattle.pass.description}</p>
        </div>
      </div>

      {page === 'expedition' ? (
        <ExpeditionMap
          energy={energy}
          energyRecovery={energyRecovery.eventTime}
          locations={locations}
          onHelp={() => setShowExpeditionHelp(true)}
          onSelect={setLocationId}
          onStart={() => startBattle('expedition')}
          selectedLocation={selectedLocation}
        />
      ) : page === 'raid' ? (
        <RaidBossScreen
          bandReady={bandReady}
          hits={raidHits}
          hp={raidHp}
          log={raidLog}
          onAssembleBand={() => { setBandReady((current) => !current); onToast(bandReady ? 'Банда распущена' : 'Банда собрана! Урон ×2') }}
          onHit={hitRaidBoss}
          onSelectTab={setRaidTab}
          raidPercent={raidPercent}
          raidTab={raidTab}
          team={heroes}
          weekTime={raidWeek.eventTime}
          recoveryTime={attackRecovery.eventTime}
        />
      ) : mode === 'campaign' ? (
        <CampaignMode
          enemyPower={enemyPower}
          onEditTeam={openTeamEditor}
          onSelectStage={setStageId}
          onStart={() => startBattle('campaign')}
          stage={stage}
          stageId={stageId}
          stageStars={stageStars}
          team={heroes}
          teamPower={teamPower}
        />
      ) : mode === 'raid' ? (
        <RaidLobby onEnter={enterRaid} />
      ) : (
        <ArenaMode
          onEditTeam={openTeamEditor}
          onStart={() => startBattle('arena')}
          opponentPower={mockBattle.arenaOpponent.power}
          team={heroes}
          teamPower={teamPower}
        />
      )}

      {showTeamModal && (
        <TeamEditor
          draftHeroes={draftHeroes}
          onApply={() => { setTeam(draftTeam); setShowTeamModal(false); onToast('Состав отряда обновлён') }}
          onClose={() => setShowTeamModal(false)}
          onMove={moveHero}
          onReplace={swapHero}
          onSelectSlot={setReplaceSlot}
          replaceSlot={replaceSlot}
          teamIds={draftTeam}
        />
      )}
      {battleResult && (
        <BattleResultModal
          context={battleContext}
          onClose={closeBattleResult}
          result={battleResult}
          targetPower={battleContext === 'campaign' ? enemyPower : battleContext === 'arena' ? mockBattle.arenaOpponent.power : selectedLocation.recommendedPower}
          teamPower={teamPower}
        />
      )}
      {showExpeditionHelp && <ExpeditionHelpModal onClose={() => setShowExpeditionHelp(false)} />}
    </section>
  )
}

function CampaignMode({
  enemyPower,
  onEditTeam,
  onSelectStage,
  onStart,
  stage,
  stageId,
  stageStars,
  team,
  teamPower,
}: {
  enemyPower: number
  onEditTeam: () => void
  onSelectStage: (stage: number) => void
  onStart: () => void
  stage: (typeof mockCampaignStages)[number]
  stageId: number
  stageStars: Record<number, number>
  team: BattleHero[]
  teamPower: number
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {mockCampaignStages.map((item) => (
          <button aria-pressed={stageId === item.id} className={`flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-[10px] font-extrabold transition ${stageId === item.id ? 'border-amber-200/35 bg-amber-200/15 text-amber-100' : 'border-white/[0.07] bg-white/[0.025] text-slate-500 hover:text-slate-300'}`} key={item.id} onClick={() => onSelectStage(item.id)} type="button">{item.id === 8 ? '8+' : item.id}<Stars value={stageStars[item.id] ?? 0} /></button>
        ))}
      </div>

      <section className="rounded-2xl border border-rose-200/10 bg-gradient-to-br from-[#21151c] to-[#191522] p-3">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <p className="text-[8px] font-extrabold tracking-[0.16em] text-rose-200/70">БОСС ЭТАПА {stage.id}</p>
            <h2 className="mt-1 font-display text-[14px] font-extrabold text-white">{stage.title}</h2>
          </div>
          <div className="rounded-lg border border-rose-200/15 bg-rose-300/[0.07] px-2 py-1.5 text-right">
            <p className="text-[7px] font-bold tracking-wider text-rose-200/60">СИЛА ВРАГА</p>
            <p className="text-[12px] font-extrabold text-rose-100">{enemyPower}</p>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {stage.enemies.map((enemy) => (
            <article className={`relative w-[100px] shrink-0 overflow-hidden rounded-xl border border-rose-200/10 bg-gradient-to-br ${enemy.art} p-2`} key={enemy.id}>
              <div className="flex h-[54px] items-center justify-center"><Icon className="size-8 text-rose-100/70" name="battle" /></div>
              <p className="truncate text-[9px] font-extrabold text-white">{enemy.name}</p>
              <p className="truncate text-[7px] text-rose-100/60">{enemy.title}</p>
              <div className="mt-1.5 flex justify-between text-[8px] font-bold"><span className="text-amber-100">РАНГ {enemy.rank}</span><span className="text-slate-300">УР. {enemy.level}</span></div>
              <p className="mt-1 text-[8px] font-extrabold text-rose-200">СИЛА {enemy.power}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#191522] p-3">
        <SectionTitle trailing={<span className="text-[9px] font-extrabold text-amber-200">СИЛА {teamPower}</span>}>ТВОЙ ОТРЯД</SectionTitle>
        <TeamStrip heroes={team} />
        <button className="mt-2.5 w-full rounded-lg border border-white/10 bg-white/[0.04] py-2 text-[9px] font-extrabold tracking-wider text-slate-300 transition hover:bg-white/[0.08]" onClick={onEditTeam} type="button">ИЗМЕНИТЬ СОСТАВ</button>
      </section>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-amber-200/[0.06] px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[8px] font-extrabold tracking-wider text-amber-200/70">НАГРАДА ЭТАПА</p>
          <p className="mt-0.5 truncate text-[10px] font-bold text-white">{stage.reward} осколков <span className="text-slate-500">•</span> {stage.rewardDetail}</p>
        </div>
        <Icon className="size-5 shrink-0 text-amber-200" name="chest" />
      </div>
      <button className="w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[10px] font-black tracking-[0.18em] text-[#27170a] shadow-[0_3px_15px_rgba(245,158,11,0.2)] transition hover:brightness-110" onClick={onStart} type="button">В БОЙ</button>
    </div>
  )
}

function ArenaMode({
  onEditTeam,
  onStart,
  opponentPower,
  team,
  teamPower,
}: {
  onEditTeam: () => void
  onStart: () => void
  opponentPower: number
  team: BattleHero[]
  teamPower: number
}) {
  return (
    <div className="space-y-3">
      <div className={`overflow-hidden rounded-2xl border border-violet-200/15 bg-gradient-to-br ${mockBattle.arenaOpponent.art} p-4`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[8px] font-extrabold tracking-[0.16em] text-violet-200/70">СЛЕДУЮЩИЙ ПРОТИВНИК</p>
            <h2 className="mt-1 font-display text-lg font-black text-white">{mockBattle.arenaOpponent.name}</h2>
            <p className="mt-1 text-[9px] text-slate-300">{mockBattle.arenaOpponent.title}</p>
          </div>
          <div className="flex size-14 items-center justify-center rounded-2xl border border-violet-200/20 bg-black/25"><Icon className="size-8 text-violet-100" name="battle" /></div>
        </div>
        <p className="mt-4 text-[10px] font-bold text-violet-100">СИЛА {opponentPower}<span className="mx-2 text-white/30">•</span>ПОБЕДА ПОДНИМЕТ ТЕБЯ В РЕЙТИНГЕ</p>
      </div>
      <section className="rounded-2xl border border-white/[0.08] bg-[#191522] p-3">
        <SectionTitle trailing={<span className="text-[9px] font-extrabold text-amber-200">СИЛА {teamPower}</span>}>ТВОЙ ОТРЯД</SectionTitle>
        <TeamStrip heroes={team} />
        <button className="mt-2.5 w-full rounded-lg border border-white/10 bg-white/[0.04] py-2 text-[9px] font-extrabold tracking-wider text-slate-300 transition hover:bg-white/[0.08]" onClick={onEditTeam} type="button">ИЗМЕНИТЬ СОСТАВ</button>
      </section>
      <button className="w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[10px] font-black tracking-[0.18em] text-[#27170a] transition hover:brightness-110" onClick={onStart} type="button">ВЫЗВАТЬ НА БОЙ</button>
    </div>
  )
}

function RaidLobby({ onEnter }: { onEnter: () => void }) {
  const hpPercent = (mockBattle.raid.hp / mockBattle.raid.maxHp) * 100
  return (
    <section className="overflow-hidden rounded-2xl border border-rose-200/10 bg-gradient-to-br from-[#2a171c] via-[#20151d] to-[#191522]">
      <div className="relative p-4">
        <div className="absolute right-4 top-4 flex size-16 items-center justify-center rounded-2xl border border-rose-200/20 bg-gradient-to-br from-stone-700 via-red-950 to-black shadow-[0_0_35px_rgba(190,24,93,0.15)]"><Icon className="size-9 text-rose-100/80" name="battle" /></div>
        <p className="text-[8px] font-extrabold tracking-[0.16em] text-rose-200/70">БОСС ДИВИЗИОНА</p>
        <h2 className="mt-1 font-display text-[17px] font-black text-white">{mockBattle.raid.boss}</h2>
        <p className="mt-1 text-[9px] text-slate-400">{mockBattle.raid.division}</p>
        <div className="mt-5 pr-16">
          <div className="mb-1.5 flex items-center justify-between text-[9px]"><span className="font-bold text-rose-100">ОСТАЛОСЬ HP</span><span className="font-mono text-slate-300">{formatCompact(mockBattle.raid.hp)} / {formatCompact(mockBattle.raid.maxHp)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-gradient-to-r from-red-700 to-rose-400" style={{ width: `${hpPercent}%` }} /></div>
        </div>
        <p className="mt-3 text-[9px] text-slate-400"><span className="font-extrabold text-white">{mockBattle.raid.raiders}</span> рейдеров уже сражаются</p>
      </div>
      <button className="w-full border-t border-rose-200/10 bg-rose-300/[0.08] py-3 text-[10px] font-extrabold tracking-[0.17em] text-rose-100 transition hover:bg-rose-300/[0.13]" onClick={onEnter} type="button">К БОССУ <span aria-hidden="true">›</span></button>
    </section>
  )
}

function RaidBossScreen({
  bandReady,
  hits,
  hp,
  log,
  onAssembleBand,
  onHit,
  onSelectTab,
  raidPercent,
  raidTab,
  team,
  weekTime,
  recoveryTime,
}: {
  bandReady: boolean
  hits: number
  hp: number
  log: RaidLogEntry[]
  onAssembleBand: () => void
  onHit: () => void
  onSelectTab: (tab: RaidTab) => void
  raidPercent: number
  raidTab: RaidTab
  team: BattleHero[]
  weekTime: string
  recoveryTime: string
}) {
  const tabNames: Record<RaidTab, string> = { raid: 'РЕЙД', rating: 'РЕЙТИНГ', log: 'ЛЕНТА УДАРОВ' }
  const tabs: RaidTab[] = ['raid', 'rating', 'log']

  return (
    <div className="space-y-3">
      <section className="rounded-2xl border border-rose-200/10 bg-gradient-to-br from-[#2a171c] to-[#191522] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <p className="text-[8px] font-extrabold tracking-[0.15em] text-rose-200/70">{mockBattle.raid.boss}</p>
            <p className="mt-0.5 font-display text-[17px] font-black text-white">{formatCompact(hp)} <span className="text-[10px] font-bold text-slate-500">/ {formatCompact(mockBattle.raid.maxHp)}</span></p>
          </div>
          <span className="rounded-lg border border-rose-200/10 bg-rose-300/[0.06] px-2 py-1.5 text-[8px] font-bold text-rose-100/80">{mockBattle.raid.raiders} рейдеров</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-gradient-to-r from-red-700 to-rose-400 transition-[width]" style={{ width: `${raidPercent}%` }} /></div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#191522] p-3">
        <SectionTitle>ТВОЙ ОТРЯД</SectionTitle>
        <TeamStrip heroes={team} raid />
      </section>

      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-black/20 p-1">
        {tabs.map((tab) => <button aria-pressed={raidTab === tab} className={`rounded-lg px-1 py-2.5 text-[8px] font-extrabold tracking-wide transition ${raidTab === tab ? 'bg-white/[0.09] text-amber-100' : 'text-slate-500 hover:text-slate-300'}`} key={tab} onClick={() => onSelectTab(tab)} type="button">{tabNames[tab]}</button>)}
      </div>

      {raidTab === 'raid' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[0.07] bg-[#191522] p-3">
              <p className="text-[8px] font-extrabold tracking-wider text-slate-500">ДО КОНЦА НЕДЕЛИ</p>
              <p className="mt-1 font-mono text-[14px] font-extrabold text-white">{weekTime}</p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#191522] p-3">
              <p className="text-[8px] font-extrabold tracking-wider text-slate-500">УДАРЫ</p>
              <p className="mt-1 text-[14px] font-extrabold text-amber-100">{hits} / {mockBattle.raid.hitsPerWeek}</p>
              <p className="mt-0.5 text-[8px] text-slate-500">восстановление {recoveryTime}</p>
            </div>
          </div>
          <div className={`rounded-xl border p-3 transition ${bandReady ? 'border-amber-200/30 bg-amber-200/[0.1]' : 'border-amber-200/10 bg-gradient-to-r from-amber-300/[0.08] to-transparent'}`}>
            <div className="flex items-center justify-between gap-2">
              <div><p className="text-[9px] font-extrabold tracking-[0.14em] text-amber-100">СБОР БАНДЫ</p><p className="mt-1 text-[8px] text-slate-400">Общий отряд наносит двойной урон</p></div>
              <span className="rounded-lg bg-amber-300/15 px-2 py-1.5 text-[10px] font-black text-amber-200">УРОН ×2</span>
            </div>
            <button className="mt-2 w-full rounded-lg border border-amber-200/15 bg-black/10 py-2 text-[8px] font-extrabold tracking-wider text-amber-100 transition hover:bg-black/20" onClick={onAssembleBand} type="button">{bandReady ? 'ПОКИНУТЬ БАНДУ' : 'СОБРАТЬ БАНДУ'}</button>
          </div>
          <button className="w-full rounded-xl bg-gradient-to-b from-rose-300 to-red-600 py-3 text-[10px] font-black tracking-[0.15em] text-white shadow-[0_3px_15px_rgba(190,24,93,0.18)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40" disabled={hits >= mockBattle.raid.hitsPerWeek || hp <= 0} onClick={onHit} type="button">УДАРИТЬ БОССА</button>
        </div>
      )}

      {raidTab === 'rating' && (
        <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#191522]">
          <div className="grid grid-cols-[32px_1fr_auto] gap-2 border-b border-white/[0.06] px-3 py-2 text-[8px] font-extrabold tracking-wider text-slate-500"><span>№</span><span>РЕЙДЕР</span><span>НАГРАДА</span></div>
          {mockRaidLeaders.map((leader) => (
            <div className={`grid grid-cols-[32px_1fr_auto] items-center gap-2 border-b border-white/[0.045] px-3 py-2.5 last:border-0 ${leader.name === 'ХАРОН.' ? 'bg-amber-200/[0.045]' : ''}`} key={leader.rank}>
              <span className={`font-display text-[11px] font-black ${leader.rank <= 3 ? 'text-amber-200' : 'text-slate-500'}`}>{String(leader.rank).padStart(2, '0')}</span>
              <div className="min-w-0"><p className="truncate text-[9px] font-extrabold text-white">{leader.name}</p><p className="truncate text-[8px] text-slate-500">{leader.title}</p></div>
              <span className="text-right text-[8px] font-bold text-emerald-200">{leader.reward}</span>
            </div>
          ))}
        </section>
      )}

      {raidTab === 'log' && (
        <section className="space-y-1.5">
          {log.map((entry, index) => (
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#191522] px-3 py-2.5" key={`${entry.player}-${entry.time}-${index}`}>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-rose-300/[0.08] text-rose-200"><Icon className="size-4" name="battle" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-[9px] font-extrabold text-white">{entry.player} <span className="font-medium text-slate-400">• {entry.title}</span></p><p className="mt-0.5 text-[8px] text-slate-500">{entry.time}</p></div>
              <span className="shrink-0 text-[10px] font-extrabold text-rose-200">−{entry.damage}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

function ExpeditionMap({
  energy,
  energyRecovery,
  locations,
  onHelp,
  onSelect,
  onStart,
  selectedLocation,
}: {
  energy: number
  energyRecovery: string
  locations: ExpeditionLocation[]
  onHelp: () => void
  onSelect: (id: number) => void
  onStart: () => void
  selectedLocation: ExpeditionLocation
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-violet-200/10 bg-violet-400/[0.06] px-3 py-2.5">
        <div><p className="text-[8px] font-extrabold tracking-[0.15em] text-violet-200/70">ЭНЕРГИЯ</p><p className="mt-0.5 font-display text-[15px] font-black text-white">{energy} / {mockBattle.excursion.maxEnergy}</p></div>
        <div className="text-right"><button className="text-[8px] font-extrabold tracking-wider text-violet-200 hover:text-violet-100" onClick={onHelp} type="button">КАК ЭТО РАБОТАЕТ?</button><p className="mt-1 text-[8px] text-slate-500">+1 энергия через {energyRecovery}</p></div>
      </div>
      <div className="relative space-y-2.5">
        <div className="absolute bottom-7 left-[21px] top-7 w-px bg-gradient-to-b from-amber-300/60 via-emerald-300/40 to-cyan-300/30" />
        {locations.map((location) => (
          <button aria-pressed={selectedLocation.id === location.id} className={`relative flex w-full items-center gap-2.5 rounded-2xl border p-2 text-left transition ${selectedLocation.id === location.id ? 'border-amber-200/25 bg-amber-200/[0.07]' : 'border-white/[0.07] bg-[#191522]'} ${!location.unlocked ? 'opacity-55' : 'hover:border-white/15'}`} key={location.id} onClick={() => location.unlocked && onSelect(location.id)} type="button">
            <span className={`z-[1] flex size-7 shrink-0 items-center justify-center rounded-full border text-[9px] font-black ${location.unlocked ? 'border-amber-200/30 bg-[#251e27] text-amber-100' : 'border-white/10 bg-[#18151d] text-slate-500'}`}>{location.id}</span>
            <span className={`relative flex h-[62px] min-w-0 flex-1 items-end overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-r ${location.art} p-2`}>
              <span className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />
              <span className="relative min-w-0 flex-1">
                <span className="block truncate font-display text-[11px] font-extrabold text-white">{location.name}</span>
                <span className="mt-0.5 block truncate text-[8px] text-slate-300">{location.subtitle}</span>
              </span>
              <Stars value={location.stars} />
              {!location.unlocked && <span className="absolute right-2 top-1.5 rounded bg-black/40 px-1.5 py-0.5 text-[7px] font-extrabold tracking-wider text-slate-300">ЗАКРЫТО</span>}
            </span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#191522] px-3 py-2">
        <div><p className="text-[8px] font-extrabold tracking-wider text-slate-500">РЕКОМЕНДУЕМАЯ СИЛА</p><p className="mt-0.5 text-[11px] font-extrabold text-amber-100">{selectedLocation.recommendedPower}</p></div>
        <Stars value={selectedLocation.stars} />
      </div>
      <button className="w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[10px] font-black tracking-[0.17em] text-[#27170a] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40" disabled={!selectedLocation.unlocked || energy <= 0} onClick={onStart} type="button">НАЧАТЬ ВЫЛАЗКУ · 1 ЭНЕРГИЯ</button>
    </div>
  )
}

function TeamEditor({
  draftHeroes,
  onApply,
  onClose,
  onMove,
  onReplace,
  onSelectSlot,
  replaceSlot,
  teamIds,
}: {
  draftHeroes: BattleHero[]
  onApply: () => void
  onClose: () => void
  onMove: (index: number, direction: -1 | 1) => void
  onReplace: (slot: number, heroId: string) => void
  onSelectSlot: (slot: number) => void
  replaceSlot: number | null
  teamIds: string[]
}) {
  const reserves = mockBattleHeroes.filter((hero) => !teamIds.includes(hero.id))
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <section aria-labelledby="team-editor-title" aria-modal="true" className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-amber-200/15 bg-[#1a1522] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="mb-3 flex items-center justify-between">
          <div><h2 className="font-display text-[15px] font-extrabold text-amber-100" id="team-editor-title">СОСТАВ ОТРЯДА</h2><p className="mt-1 text-[8px] text-slate-500">Выбери слот и замени героя или переставь бойцов.</p></div>
          <button aria-label="Закрыть" className="rounded-lg p-1 text-slate-400 hover:text-white" onClick={onClose} type="button"><Icon className="size-5" name="close" /></button>
        </div>
        <div className="space-y-1.5">
          {draftHeroes.map((hero, index) => (
            <div className={`flex items-center gap-2 rounded-xl border px-2 py-2 ${replaceSlot === index ? 'border-amber-200/25 bg-amber-200/[0.07]' : 'border-white/[0.06] bg-white/[0.025]'}`} key={hero.id}>
              <button aria-label={`Выбрать слот ${index + 1}: ${hero.name}`} aria-pressed={replaceSlot === index} className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onSelectSlot(index)} type="button">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${hero.art} text-xs font-black text-white`}>{hero.name.slice(0, 1)}</span>
                <span className="min-w-0"><span className="block truncate text-[9px] font-extrabold text-white">{hero.name}</span><span className="text-[8px] text-slate-500">{hero.title} • сила {hero.power}</span></span>
              </button>
              <button aria-label={`Переместить ${hero.name} выше`} className="rounded-md p-1 text-slate-400 hover:text-amber-100 disabled:opacity-25" disabled={index === 0} onClick={() => onMove(index, -1)} type="button"><Icon className="size-3.5 -rotate-90" name="chevron" /></button>
              <button aria-label={`Переместить ${hero.name} ниже`} className="rounded-md p-1 text-slate-400 hover:text-amber-100 disabled:opacity-25" disabled={index === draftHeroes.length - 1} onClick={() => onMove(index, 1)} type="button"><Icon className="size-3.5 rotate-90" name="chevron" /></button>
            </div>
          ))}
        </div>
        <p className="mb-1 mt-3 text-[8px] font-extrabold tracking-wider text-slate-500">РЕЗЕРВ — {replaceSlot === null ? 'ВЫБЕРИ СЛОТ ДЛЯ ЗАМЕНЫ' : `ЗАМЕНИТЬ СЛОТ ${replaceSlot + 1}`}</p>
        <div className="space-y-1.5">
          {reserves.map((hero) => (
            <button className="flex w-full items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2 py-2 text-left transition hover:border-amber-200/20 disabled:opacity-40" disabled={replaceSlot === null} key={hero.id} onClick={() => replaceSlot !== null && onReplace(replaceSlot, hero.id)} type="button">
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${hero.art} text-xs font-black text-white`}>{hero.name.slice(0, 1)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[9px] font-extrabold text-white">{hero.name}</span><span className="text-[8px] text-slate-500">{hero.title} • сила {hero.power}</span></span>
              <span className="text-[8px] font-extrabold text-amber-200">ЗАМЕНИТЬ</span>
            </button>
          ))}
        </div>
        <button className="mt-4 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[9px] font-black tracking-wider text-[#27170a]" onClick={onApply} type="button">СОХРАНИТЬ СОСТАВ</button>
      </section>
    </div>
  )
}

function BattleResultModal({
  context,
  onClose,
  result,
  targetPower,
  teamPower,
}: {
  context: BattleContext | null
  onClose: () => void
  result: Exclude<BattleResult, null>
  targetPower: number
  teamPower: number
}) {
  const battleName = context === 'campaign' ? 'БОЙ ЗА ЭТАП' : context === 'arena' ? 'ПОЕДИНОК НА АРЕНЕ' : 'ВЫЛАЗКА'
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <section aria-labelledby="battle-result-title" aria-live="polite" aria-modal="true" className="w-full max-w-xs rounded-2xl border border-amber-200/15 bg-[#1a1522] p-5 text-center shadow-2xl" role="dialog">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl border border-amber-200/15 bg-gradient-to-br from-amber-300/15 to-rose-400/10">
          {result === 'running' ? <Icon className="size-7 animate-pulse text-amber-100" name="battle" /> : <Icon className={`size-7 ${result === 'won' ? 'text-emerald-200' : 'text-rose-200'}`} name={result === 'won' ? 'check' : 'close'} />}
        </div>
        <p className="text-[8px] font-extrabold tracking-[0.18em] text-amber-200/60">{battleName}</p>
        <h2 className={`mt-1 font-display text-xl font-black ${result === 'won' ? 'text-emerald-200' : result === 'lost' ? 'text-rose-200' : 'text-white'}`} id="battle-result-title">{result === 'running' ? 'БОЙ ИДЁТ…' : result === 'won' ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'}</h2>
        <p className="mt-2 text-[10px] text-slate-400">Сила отряда <span className="font-bold text-white">{teamPower}</span><span className="mx-1.5 text-slate-600">/</span>сила врага <span className="font-bold text-white">{targetPower}</span></p>
        {result === 'won' && <p className="mt-2 text-[9px] font-bold text-amber-100">Награда получена. Тьма отступает.</p>}
        {result === 'lost' && <p className="mt-2 text-[9px] text-slate-400">Усиль отряд и попробуй снова.</p>}
        {result !== 'running' && <button className="mt-4 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-2.5 text-[9px] font-black tracking-wider text-[#27170a]" onClick={onClose} type="button">ПРОДОЛЖИТЬ</button>}
      </section>
    </div>
  )
}

function ExpeditionHelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <section aria-labelledby="expedition-help-title" aria-modal="true" className="w-full max-w-sm rounded-2xl border border-violet-200/15 bg-[#1a1522] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-[15px] font-extrabold text-violet-100" id="expedition-help-title">КАК УСТРОЕНА ВЫЛАЗКА</h2><button aria-label="Закрыть" className="rounded-lg p-1 text-slate-400 hover:text-white" onClick={onClose} type="button"><Icon className="size-5" name="close" /></button></div>
        <div className="space-y-2 text-[10px] leading-5 text-slate-300">
          <p>Выбирай открытую локацию и отправляй отряд проходить её этапы. За успешные вылазки получай звёзды и открывай новые земли.</p>
          <p>Каждый поход расходует 1 единицу энергии. Энергия восстанавливается со временем. Подбирай отряд под рекомендованную силу локации.</p>
        </div>
        <button className="mt-4 w-full rounded-xl bg-violet-300/15 py-2.5 text-[9px] font-extrabold tracking-wider text-violet-100" onClick={onClose} type="button">ПОНЯТНО</button>
      </section>
    </div>
  )
}
