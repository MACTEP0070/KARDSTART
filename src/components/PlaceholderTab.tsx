import { Icon } from './Icons'

interface PlaceholderTabProps {
  title: string
  description: string
  icon: 'cases' | 'merge' | 'battle' | 'auction'
}

export function PlaceholderTab({ title, description, icon }: PlaceholderTabProps) {
  return (
    <section className="flex min-h-[65vh] flex-col items-center justify-center px-8 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-3xl border border-violet-300/15 bg-violet-400/10 text-violet-200 shadow-[0_0_50px_rgba(151,99,255,0.12)]">
        <Icon name={icon} className="size-9" />
      </div>
      <span className="mb-3 rounded-full border border-amber-300/20 bg-amber-300/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">
        Скоро в игре
      </span>
      <h2 className="font-display text-3xl font-bold text-white">{title}</h2>
      <p className="mt-3 max-w-xs text-sm leading-6 text-slate-400">{description}</p>
    </section>
  )
}
