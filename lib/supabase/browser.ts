import { createClient } from '@supabase/supabase-js'
import { publicEnv } from '@/lib/env'

export function createSupabaseBrowserClient(accessToken: string) {
  const client = createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  })

  // Ensure Realtime receives the JWT (required for realtime RLS)
  client.realtime.setAuth(accessToken)
  return client
}

