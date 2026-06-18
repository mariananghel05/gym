import { describe, it, expect } from 'vitest'
import {
  setRating,
  sumRatings,
  totalReps,
  timeUnderTensionMs,
  T_REF,
  W_REF,
} from './rating'

describe('setRating', () => {
  it('bodyweight at the reference tempo equals rep count', () => {
    // tempoFactor = 1, loadFactor = 1 -> rating === reps
    expect(setRating({ reps: 10, tempoMs: T_REF, weight: 0 })).toBe(10)
  })

  it('slower tempo increases effort (time under tension)', () => {
    const fast = setRating({ reps: 10, tempoMs: 1000, weight: 0 })
    const slow = setRating({ reps: 10, tempoMs: 4000, weight: 0 })
    expect(slow).toBeGreaterThan(fast)
    // 4000ms is 2x the reference -> factor 2 -> rating 20
    expect(slow).toBe(20)
    expect(fast).toBe(5)
  })

  it('added weight scales effort up; W_REF added doubles bodyweight effort', () => {
    const bodyweight = setRating({ reps: 10, tempoMs: T_REF, weight: 0 })
    const loaded = setRating({ reps: 10, tempoMs: T_REF, weight: W_REF })
    expect(loaded).toBe(bodyweight * 2)
  })

  it('weight 0 (bodyweight) adds no load term', () => {
    // pure bodyweight rating depends only on reps x tempo
    expect(setRating({ reps: 8, tempoMs: 3000, weight: 0 })).toBe(8 * (3000 / T_REF))
  })

  it('returns 0 for invalid / empty input', () => {
    expect(setRating({ reps: 0, tempoMs: 2000, weight: 10 })).toBe(0)
    expect(setRating({ reps: 10, tempoMs: 0, weight: 10 })).toBe(0)
    expect(setRating({ reps: -5, tempoMs: 2000, weight: 0 })).toBe(0)
    expect(setRating({ reps: NaN, tempoMs: 2000, weight: 0 })).toBe(0)
  })

  it('treats negative weight as bodyweight (no negative load)', () => {
    expect(setRating({ reps: 5, tempoMs: T_REF, weight: -10 })).toBe(5)
  })
})

describe('aggregations', () => {
  const sets = [
    { reps: 10, tempoMs: 2000, weight: 0 }, // 10
    { reps: 5, tempoMs: 2000, weight: 20 }, // 5 * 1 * 2 = 10
    { reps: 8, tempoMs: 4000, weight: 0 }, // 8 * 2 * 1 = 16
  ]

  it('sumRatings adds set ratings', () => {
    expect(sumRatings(sets)).toBe(36)
  })

  it('totalReps adds reps', () => {
    expect(totalReps(sets)).toBe(23)
  })

  it('timeUnderTensionMs multiplies reps by tempo', () => {
    expect(timeUnderTensionMs(sets)).toBe(10 * 2000 + 5 * 2000 + 8 * 4000)
  })
})
