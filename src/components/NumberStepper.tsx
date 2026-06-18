import { PlusIcon } from '@/components/Icon'
import { cn } from '@/lib/cn'

/**
 * Touch-friendly numeric stepper with -/+ buttons and a typeable field.
 * Operates on the displayed numeric value; callers convert units (e.g. ms<->s).
 */
export function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  suffix,
  decimals = 0,
}: {
  value: number
  onChange: (next: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
  decimals?: number
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  const round = (n: number) => {
    const f = 10 ** decimals
    return Math.round(n * f) / f
  }

  return (
    <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-600 bg-slate-900/60">
      <button
        type="button"
        aria-label="decrease"
        onClick={() => onChange(round(clamp(value - step)))}
        className="flex w-11 items-center justify-center text-lg text-slate-300 hover:bg-slate-700 active:bg-slate-600"
      >
        <PlusIcon size={18} className="rotate-45" />
      </button>
      <div className="flex flex-1 items-baseline justify-center gap-1 border-x border-slate-700 px-1">
        <input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? round(value) : ''}
          onChange={(e) => {
            const n = parseFloat(e.target.value)
            onChange(Number.isFinite(n) ? clamp(n) : min)
          }}
          className={cn(
            'w-full bg-transparent py-2.5 text-center text-lg font-semibold text-slate-100',
            'focus:outline-none',
          )}
        />
        {suffix && (
          <span className="pointer-events-none pb-2.5 text-xs text-slate-500">
            {suffix}
          </span>
        )}
      </div>
      <button
        type="button"
        aria-label="increase"
        onClick={() => onChange(round(clamp(value + step)))}
        className="flex w-11 items-center justify-center text-slate-300 hover:bg-slate-700 active:bg-slate-600"
      >
        <PlusIcon size={18} />
      </button>
    </div>
  )
}
