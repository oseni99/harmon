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
    .select('id,audio_url,delivered_at')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()
  if (songErr || !song) return jsonError('Song not found.', 404)
  if (song.delivered_at) return json({ ok: true })
  if (!song.audio_url) return jsonError('Song audio is not ready yet.', 400)

  try {
    const queue = getHarmonyQueue()
    await queue.add('deliver_song', { songId: id }, { jobId: `deliver:${id}:${Date.now()}` })
    return json({ ok: true })
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Failed to enqueue delivery job.', 500, { details })
  }
}
