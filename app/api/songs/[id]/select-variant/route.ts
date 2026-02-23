import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const body = (await req.json().catch(() => ({}))) as { variantId?: string }
  const variantId = body.variantId?.trim()
  if (!variantId) return jsonError('Missing variantId.', 400)

  const { data: song, error } = await admin
    .from('songs')
    .select('id,lyric_variants')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (error || !song) return jsonError('Song not found.', 404)

  const variantsContainer = song.lyric_variants as any
  const variants = Array.isArray(variantsContainer?.variants) ? variantsContainer.variants : Array.isArray(variantsContainer) ? variantsContainer : []

  const selected = variants.find((v: any) => v?.id === variantId)
  if (!selected) return jsonError('Variant not found.', 404)

  const selectedLyrics = { ...selected, selectedVariantId: variantId }

  const { error: updateErr } = await admin
    .from('songs')
    .update({ selected_lyrics: selectedLyrics })
    .eq('id', id)
    .eq('user_id', supabaseUserId)

  if (updateErr) return jsonError('Failed to select variant.', 500, { details: updateErr.message })

  return json({ selectedLyrics })
}
