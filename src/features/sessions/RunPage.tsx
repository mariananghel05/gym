import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Modal } from '@/components/Modal'
import { NumberStepper } from '@/components/NumberStepper'
import {
  Button,
  Card,
  CenterSpinner,
  IconButton,
  RatingBadge,
} from '@/components/ui'
import { cn } from '@/lib/cn'
import {
  CheckIcon,
  ChevronLeftIcon,
  PlayIcon,
  PlusIcon,
  StopIcon,
  TrophyIcon,
} from '@/components/Icon'
import { setRating } from '@/lib/rating'
import { bpmFromMs } from '@/lib/metronome'
import { formatRating, formatSplit, formatWeight } from '@/lib/format'
import { useMetronome } from '@/lib/useMetronome'
import { useWorkout } from '@/features/workouts/api'
import { useExercises } from '@/features/exercises/api'
import type { Exercise } from '@/lib/types'
import { useCreateSession, useLogSet } from './api'

interface RunItem {
  key: string
  exercise_id: string | null
  exercise_name: string
  reps: number
  tempoMs: number
  splitPct: number
  weight: number
}

export function RunPage() {
  const { workoutId } = useParams<{ workoutId: string }>()
  const isFree = workoutId === 'free'
  const navigate = useNavigate()
  const { data: workout, isLoading } = useWorkout(isFree ? undefined : workoutId)

  const metro = useMetronome()
  const createSession = useCreateSession()
  const logSet = useLogSet()

  const [items, setItems] = useState<RunItem[]>([])
  const [index, setIndex] = useState(0)
  const [liveReps, setLiveReps] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sessionRating, setSessionRating] = useState(0)
  const [loggedCount, setLoggedCount] = useState(0)
  const [finished, setFinished] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [repsKey, setRepsKey] = useState<string | null>(null)
  const wakeRef = useRef<WakeLockSentinel | null>(null)

  // Build the planned item list once the workout loads (render-phase, not an effect).
  if (!isFree && !loaded && workout) {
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

  const current = items[index] as RunItem | undefined

  // When the current exercise changes, default performed reps to its target.
  if (current && current.key !== repsKey) {
    setRepsKey(current.key)
    setLiveReps(current.reps)
  }

  // Best-effort screen wake lock while the metronome runs.
  useEffect(() => {
    async function manage() {
      try {
        if (metro.running && 'wakeLock' in navigator) {
          wakeRef.current = await navigator.wakeLock.request('screen')
        } else {
          await wakeRef.current?.release()
          wakeRef.current = null
        }
      } catch {
        /* wake lock is optional */
      }
    }
    manage()
  }, [metro.running])

  const displayReps = metro.running ? metro.reps : liveReps
  const liveRating = current
    ? setRating({
        reps: displayReps,
        tempoMs: current.tempoMs,
        weight: current.weight,
      })
    : 0

  const updateCurrent = (patch: Partial<RunItem>) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    )
    if (patch.tempoMs) metro.setTempo(patch.tempoMs)
    if (patch.splitPct) metro.setSplit(patch.splitPct)
  }

  const toggleMetro = () => {
    if (!current) return
    if (metro.running) {
      metro.stop()
      setLiveReps(metro.reps)
    } else {
      void metro.start(current.tempoMs, current.splitPct)
    }
  }

  async function logCurrent() {
    if (!current) return
    if (metro.running) {
      metro.stop()
    }
    const reps = metro.running ? metro.reps : liveReps
    const rating = setRating({ reps, tempoMs: current.tempoMs, weight: current.weight })
    try {
      let sid = sessionId
      if (!sid) {
        const session = await createSession.mutateAsync({
          workout_id: isFree ? null : (workoutId ?? null),
          workout_name: isFree ? 'Free session' : (workout?.name ?? null),
        })
        sid = session.id
        setSessionId(sid)
      }
      await logSet.mutateAsync({
        session_id: sid,
        exercise_id: current.exercise_id,
        exercise_name: current.exercise_name,
        reps,
        tempo_ms: current.tempoMs,
        split_pct: current.splitPct,
        weight: current.weight,
        rating,
        position: loggedCount,
      })
      setSessionRating((r) => r + rating)
      setLoggedCount((c) => c + 1)

      // advance
      const next = index + 1
      if (next < items.length) {
        setIndex(next)
      } else if (!isFree) {
        setFinished(true)
      } else {
        // free mode: stay, prompt to add the next exercise
        setIndex(next)
        setPickerOpen(true)
      }
    } catch {
      /* mutation surfaces its own error state; keep the run alive */
    }
  }

  const addFromExercise = (ex: Exercise) => {
    const item: RunItem = {
      key: crypto.randomUUID(),
      exercise_id: ex.id,
      exercise_name: ex.name,
      reps: ex.default_reps,
      tempoMs: ex.default_tempo_ms,
      splitPct: ex.default_split_pct,
      weight: ex.default_weight,
    }
    setItems((prev) => {
      const next = [...prev]
      next[index] = item
      return next
    })
    setPickerOpen(false)
  }

  const busy = createSession.isPending || logSet.isPending

  if (!isFree && isLoading) return <CenterSpinner />

  if (finished) {
    return <Completion total={sessionRating} sets={loggedCount} onDone={() => navigate('/')} />
  }

  return (
    <div className="pb-24">
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconButton
            onClick={() => {
              metro.stop()
              navigate(-1)
            }}
            aria-label="Back"
          >
            <ChevronLeftIcon size={22} />
          </IconButton>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-50">
              {isFree ? 'Free session' : (workout?.name ?? 'Workout')}
            </h1>
            <p className="text-xs text-slate-400">
              {items.length > 0 && index < items.length
                ? `Exercise ${index + 1}${isFree ? '' : ` of ${items.length}`}`
                : 'Add an exercise'}
            </p>
          </div>
        </div>
        {loggedCount > 0 && (
          <Button size="sm" variant="secondary" onClick={() => setFinished(true)}>
            Finish
          </Button>
        )}
      </header>

      {!current ? (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-slate-300">
            {loggedCount > 0
              ? 'Add another exercise or finish your session.'
              : 'Pick an exercise to begin.'}
          </p>
          <Button onClick={() => setPickerOpen(true)}>
            <PlusIcon size={18} /> Add exercise
          </Button>
        </Card>
      ) : (
        <>
          {/* Metronome card */}
          <Card className="mb-4 text-center">
            <h2 className="text-lg font-semibold text-slate-100">
              {current.exercise_name}
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Target {current.reps} reps · {formatWeight(current.weight)} · split{' '}
              {formatSplit(current.splitPct)}
            </p>

            {/* Phase indicator */}
            <div className="mx-auto my-5 flex max-w-[220px] gap-2">
              <PhaseBar active={metro.running && metro.phase === 1} tick={metro.tick} />
              <PhaseBar
                active={metro.running && metro.phase === 2}
                tick={metro.tick}
                accent
              />
            </div>

            {/* Rep counter */}
            <div
              className={cn(
                'mx-auto flex h-32 w-32 flex-col items-center justify-center rounded-full border-4 transition-colors',
                metro.running && metro.lastBeat === 'end'
                  ? 'border-indigo-400'
                  : 'border-slate-700',
              )}
            >
              <span className="text-5xl font-black tabular-nums text-slate-50">
                {displayReps}
              </span>
              <span className="text-xs uppercase tracking-wide text-slate-500">
                reps
              </span>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-400">
              <span>{bpmFromMs(current.tempoMs)} reps/min</span>
              <span>·</span>
              <RatingBadge value={liveRating} size="sm" />
            </div>

            <Button
              size="lg"
              variant={metro.running ? 'danger' : 'primary'}
              className="mt-4 w-full"
              onClick={toggleMetro}
            >
              {metro.running ? (
                <>
                  <StopIcon size={20} /> Stop
                </>
              ) : (
                <>
                  <PlayIcon size={20} /> Start metronome
                </>
              )}
            </Button>
          </Card>

          {/* Live adjust */}
          <Card className="mb-4 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Adjust live
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Labeled label="Reps done">
                <NumberStepper
                  value={displayReps}
                  onChange={setLiveReps}
                  step={1}
                  min={0}
                />
              </Labeled>
              <Labeled label="Tempo">
                <NumberStepper
                  value={current.tempoMs / 1000}
                  onChange={(s) => updateCurrent({ tempoMs: Math.round(s * 1000) })}
                  step={0.5}
                  min={0.5}
                  decimals={1}
                  suffix="s"
                />
              </Labeled>
              <Labeled label="Weight">
                <NumberStepper
                  value={current.weight}
                  onChange={(weight) => updateCurrent({ weight })}
                  step={2.5}
                  min={0}
                  decimals={1}
                  suffix="kg"
                />
              </Labeled>
              <Labeled label={`Split ${formatSplit(current.splitPct)}`}>
                <div className="flex h-[46px] items-center rounded-xl border border-slate-600 bg-slate-900/60 px-3">
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={5}
                    value={Math.round(current.splitPct * 100)}
                    onChange={(e) =>
                      updateCurrent({ splitPct: parseInt(e.target.value, 10) / 100 })
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>
              </Labeled>
            </div>
          </Card>

          <Button
            size="lg"
            className="w-full"
            onClick={logCurrent}
            disabled={busy}
          >
            <CheckIcon size={20} />
            {busy
              ? 'Saving…'
              : index + 1 >= items.length && !isFree
                ? 'Log set & finish'
                : 'Log set & next'}
          </Button>
        </>
      )}

      {sessionRating > 0 && (
        <p className="mt-4 text-center text-sm text-slate-400">
          Session so far: {loggedCount} sets ·{' '}
          <span className="font-semibold text-indigo-300">
            {formatRating(sessionRating)}
          </span>{' '}
          rating
        </p>
      )}

      <RunExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={addFromExercise}
      />
    </div>
  )
}

