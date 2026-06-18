import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { SessionWithLogs } from './compute'

/** All sessions with their set logs — the basis for every statistic and graph. */
export function useTrainingData() {
  return useQuery({
    queryKey: ['training-data'],
    queryFn: async (): Promise<SessionWithLogs[]> => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*, set_logs(*)')
        .order('performed_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as SessionWithLogs[]
    },
  })
}
