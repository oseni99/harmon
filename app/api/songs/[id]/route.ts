import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error } = await admin
    .from('songs')
    .select('*')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (error) return jsonError('Song not found.', 404)
  return json({ song })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const allowlist = new Set(['title', 'creator_note', 'photos', 'drop_at', 'beat_id'])
  const update: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(body)) {
    if (allowlist.has(key)) update[key] = value
  }

  if (Object.keys(update).length === 0) {
    return jsonError('No updatable fields provided.', 400)
  }

  const { data: song, error } = await admin
    .from('songs')
    .update(update)
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .select('*')
    .single()

  if (error) return jsonError('Failed to update song.', 500, { details: error.message })
  return json({ song })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error: findErr } = await admin
    .from('songs')
    .select('id,status')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (findErr || !song) return jsonError('Song not found.', 404)
  if (song.status !== 'drafting') return jsonError('Only drafting songs can be deleted.', 400)

  const { error: deleteErr } = await admin
    .from('songs')
    .delete()
    .eq('id', id)
    .eq('user_id', supabaseUserId)

  if (deleteErr) return jsonError('Failed to delete song.', 500, { details: deleteErr.message })
  return new Response(null, { status: 204 })
}
