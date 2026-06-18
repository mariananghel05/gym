import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/app/Layout'
import {
  Card,
  CenterSpinner,
  EmptyState,
  RatingBadge,
} from '@/components/ui'
import { ChevronRightIcon, ListIcon, PlayIcon } from '@/components/Icon'
import { sumRatings } from '@/lib/rating'
import { useWorkouts } from '@/features/workouts/api'

export function RunPickerPage() {
  const { data: workouts, isLoading } = useWorkouts()
  const navigate = useNavigate()

  return (
    <>
      <PageHeader title="Start a session" subtitle="Pick a workout to run" />

      <Card
        className="mb-4 flex items-center gap-3 border-indigo-500/40 bg-indigo-500/10"
        onClick={() => navigate('/run/free')}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white">
          <PlayIcon size={20} />
        </span>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-100">Free session</h3>
          <p className="text-sm text-slate-400">
            Add exercises on the fly with the metronome
          </p>
        </div>
        <ChevronRightIcon size={20} className="text-slate-500" />
      </Card>

      {isLoading ? (
        <CenterSpinner />
      ) : !workouts || workouts.length === 0 ? (
        <EmptyState
          icon={<ListIcon size={40} />}
          title="No workouts to run"
          body="Create a workout first, or start a free session above."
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
              <Card
                key={w.id}
                className="flex items-center gap-3"
                onClick={() => navigate(`/run/${w.id}`)}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-slate-100">
                    {w.name}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {w.workout_items.length} exercises
                  </p>
                </div>
                <RatingBadge value={total} size="sm" />
                <ChevronRightIcon size={20} className="text-slate-500" />
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