function PhaseBar({
  active,
  accent,
}: {
  active: boolean
  tick: number
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'h-2 flex-1 rounded-full transition-colors',
        active
          ? accent
            ? 'bg-pink-400'
            : 'bg-indigo-400'
          : 'bg-slate-700',
      )}
    />
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      {children}
    </div>
  )
}

function Completion({
  total,
  sets,
  onDone,
}: {
  total: number
  sets: number
  onDone: () => void
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-300">
        <TrophyIcon size={40} />
      </span>
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Session complete</h1>
        <p className="mt-1 text-slate-400">{sets} sets logged</p>
      </div>
      <RatingBadge value={total} size="lg" />
      <Button size="lg" onClick={onDone} className="mt-2">
        Done
      </Button>
    </div>
  )
}

function RunExercisePicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean
  onClose: () => void
  onPick: (ex: Exercise) => void
}) {
  const { data: exercises, isLoading } = useExercises()
  const sorted = useMemo(() => exercises ?? [], [exercises])
  return (
    <Modal open={open} onClose={onClose} title="Choose exercise">
      {isLoading ? (
        <CenterSpinner />
      ) : sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          No exercises yet — add some on the Exercises tab.
        </p>
      ) : (
        <div className="space-y-2">
          {sorted.map((ex) => (
            <button
              key={ex.id}
              onClick={() => onPick(ex)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-left hover:border-indigo-500"
            >
              <span className="font-medium text-slate-100">{ex.name}</span>
              <span className="text-xs text-slate-400">{ex.default_reps} reps</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}
