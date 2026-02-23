import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

/**
 * GET /s/latest - Redirects to the most recently created song
 * Useful for testing the gift page after music generation
 */
export async function GET() {
  const admin = getSupabaseAdminClient()

  const { data: song, error } = await admin
    .from('songs')
    .select('slug')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !song?.slug) {
    return NextResponse.json(
      { error: 'No songs found', details: error?.message },
      { status: 404 }
    )
  }

  return NextResponse.redirect(new URL(`/s/${song.slug}`, process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'))
}
