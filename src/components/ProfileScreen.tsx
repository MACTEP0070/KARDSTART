import { Icon } from './Icons'

interface ProfileScreenProps {
  name: string
  title: string
  avatarUrl?: string
  onBack: () => void
}

export function ProfileScreen({ name, title, avatarUrl, onBack }: ProfileScreenProps) {
  return (
    <section className="relative flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#1b1724] p-6 text-center">
      <button
        aria-label="Вернуться на главную"
        className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200"
        onClick={onBack}
        type="button"
      >
        <Icon name="back" className="size-4" />
      </button>
      <div className="mb-4 flex size-20 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/80 bg-violet-400/15 font-display text-2xl font-extrabold text-amber-100">
        {avatarUrl ? <img alt="" className="size-full object-cover" src={avatarUrl} /> : name.slice(0, 1)}
      </div>
      <h2 className="font-display text-xl font-extrabold text-white">{name}</h2>
      <p className="mt-1 text-xs text-amber-200/75">{title}</p>
      <span className="mt-6 rounded-full border border-violet-200/15 bg-violet-200/[0.06] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-violet-100/70">
        Профиль скоро появится
      </span>
    </section>
  )
}
