import QRCode from 'qrcode'
import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { publicEnv } from '@/lib/env'
import { jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error } = await admin
    .from('songs')
    .select('slug')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()

  if (error || !song) return jsonError('Song not found.', 404)

  const url = `${publicEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/s/${song.slug}`
  const png = await QRCode.toBuffer(url, { type: 'png', margin: 2, scale: 8 })

  return new Response(png, {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'cache-control': 'no-store',
    },
  })
}
