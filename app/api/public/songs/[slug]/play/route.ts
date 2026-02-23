import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const admin = getSupabaseAdminClient()

  const { data: song, error } = await admin
    .from('songs')
    .select('id,user_id,title,play_count')
    .eq('slug', slug)
    .single()

  if (error || !song) return jsonError('Song not found.', 404)

  const { count } = await admin
    .from('song_plays')
    .select('id', { count: 'exact', head: true })
    .eq('song_id', song.id)

  const isFirstListen = (count ?? 0) === 0

  const { error: playErr } = await admin.from('song_plays').insert({
    song_id: song.id,
    is_first_listen: isFirstListen,
  })

  if (playErr) return jsonError('Failed to record play.', 500, { details: playErr.message })

  const currentPlays = typeof song.play_count === 'number' ? song.play_count : 0
  await admin.from('songs').update({ play_count: currentPlays + 1 }).eq('id', song.id)

  if (isFirstListen) {
    await admin.from('activity').insert({
      user_id: song.user_id,
      song_id: song.id,
      type: 'first_listen',
      metadata: { slug, title: song.title ?? null },
    })
  }

  return new Response(null, { status: 204 })
}
