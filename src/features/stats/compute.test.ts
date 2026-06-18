import { describe, it, expect } from 'vitest'
import {
  flatten,
  dailySeries,
  sessionSeries,
  personalBests,
  streakDays,
  totals,
  type SessionWithLogs,
} from './compute'
import type { SetLog } from '@/lib/types'

function log(partial: Partial<SetLog>): SetLog {
  return {
    id: crypto.randomUUID(),
    session_id: 's',
    user_id: 'u',
    exercise_id: 'e1',
    exercise_name: 'Pull-up',
    reps: 10,
    tempo_ms: 2000,
    split_pct: 0.5,
    weight: 0,
    rating: 10,
    position: 0,
    created_at: '',
    ...partial,
  }
}

function session(date: string, logs: SetLog[]): SessionWithLogs {
  return {
    id: crypto.randomUUID(),
    user_id: 'u',
    workout_id: null,
    workout_name: 'Push',
    performed_at: date,
    notes: null,
    created_at: '',
    set_logs: logs,
  }
}

describe('stats compute', () => {
  const sessions = [
    session('2026-06-10', [log({ rating: 10 }), log({ rating: 16, reps: 8 })]),
    session('2026-06-11', [
      log({ rating: 20, weight: 20, exercise_id: 'e2', exercise_name: 'Dip' }),
    ]),
  ]
  const entries = flatten(sessions)

  it('flattens set logs with their session date', () => {
    expect(entries).toHaveLength(3)
    expect(entries[0].date).toBe('2026-06-10')
  })

  it('dailySeries sums rating per day', () => {
    const series = dailySeries(entries)
    expect(series).toEqual([
      { date: '2026-06-10', rating: 26 },
      { date: '2026-06-11', rating: 20 },
    ])
  })

  it('sessionSeries gives one point per session', () => {
    expect(sessionSeries(sessions).map((p) => p.rating)).toEqual([26, 20])
  })

  it('personalBests picks the best set per exercise', () => {
    const pbs = personalBests(entries)
    const pullup = pbs.find((p) => p.name === 'Pull-up')!
    expect(pullup.bestRating).toBe(16)
    const dip = pbs.find((p) => p.name === 'Dip')!
    expect(dip.maxWeight).toBe(20)
  })

  it('totals aggregates across the data set', () => {
    const t = totals(sessions, entries)
    expect(t.sessions).toBe(2)
    expect(t.reps).toBe(10 + 8 + 10)
    expect(t.rating).toBe(46)
    expect(t.days).toBe(2)
  })

  it('streakDays counts consecutive days ending today/yesterday', () => {
    const today = new Date()
    const iso = (offset: number) => {
      const d = new Date(today)
      d.setDate(d.getDate() - offset)
      return d.toISOString().slice(0, 10)
    }
    expect(streakDays([iso(0), iso(1), iso(2)])).toBe(3)
    expect(streakDays([iso(1), iso(2)])).toBe(2) // counts from yesterday
    expect(streakDays([iso(5)])).toBe(0) // too old
    expect(streakDays([])).toBe(0)
  })
})
