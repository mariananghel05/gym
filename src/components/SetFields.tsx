import { NumberStepper } from '@/components/NumberStepper'
import { Field } from '@/components/ui'
import { formatSplit } from '@/lib/format'
import { bpmFromMs } from '@/lib/metronome'

export interface SetValues {
  reps: number
  tempoMs: number
  splitPct: number
  /** added weight in kg; 0 = bodyweight */
  weight: number
}

/**
 * The four inputs that define a set: reps, tempo, two-phase split, and added
 * weight. Reused by the exercise form, the workout-item editor, and the run
 * screen so they all behave identically. The caller renders the live rating.
 */
export function SetFields({
  value,
  onChange,
  weightUnit = 'kg',
}: {
  value: SetValues
  onChange: (next: SetValues) => void
  weightUnit?: string
}) {
  const set = (patch: Partial<SetValues>) => onChange({ ...value, ...patch })

  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Reps">
        <NumberStepper
          value={value.reps}
          onChange={(reps) => set({ reps })}
          step={1}
          min={0}
        />
      </Field>

      <Field label="Tempo" hint={`${bpmFromMs(value.tempoMs)} reps/min`}>
        <NumberStepper
          value={value.tempoMs / 1000}
          onChange={(s) => set({ tempoMs: Math.round(s * 1000) })}
          step={0.5}
          min={0.5}
          decimals={1}
          suffix="s/rep"
        />
      </Field>

      <Field
        label="Added weight"
        hint={value.weight > 0 ? undefined : 'bodyweight'}
      >
        <NumberStepper
          value={value.weight}
          onChange={(weight) => set({ weight })}
          step={2.5}
          min={0}
          decimals={1}
          suffix={weightUnit}
        />
      </Field>

      <Field label="Phase split" hint={`${formatSplit(value.splitPct)} %`}>
        <div className="flex h-[46px] items-center rounded-xl border border-slate-600 bg-slate-900/60 px-3">
          <input
            type="range"
            min={5}
            max={95}
            step={5}
            value={Math.round(value.splitPct * 100)}
            onChange={(e) =>
              set({ splitPct: parseInt(e.target.value, 10) / 100 })
            }
            className="w-full accent-indigo-500"
          />
        </div>
      </Field>
    </div>
  )
}
