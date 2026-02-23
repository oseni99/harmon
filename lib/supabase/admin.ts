import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getServerEnv, publicEnv } from '@/lib/env'

let cachedAdminClient: SupabaseClient | null = null

export function getSupabaseAdminClient() {
  if (cachedAdminClient) return cachedAdminClient

  const serverEnv = getServerEnv()
  cachedAdminClient = createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  return cachedAdminClient
}

