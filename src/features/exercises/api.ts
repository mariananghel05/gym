import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/auth'
import type { Exercise } from '@/lib/types'

export interface ExerciseInput {
  name: string
  default_reps: number
  default_tempo_ms: number
  default_split_pct: number
  default_weight: number
  notes?: string | null
}

const KEY = ['exercises']

export function useExercises() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Exercise[]> => {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name', { ascending: true })
      if (error) throw error
      return (data ?? []) as Exercise[]
    },
  })
}

export function useCreateExercise() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (input: ExerciseInput) => {
      const { data, error } = await supabase
        .from('exercises')
        .insert({ ...input, user_id: user?.id })
        .select()
        .single()
      if (error) throw error
      return data as Exercise
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateExercise() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: ExerciseInput & { id: string }) => {
      const { data, error } = await supabase
        .from('exercises')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Exercise
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteExercise() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('exercises').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      qc.invalidateQueries({ queryKey: ['workouts'] })
    },
  })
}
