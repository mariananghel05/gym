import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/auth'
import type { Session, SetLog } from '@/lib/types'
import { todayISO } from '@/lib/format'

export interface SetLogInput {
  exercise_id: string | null
  exercise_name: string
  reps: number
  tempo_ms: number
  split_pct: number
  weight: number
  rating: number
  position: number
}

export function useCreateSession() {
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (input: {
      workout_id: string | null
      workout_name: string | null
    }): Promise<Session> => {
      const { data, error } = await supabase
        .from('sessions')
        .insert({
          user_id: user?.id,
          workout_id: input.workout_id,
          workout_name: input.workout_name,
          performed_at: todayISO(),
        })
        .select()
        .single()
      if (error) throw error
      return data as Session
    },
  })
}

export function useLogSet() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (
      input: SetLogInput & { session_id: string },
    ): Promise<SetLog> => {
      const { data, error } = await supabase
        .from('set_logs')
        .insert({ ...input, user_id: user?.id })
        .select()
        .single()
      if (error) throw error
      return data as SetLog
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['training-data'] })
    },
  })
}

/** Delete a session (and its set_logs via cascade) — used to abandon an empty run. */
export function useDeleteSession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('sessions').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['training-data'] }),
  })
}
