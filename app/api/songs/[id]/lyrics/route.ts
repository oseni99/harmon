import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const body = (await req.json().catch(() => ({}))) as { selectedLyrics?: unknown }
  if (!body.selectedLyrics) return jsonError('Missing selectedLyrics.', 400)

  const { error: updateErr } = await admin
    .from('songs')
    .update({ selected_lyrics: body.selectedLyrics })
    .eq('id', id)
    .eq('user_id', supabaseUserId)

  if (updateErr) return jsonError('Failed to save lyrics.', 500, { details: updateErr.message })

  await admin.from('activity').insert({
    user_id: supabaseUserId,
    song_id: id,
    type: 'lyrics_edited',
    metadata: {},
  })

  return json({ selectedLyrics: body.selectedLyrics })
}
