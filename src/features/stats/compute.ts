import type { Session, SetLog } from '@/lib/types'

export interface SessionWithLogs extends Session {
  set_logs: SetLog[]
}

export interface LogEntry {
  date: string
  session_id: string
  workout_name: string | null
  exercise_key: string
  exercise_name: string
  reps: number
  tempo_ms: number
  weight: number
  rating: number
}

/** Stable grouping key for an exercise that survives deletion (falls back to name). */
const keyOf = (log: SetLog) =>
  log.exercise_id ? `id:${log.exercise_id}` : `name:${log.exercise_name}`

export function flatten(sessions: SessionWithLogs[]): LogEntry[] {
  const out: LogEntry[] = []
  for (const s of sessions) {
    for (const log of s.set_logs ?? []) {
      out.push({
        date: s.performed_at,
        session_id: s.id,
        workout_name: s.workout_name,
        exercise_key: keyOf(log),
        exercise_name: log.exercise_name,
        reps: log.reps,
        tempo_ms: log.tempo_ms,
        weight: log.weight,
        rating: Number(log.rating) || 0,
      })
    }
  }
  return out
}

export interface DayPoint {
  date: string
  rating: number
}

/** Total effort per day, ascending by date. */
export function dailySeries(entries: LogEntry[]): DayPoint[] {
  const map = new Map<string, number>()
  for (const e of entries) map.set(e.date, (map.get(e.date) ?? 0) + e.rating)
  return [...map.entries()]
    .map(([date, rating]) => ({ date, rating }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Daily effort for one exercise (by its grouping key), ascending by date. */
export function exerciseSeries(
  entries: LogEntry[],
  exerciseKey: string,
): DayPoint[] {
  return dailySeries(entries.filter((e) => e.exercise_key === exerciseKey))
}

export interface SessionPoint {
  date: string
  name: string
  rating: number
}

/** One point per performed session (a workout instance), ascending by date. */
export function sessionSeries(sessions: SessionWithLogs[]): SessionPoint[] {
  return sessions
    .map((s) => ({
      date: s.performed_at,
      name: s.workout_name ?? 'Session',
      rating: (s.set_logs ?? []).reduce(
        (sum, l) => sum + (Number(l.rating) || 0),
        0,
      ),
    }))
    .filter((p) => p.rating > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export interface PersonalBest {
  key: string
  name: string
  bestRating: number
  bestReps: number
  maxWeight: number
  bestSetLabel: string
}

/** Best single set (by rating) plus secondary bests, per exercise. */
export function personalBests(entries: LogEntry[]): PersonalBest[] {
  const groups = new Map<string, LogEntry[]>()
  for (const e of entries) {
    const arr = groups.get(e.exercise_key) ?? []
    arr.push(e)
    groups.set(e.exercise_key, arr)
  }
  const out: PersonalBest[] = []
  for (const [key, arr] of groups) {
    const best = arr.reduce((a, b) => (b.rating > a.rating ? b : a))
    out.push({
      key,
      name: best.exercise_name,
      bestRating: best.rating,
      bestReps: arr.reduce((m, e) => Math.max(m, e.reps), 0),
      maxWeight: arr.reduce((m, e) => Math.max(m, e.weight), 0),
      bestSetLabel: `${best.reps} reps · ${(best.tempo_ms / 1000).toFixed(1)}s${
        best.weight > 0 ? ` · ${best.weight}kg` : ''
      }`,
    })
  }
  return out.sort((a, b) => b.bestRating - a.bestRating)
}

/** Consecutive-day streak ending today (or yesterday) from a set of session dates. */
export function streakDays(dates: string[]): number {
  const set = new Set(dates)
  if (set.size === 0) return 0
  const d = new Date()
  const iso = (x: Date) => x.toISOString().slice(0, 10)
  // Allow the streak to count if today has no session yet but yesterday did.
  if (!set.has(iso(d))) d.setDate(d.getDate() - 1)
  let streak = 0
  while (set.has(iso(d))) {
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export interface Totals {
  sessions: number
  reps: number
  rating: number
  timeUnderTensionMs: number
  days: number
}

export function totals(
  sessions: SessionWithLogs[],
  entries: LogEntry[],
): Totals {
  return {
    sessions: sessions.length,
    reps: entries.reduce((s, e) => s + e.reps, 0),
    rating: entries.reduce((s, e) => s + e.rating, 0),
    timeUnderTensionMs: entries.reduce((s, e) => s + e.reps * e.tempo_ms, 0),
    days: new Set(entries.map((e) => e.date)).size,
  }
}

export interface ExerciseOption {
  key: string
  name: string
}

export function exerciseOptions(entries: LogEntry[]): ExerciseOption[] {
  const map = new Map<string, string>()
  for (const e of entries) map.set(e.exercise_key, e.exercise_name)
  return [...map.entries()]
    .map(([key, name]) => ({ key, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export interface DayBreakdown {
  date: string
  total: number
  byExercise: { name: string; rating: number; reps: number; sets: number }[]
}

/** Per-day breakdown, newest first — powers the "tap a day" detail. */
export function dayBreakdowns(entries: LogEntry[]): DayBreakdown[] {
  const byDate = new Map<string, LogEntry[]>()
  for (const e of entries) {
    const arr = byDate.get(e.date) ?? []
    arr.push(e)
    byDate.set(e.date, arr)
  }
  const days: DayBreakdown[] = []
  for (const [date, arr] of byDate) {
    const exMap = new Map<
      string,
      { name: string; rating: number; reps: number; sets: number }
    >()
    for (const e of arr) {
      const row = exMap.get(e.exercise_key) ?? {
        name: e.exercise_name,
        rating: 0,
        reps: 0,
        sets: 0,
      }
      row.rating += e.rating
      row.reps += e.reps
      row.sets += 1
      exMap.set(e.exercise_key, row)
    }
    days.push({
      date,
      total: arr.reduce((s, e) => s + e.rating, 0),
      byExercise: [...exMap.values()].sort((a, b) => b.rating - a.rating),
    })
  }
  return days.sort((a, b) => b.date.localeCompare(a.date))
}
