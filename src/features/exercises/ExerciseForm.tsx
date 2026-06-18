import { useState } from 'react'
import { Modal } from '@/components/Modal'
import { Button, Field, Input, RatingBadge, Textarea } from '@/components/ui'
import { SetFields } from '@/components/SetFields'
import type { SetValues } from '@/components/SetFields'
import { setRating } from '@/lib/rating'
import type { Exercise } from '@/lib/types'
import {
  useCreateExercise,
  useUpdateExercise,
  type ExerciseInput,
} from './api'

const blankSet: SetValues = { reps: 10, tempoMs: 2000, splitPct: 0.5, weight: 0 }

export function ExerciseForm({
  open,
  onClose,
  exercise,
}: {
  open: boolean
  onClose: () => void
  exercise?: Exercise | null
}) {
  const create = useCreateExercise()
  const update = useUpdateExercise()
  const editing = Boolean(exercise)

  const [name, setName] = useState(exercise?.name ?? '')
  const [notes, setNotes] = useState(exercise?.notes ?? '')
  const [set, setSet] = useState<SetValues>(
    exercise
      ? {
          reps: exercise.default_reps,
          tempoMs: exercise.default_tempo_ms,
          splitPct: exercise.default_split_pct,
          weight: exercise.default_weight,
        }
      : blankSet,
  )
  const [error, setError] = useState<string | null>(null)

  const rating = setRating({
    reps: set.reps,
    tempoMs: set.tempoMs,
    weight: set.weight,
  })
  const busy = create.isPending || update.isPending

  async function save() {
    if (!name.trim()) {
      setError('Give the exercise a name.')
      return
    }
    setError(null)
    const payload: ExerciseInput = {
      name: name.trim(),
      default_reps: set.reps,
      default_tempo_ms: set.tempoMs,
      default_split_pct: set.splitPct,
      default_weight: set.weight,
      notes: notes.trim() || null,
    }
    try {
      if (exercise) await update.mutateAsync({ id: exercise.id, ...payload })
      else await create.mutateAsync(payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit exercise' : 'New exercise'}
    >
      <div className="space-y-4">
        <Field label="Name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Pull-up"
            autoFocus
          />
        </Field>

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
            Default set
          </p>
          <SetFields value={set} onChange={setSet} />
        </div>

        <Field label="Notes" hint="optional">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Form cues, variation…"
          />
        </Field>

        <div className="flex items-center justify-between rounded-2xl bg-slate-800/60 px-4 py-3">
          <span className="text-sm text-slate-400">Effort rating</span>
          <RatingBadge value={rating} size="lg" />
        </div>

        {error && <p className="text-sm text-red-300">{error}</p>}

        <div className="flex gap-3 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add exercise'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
