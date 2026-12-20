import type { AlbumMock, SeasonPassMock } from '../types/game'

interface SeasonPassCardProps {
  season: SeasonPassMock
}

export function SeasonPassCard({ season }: SeasonPassCardProps) {
  return (
    <section className="flex items-center gap-3 rounded-2xl border border-amber-200/15 bg-[#1d1927] p-3">
      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border border-amber-200/30 bg-gradient-to-br from-amber-300/20 to-amber-600/10 text-amber-100 shadow-[0_0_15px_rgba(234,179,8,0.08)]">
        <span className="text-[7px] font-bold tracking-widest text-amber-200/70">LVL</span>
        <span className="font-display text-lg font-extrabold leading-none">{season.level}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-[10px] font-extrabold tracking-[0.12em] text-white">SEASON PASS</h2>
          <span className="shrink-0 text-[8px] font-semibold text-slate-400">Макс. уровень</span>
        </div>
        <div
          aria-label={`Прогресс сезонного пропуска ${season.progressPercent}%`}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
          role="progressbar"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={season.progressPercent}
        >
          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-100 shadow-[0_0_8px_rgba(253,230,138,0.3)]" style={{ width: `${season.progressPercent}%` }} />
        </div>
      </div>
    </section>
  )
}

interface AlbumCardProps {
  album: AlbumMock
}

export function AlbumCard({ album }: AlbumCardProps) {
  const progress = Math.round((album.collected / album.total) * 100)

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#1b1724] px-3 py-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-slate-200">АЛЬБОМ</h2>
        <span className="font-display text-[11px] font-extrabold text-violet-100">
          {album.collected} <span className="text-slate-500">/ {album.total}</span>
        </span>
      </div>
      <div
        aria-label={`Собрано карт ${album.collected} из ${album.total}`}
        className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.07]"
        role="progressbar"
        aria-valuemax={album.total}
        aria-valuemin={0}
        aria-valuenow={album.collected}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300" style={{ width: `${progress}%` }} />
      </div>
    </section>
  )
}
