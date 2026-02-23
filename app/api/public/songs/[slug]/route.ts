import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const admin = getSupabaseAdminClient()

  const { data: song, error } = await admin
    .from('songs')
    .select(
      `
        id,
        user_id,
        title,
        slug,
        drop_at,
        creator_note,
        audio_url,
        dedication_url,
        selected_lyrics,
        photos,
        recipient:recipients(name),
        occasion:occasions(label)
      `,
    )
    .eq('slug', slug)
    .single()

  if (error || !song) return jsonError('Song not found.', 404)

  const dropAt = song.drop_at ? new Date(song.drop_at as string) : null
  const locked = dropAt ? Date.now() < dropAt.getTime() : false

  const recipientName = (song.recipient as any)?.name ?? null
  const occasionLabel = (song.occasion as any)?.label ?? null

  if (locked) {
    return json({
      locked: true,
      dropAt: dropAt?.toISOString() ?? null,
      creatorNote: song.creator_note ?? null,
      title: song.title ?? null,
      recipientName,
      occasionLabel,
    })
  }

  return json({
    locked: false,
    title: song.title ?? null,
    recipientName,
    occasionLabel,
    audioUrl: song.audio_url ?? null,
    dedicationUrl: song.dedication_url ?? null,
    selectedLyrics: song.selected_lyrics ?? null,
    photos: song.photos ?? [],
  })
}
