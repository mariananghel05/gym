import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * True only when real credentials are present. When false the app shows a
 * friendly setup screen instead of crashing, so the project still builds and
 * runs before a Supabase project has been wired up.
 */
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = createClient(
  // `||` (not `??`) so empty-string env values — e.g. an unset CI secret, which
  // GitHub injects as "" — also fall back to the placeholder and show SetupNotice
  // instead of throwing "supabaseUrl is required".
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)
