import { createClient } from '@supabase/supabase-js'
import { workerEnv } from './env'

export const supabaseAdmin = createClient(workerEnv.NEXT_PUBLIC_SUPABASE_URL, workerEnv.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

