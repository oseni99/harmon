import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { getHarmonyQueue } from '@/lib/queue'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error } = await admin
    .from('songs')
    .select('status,audio_url')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (error || !song) return jsonError('Song not found.', 404)

  const url = new URL(req.url)
  const jobId = url.searchParams.get('jobId')

  if (!jobId) {
    return json({ status: song.status, audioUrl: song.audio_url })
  }

  try {
    const queue = getHarmonyQueue()
    const job = await queue.getJob(jobId)
    if (!job) return json({ status: song.status, audioUrl: song.audio_url, job: null })

    const state = await job.getState()
    const progress = job.progress
    return json({ status: song.status, audioUrl: song.audio_url, job: { state, progress } })
  } catch {
    return json({ status: song.status, audioUrl: song.audio_url })
  }
}
