import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { getHarmonyQueue } from '@/lib/queue'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const body = (await req.json().catch(() => ({}))) as { dropAt?: string }
  const dropAt = body.dropAt ? new Date(body.dropAt) : null
  if (!dropAt || Number.isNaN(dropAt.getTime())) {
    return jsonError('Invalid dropAt timestamp.', 400)
  }

  const { data: song, error: songErr } = await admin
    .from('songs')
    .select('id')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()
  if (songErr || !song) return jsonError('Song not found.', 404)

  const { error: updateErr } = await admin
    .from('songs')
    .update({ drop_at: dropAt.toISOString() })
    .eq('id', id)
    .eq('user_id', supabaseUserId)

  if (updateErr) return jsonError('Failed to schedule song.', 500, { details: updateErr.message })

  try {
    const queue = getHarmonyQueue()
    const delayMs = Math.max(0, dropAt.getTime() - Date.now())
    await queue.add('deliver_song', { songId: id }, { jobId: `deliver:${id}`, delay: delayMs })
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Failed to enqueue delivery job.', 500, { details })
  }

  await admin.from('activity').insert({
    user_id: supabaseUserId,
    song_id: id,
    type: 'drop_scheduled',
    metadata: { dropAt: dropAt.toISOString() },
  })

  return json({ ok: true })
}
