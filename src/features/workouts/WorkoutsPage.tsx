import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/app/Layout'
import {
  Button,
  Card,
  CenterSpinner,
  EmptyState,
  IconButton,
  RatingBadge,
} from '@/components/ui'
import { ListIcon, PlayIcon, PlusIcon, TrashIcon } from '@/components/Icon'
import { sumRatings } from '@/lib/rating'
import { useDeleteWorkout, useWorkouts } from './api'

export function WorkoutsPage() {
  const { data: workouts, isLoading } = useWorkouts()
  const del = useDeleteWorkout()
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        title="Workouts"
        subtitle="Ordered routines with target sets"
        action={
          <Button size="sm" onClick={() => navigate('/workouts/new')}>
            <PlusIcon size={18} /> New
          </Button>
        }
      />

      {isLoading ? (
        <CenterSpinner />
      ) : !workouts || workouts.length === 0 ? (
        <EmptyState
          icon={<ListIcon size={40} />}
          title="No workouts yet"
          body="Group exercises into a routine and set a target for each."
          action={
            <Button onClick={() => navigate('/workouts/new')}>
              <PlusIcon size={18} /> Create workout
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {workouts.map((w) => {
            const total = sumRatings(
              w.workout_items.map((it) => ({
                reps: it.target_reps,
                tempoMs: it.target_tempo_ms,
                weight: it.target_weight,
              })),
            )
            return (
              <Card key={w.id} className="flex items-center gap-3">
                <div
                  className="min-w-0 flex-1 cursor-pointer"
                  onClick={() => navigate(`/workouts/${w.id}`)}
                >
                  <h3 className="truncate font-semibold text-slate-100">
                    {w.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-400">
                    {w.workout_items.length}{' '}
                    {w.workout_items.length === 1 ? 'exercise' : 'exercises'}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <RatingBadge value={total} size="sm" />
                </div>
                <div className="flex">
                  <IconButton
                    onClick={() => navigate(`/run/${w.id}`)}
                    aria-label="Run"
                    className="text-indigo-400 hover:bg-indigo-500/10"
                  >
                    <PlayIcon size={18} />
                  </IconButton>
                  <IconButton
                    onClick={() => {
                      if (window.confirm(`Delete workout "${w.name}"?`))
                        del.mutate(w.id)
                    }}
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
    </>
  )
}
