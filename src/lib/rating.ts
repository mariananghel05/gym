/**
 * Effort "rating" — the single source of truth for the whole app.
 *
 * Used both for the LIVE preview while editing and for the value stored on each
 * performed set, so previews always match saved statistics.
 *
 * Model (confirmed with the user):
 *   - `weight` is the *added* external weight in kg. 0 = pure bodyweight, which
 *     contributes no load term (effort comes from reps x tempo). Added weight
 *     scales the effort up (e.g. weighted pull-ups / dips).
 *   - Slower reps (larger tempoMs) = more time under tension = more effort.
 *   - The two-phase metronome "split" is pacing only and does NOT affect rating
 *     (total time under tension = tempoMs is unchanged), so it is not an input here.
 *
 * The numbers are intentionally relative ("not definitive"), so the two constants
 * below are easy to tune.
 */

/** ms of a "normal" rep that maps to a tempo factor of 1.0 (a 2-second rep). */
export const T_REF = 2000
/** kg of added weight that roughly doubles effort vs. bodyweight. */
export const W_REF = 20

export interface SetInput {
  /** number of repetitions */
  reps: number
  /** metronome time for one full rep, in milliseconds */
  tempoMs: number
  /** added external weight in kg; 0 means bodyweight */
  weight: number
}

/** Effort rating for a single set. Returns 0 for empty/invalid input. */
export function setRating({ reps, tempoMs, weight }: SetInput): number {
  if (!Number.isFinite(reps) || !Number.isFinite(tempoMs)) return 0
  if (reps <= 0 || tempoMs <= 0) return 0
  const tempoFactor = tempoMs / T_REF // slower rep => higher
  const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0
  const loadFactor = 1 + safeWeight / W_REF // added weight scales up
  return reps * tempoFactor * loadFactor
}

/** Sum of set ratings — used for workout totals, per-day, per-exercise rollups. */
export function sumRatings(sets: SetInput[]): number {
  return sets.reduce((sum, s) => sum + setRating(s), 0)
}

/** Total reps across a list of sets. */
export function totalReps(sets: Array<Pick<SetInput, 'reps'>>): number {
  return sets.reduce((sum, s) => sum + (s.reps > 0 ? s.reps : 0), 0)
}

/** Total time under tension, in ms (reps x tempo, summed). */
export function timeUnderTensionMs(
  sets: Array<Pick<SetInput, 'reps' | 'tempoMs'>>,
): number {
  return sets.reduce(
    (sum, s) => sum + (s.reps > 0 ? s.reps : 0) * (s.tempoMs > 0 ? s.tempoMs : 0),
    0,
  )
}
