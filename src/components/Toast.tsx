import { Icon } from './Icons'

export function Toast({ message }: { message: string }) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-300/20 bg-[#1b2a25] px-3 py-2.5 text-[11px] font-bold text-emerald-100 shadow-xl shadow-black/30"
      role="status"
    >
      <Icon name="check" className="size-4 shrink-0 text-emerald-300" />
      <span className="truncate">{message}</span>
    </div>
  )
}
