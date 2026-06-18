import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Modal } from '@/components/Modal'
import { SetFields } from '@/components/SetFields'
import {
  Button,
  Card,
  CenterSpinner,
  EmptyState,
  IconButton,
  Input,
  RatingBadge,
} from '@/components/ui'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  DumbbellIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/Icon'
import { setRating, sumRatings } from '@/lib/rating'
import { formatSplit, formatTempo, formatWeight } from '@/lib/format'
import { useExercises } from '@/features/exercises/api'
import type { Exercise } from '@/lib/types'
import { useSaveWorkout, useWorkout } from './api'

interface EditorItem {
  key: string
  exercise_id: string
  exercise_name: string
  reps: number
  tempoMs: number
  splitPct: number
  weight: number
}

const fromExercise = (ex: Exercise): EditorItem => ({
  key: crypto.randomUUID(),
  exercise_id: ex.id,
  exercise_name: ex.name,
  reps: ex.default_reps,
  tempoMs: ex.default_tempo_ms,
  splitPct: ex.default_split_pct,
  weight: ex.default_weight,
})

export function WorkoutEditorPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const { data: workout, isLoading } = useWorkout(id)
  const save = useSaveWorkout()

  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<EditorItem[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Populate local state once the workout loads (render-phase, not an effect).
  if (!isNew && !loaded && workout) {
    setName(workout.name)
    setNotes(workout.notes ?? '')
    setItems(
      workout.workout_items.map((it) => ({
        key: it.id,
        exercise_id: it.exercise_id,
        exercise_name: it.exercise?.name ?? 'Exercise',
        reps: it.target_reps,
        tempoMs: it.target_tempo_ms,
        splitPct: it.target_split_pct,
        weight: it.target_weight,
      })),
    )
    setLoaded(true)
  }

  const total = sumRatings(
    items.map((it) => ({ reps: it.reps, tempoMs: it.tempoMs, weight: it.weight })),
  )

  const update = (key: string, patch: Partial<EditorItem>) =>
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)))
  const remove = (key: string) =>
    setItems((prev) => prev.filter((it) => it.key !== key))
  const move = (index: number, dir: -1 | 1) =>
    setItems((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })

  async function onSave() {
    if (!name.trim()) {
      setError('Name your workout.')
      return
    }
    if (items.length === 0) {
      setError('Add at least one exercise.')
      return
    }
    setError(null)
    try {
      await save.mutateAsync({
        id: isNew ? undefined : id,
        name: name.trim(),
        notes: notes.trim() || null,
        items: items.map((it) => ({
          exercise_id: it.exercise_id,
          target_reps: it.reps,
          target_tempo_ms: it.tempoMs,
          target_split_pct: it.splitPct,
          target_weight: it.weight,
        })),
      })
      navigate('/workouts')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save workout')
    }
  }

  if (!isNew && isLoading) return <CenterSpinner />

  return (
    <div className="pb-24">
      <header className="mb-4 flex items-center gap-2">
        <IconButton onClick={() => navigate('/workouts')} aria-label="Back">
          <ChevronLeftIcon size={22} />
        </IconButton>
        <h1 className="text-xl font-bold text-slate-50">
          {isNew ? 'New workout' : 'Edit workout'}
        </h1>
      </header>

      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Workout name (e.g. Push Day)"
        className="mb-4 text-base font-semibold"
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<DumbbellIcon size={36} />}
          title="No exercises in this workout"
          body="Add exercises and set a target for each."
          action={
            <Button onClick={() => setPickerOpen(true)}>
              <PlusIcon size={18} /> Add exercise
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((it, index) => {
            const rating = setRating({
              reps: it.reps,
              tempoMs: it.tempoMs,
              weight: it.weight,
            })
            const open = expanded === it.key
            return (
              <Card key={it.key} className="p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-slate-300">
                    {index + 1}
                  </span>
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setExpanded(open ? null : it.key)}
                  >
                    <span className="block truncate font-semibold text-slate-100">
                      {it.exercise_name}
                    </span>
                    <span className="block truncate text-xs text-slate-400">
                      {it.reps} × {formatTempo(it.tempoMs)} ·{' '}
                      {formatWeight(it.weight)} · split {formatSplit(it.splitPct)}
                    </span>
                  </button>
                  <RatingBadge value={rating} size="sm" />
                </div>

                {open && (
                  <div className="mt-3 space-y-3 border-t border-slate-700 pt-3">
                    <SetFields
                      value={{
                        reps: it.reps,
                        tempoMs: it.tempoMs,
                        splitPct: it.splitPct,
                        weight: it.weight,
                      }}
                      onChange={(v) =>
                        update(it.key, {
                          reps: v.reps,
                          tempoMs: v.tempoMs,
                          splitPct: v.splitPct,
                          weight: v.weight,
                        })
                      }
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        <IconButton
                          onClick={() => move(index, -1)}
                          disabled={index === 0}
                          aria-label="Move up"
                        >
                          <ArrowUpIcon size={18} />
                        </IconButton>
                        <IconButton
                          onClick={() => move(index, 1)}
                          disabled={index === items.length - 1}
                          aria-label="Move down"
                        >
                          <ArrowDownIcon size={18} />
                        </IconButton>
                      </div>
                      <IconButton
                        onClick={() => remove(it.key)}
                        aria-label="Remove"
                        className="hover:text-red-400"
                      >
                        <TrashIcon size={18} />
                      </IconButton>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setPickerOpen(true)}
          >
            <PlusIcon size={18} /> Add exercise
          </Button>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}

      {/* sticky save bar with live total */}
      <div className="fixed inset-x-0 bottom-16 z-10 border-t border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">
              Workout rating
            </div>
            <RatingBadge value={total} size="lg" />
          </div>
          <Button onClick={onSave} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save workout'}
          </Button>
        </div>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(ex) => {
          setItems((prev) => [...prev, fromExercise(ex)])
          setPickerOpen(false)
        }}
      />
    </div>
  )
}

function ExercisePicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean
  onClose: () => void
  onPick: (ex: Exercise) => void
}) {
  const { data: exercises, isLoading } = useExercises()
  return (
    <Modal open={open} onClose={onClose} title="Add exercise">
      {isLoading ? (
        <CenterSpinner />
      ) : !exercises || exercises.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          No exercises yet — create one on the Exercises tab first.
        </p>
      ) : (
        <div className="space-y-2">
          {exercises.map((ex) => (
            <button
              key={ex.id}
              onClick={() => onPick(ex)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-left hover:border-indigo-500"
            >
              <span className="font-medium text-slate-100">{ex.name}</span>
              <span className="text-xs text-slate-400">
                {ex.default_reps} × {formatTempo(ex.default_tempo_ms)}
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}
