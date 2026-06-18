/** Domain types — these mirror the Supabase table rows (snake_case). */

export type Units = 'kg' | 'lb'

export interface Profile {
  id: string
  display_name: string | null
  units: Units
  created_at: string
}

export interface Exercise {
  id: string
  user_id: string
  name: string
  default_reps: number
  default_tempo_ms: number
  default_split_pct: number
  /** added external weight in kg; 0 = bodyweight */
  default_weight: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Workout {
  id: string
  user_id: string
  name: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface WorkoutItem {
  id: string
  workout_id: string
  exercise_id: string
  position: number
  target_reps: number
  target_tempo_ms: number
  target_split_pct: number
  target_weight: number
}

/** A workout item joined with its exercise (used in editors / the run screen). */
export interface WorkoutItemWithExercise extends WorkoutItem {
  exercise: Exercise | null
}

export interface Session {
  id: string
  user_id: string
  workout_id: string | null
  workout_name: string | null
  /** ISO date (YYYY-MM-DD) the session was performed */
  performed_at: string
  notes: string | null
  created_at: string
}

export interface SetLog {
  id: string
  session_id: string
  user_id: string
  exercise_id: string | null
  exercise_name: string
  reps: number
  tempo_ms: number
  split_pct: number
  weight: number
  rating: number
  position: number
  created_at: string
}
