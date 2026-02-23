import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const body = (await req.json().catch(() => ({}))) as { email?: string }
  const email = body.email?.trim().toLowerCase()

  if (!email || !isValidEmail(email)) return jsonError('Invalid email.', 400)

  const { error } = await admin.from('unlock_notifications').upsert(
    { song_id: id, email, sent: false },
    { onConflict: 'song_id,email' },
  )

  if (error) return jsonError('Failed to save notification.', 500, { details: error.message })
  return new Response(null, { status: 204 })
}
