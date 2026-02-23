import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => {
    return Promise.reject(new Error('Unauthorized'))
  })

  const body = (await req.json().catch(() => ({}))) as { sessionId?: string }
  const sessionId = body.sessionId?.trim()
  if (!sessionId) {
    return jsonError('Missing sessionId.', 400)
  }

  const { data: session, error } = await admin
    .from('biographer_sessions')
    .select('id,memories_captured,memory_object')
    .eq('id', sessionId)
    .eq('user_id', supabaseUserId)
    .single()

  if (error) {
    return jsonError('Biographer session not found.', 404)
  }

  const captured = typeof session.memories_captured === 'number' ? session.memories_captured : 0
  if (captured < 4) {
    return jsonError('Please capture at least 4 memories before continuing.', 400, { memoriesCaptured: captured })
  }

  const { error: updateErr } = await admin
    .from('biographer_sessions')
    .update({ finalized: true })
    .eq('id', sessionId)
    .eq('user_id', supabaseUserId)

  if (updateErr) {
    return jsonError('Failed to finalize biographer session.', 500, { details: updateErr.message })
  }

  return json({ memoryObject: session.memory_object })
}

