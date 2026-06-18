import { useState } from 'react'
import { PageHeader } from '@/app/Layout'
import {
  Button,
  Card,
  CenterSpinner,
  EmptyState,
  IconButton,
  RatingBadge,
} from '@/components/ui'
import { DumbbellIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/Icon'
import { setRating } from '@/lib/rating'
import { formatSplit, formatTempo, formatWeight } from '@/lib/format'
import type { Exercise } from '@/lib/types'
import { ExerciseForm } from './ExerciseForm'
import { useDeleteExercise, useExercises } from './api'

export function ExercisesPage() {
  const { data: exercises, isLoading } = useExercises()
  const del = useDeleteExercise()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Exercise | null>(null)

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (ex: Exercise) => {
    setEditing(ex)
    setFormOpen(true)
  }
  const remove = (ex: Exercise) => {
    if (
      window.confirm(
        `Delete "${ex.name}"? Past logged sets are kept in your history.`,
      )
    ) {
      del.mutate(ex.id)
    }
  }

  return (
    <>
      <PageHeader
        title="Exercises"
        subtitle="Your library of movements"
        action={
          <Button size="sm" onClick={openNew}>
            <PlusIcon size={18} /> New
          </Button>
        }
      />

      {isLoading ? (
        <CenterSpinner />
      ) : !exercises || exercises.length === 0 ? (
        <EmptyState
          icon={<DumbbellIcon size={40} />}
          title="No exercises yet"
          body="Add your first movement with its default reps, tempo and weight."
          action={
            <Button onClick={openNew}>
              <PlusIcon size={18} /> Add exercise
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {exercises.map((ex) => {
            const rating = setRating({
              reps: ex.default_reps,
              tempoMs: ex.default_tempo_ms,
              weight: ex.default_weight,
            })
            return (
              <Card key={ex.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold text-slate-100">
                      {ex.name}
                    </h3>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-slate-400">
                    {ex.default_reps} reps · {formatTempo(ex.default_tempo_ms)}/rep ·{' '}
                    {formatWeight(ex.default_weight)} · split{' '}
                    {formatSplit(ex.default_split_pct)}
                  </p>
                </div>
                <RatingBadge value={rating} size="sm" />
                <div className="flex">
                  <IconButton onClick={() => openEdit(ex)} aria-label="Edit">
                    <EditIcon size={18} />
                  </IconButton>
                  <IconButton
                    onClick={() => remove(ex)}
                    aria-label="Delete"
                    className="hover:text-red-400"
                  >
                    <TrashIcon size={18} />
                  </IconButton>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {formOpen && (
        <ExerciseForm
          open={formOpen}
          onClose={() => setFormOpen(false)}
          exercise={editing}
        />
      )}
    </>
  )
}
