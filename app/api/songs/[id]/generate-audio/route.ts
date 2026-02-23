import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { getHarmonyQueue } from '@/lib/queue'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error: songErr } = await admin
    .from('songs')
    .select('id')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (songErr || !song) return jsonError('Song not found.', 404)

  try {
    const queue = getHarmonyQueue()
    const job = await queue.add('generate_audio', { songId: id })

    await admin
      .from('songs')
      .update({ status: 'mastering' })
      .eq('id', id)
      .eq('user_id', supabaseUserId)

    return json({ jobId: job.id })
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Failed to enqueue audio generation.', 500, { details })
  }
}
