import { Icon } from './Icons'

interface TasksCardProps {
  onShowTasks: () => void
}

export function TasksCard({ onShowTasks }: TasksCardProps) {
  return (
    <section className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-[#1b1724] px-3 py-2.5">
      <div className="min-w-0">
        <h2 className="text-[10px] font-extrabold tracking-[0.15em] text-white">ЗАДАНИЯ</h2>
        <p className="mt-1 flex items-center gap-1 text-[8px] font-medium text-emerald-300">
          <Icon name="check" className="size-3 shrink-0" />
          <span className="truncate">Все задания на сегодня выполнены</span>
        </p>
      </div>
      <button
        aria-label="Все задания"
        className="flex shrink-0 items-center gap-0.5 text-[8px] font-extrabold tracking-wide text-amber-200"
        onClick={onShowTasks}
        type="button"
      >
        ВСЕ
        <Icon name="arrow" className="size-3" />
      </button>
    </section>
  )
}
