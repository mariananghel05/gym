import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/auth'
import type { Workout, WorkoutItem, WorkoutItemWithExercise } from '@/lib/types'

export interface WorkoutItemInput {
  exercise_id: string
  target_reps: number
  target_tempo_ms: number
  target_split_pct: number
  target_weight: number
}

export interface WorkoutWithItems extends Workout {
  workout_items: WorkoutItem[]
}

export interface WorkoutDetail extends Workout {
  workout_items: WorkoutItemWithExercise[]
}

export function useWorkouts() {
  return useQuery({
    queryKey: ['workouts'],
    queryFn: async (): Promise<WorkoutWithItems[]> => {
      const { data, error } = await supabase
        .from('workouts')
        .select('*, workout_items(*)')
        .order('updated_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as WorkoutWithItems[]
    },
  })
}

export function useWorkout(id: string | undefined) {
  return useQuery({
    queryKey: ['workout', id],
    enabled: Boolean(id) && id !== 'new',
    queryFn: async (): Promise<WorkoutDetail> => {
      const { data, error } = await supabase
        .from('workouts')
        .select('*, workout_items(*, exercise:exercises(*))')
        .eq('id', id)
        .order('position', { foreignTable: 'workout_items', ascending: true })
        .single()
      if (error) throw error
      return data as WorkoutDetail
    },
  })
}

/** Create or update a workout AND replace its full ordered item list. */
export function useSaveWorkout() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (input: {
      id?: string
      name: string
      notes: string | null
      items: WorkoutItemInput[]
    }): Promise<string> => {
      let workoutId = input.id
      if (!workoutId) {
        const { data, error } = await supabase
          .from('workouts')
          .insert({ name: input.name, notes: input.notes, user_id: user?.id })
          .select()
          .single()
        if (error) throw error
        workoutId = (data as Workout).id
      } else {
        const { error } = await supabase
          .from('workouts')
          .update({
            name: input.name,
            notes: input.notes,
            updated_at: new Date().toISOString(),
          })
          .eq('id', workoutId)
        if (error) throw error
      }

      const { error: delErr } = await supabase
        .from('workout_items')
        .delete()
        .eq('workout_id', workoutId)
      if (delErr) throw delErr

      if (input.items.length > 0) {
        const rows = input.items.map((it, i) => ({
          ...it,
          workout_id: workoutId,
          position: i,
        }))
        const { error: insErr } = await supabase
          .from('workout_items')
          .insert(rows)
        if (insErr) throw insErr
      }
      return workoutId
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['workouts'] })
      qc.invalidateQueries({ queryKey: ['workout', id] })
    },
  })
}

export function useDeleteWorkout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('workouts').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workouts'] }),
  })
}
