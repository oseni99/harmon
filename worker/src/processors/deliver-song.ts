import { Resend } from 'resend'
import { supabaseAdmin } from '../supabase'
import { workerEnv } from '../env'

function getResend() {
  if (!workerEnv.RESEND_API_KEY || !workerEnv.RESEND_FROM_EMAIL) {
    throw new Error('Missing RESEND_API_KEY / RESEND_FROM_EMAIL.')
  }
  return new Resend(workerEnv.RESEND_API_KEY)
}

export async function processDeliverSong(songId: string) {
  const { data: song, error } = await supabaseAdmin
    .from('songs')
    .select(
      `
        id,
        user_id,
        slug,
        title,
        delivered_at,
        recipient:recipients(email,name),
        unlocks:unlock_notifications(email,sent)
      `,
    )
    .eq('id', songId)
    .single()

  if (error || !song) throw new Error('Song not found.')
  if (song.delivered_at) return

  const deliveredAt = new Date().toISOString()
  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('songs')
    .update({ status: 'delivered', delivered_at: deliveredAt })
    .eq('id', songId)
    .is('delivered_at', null)
    .select('id')

  if (updateErr) throw new Error('Failed to mark song delivered.')
  if (!updated || updated.length === 0) return

  await supabaseAdmin.from('activity').insert({
    user_id: song.user_id,
    song_id: songId,
    type: 'song_delivered',
    metadata: { deliveredAt },
  })

  const link = `${workerEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/s/${song.slug}`
  const subject = `Your HarmonyGift is ready`
  const html = `<p>Your HarmonyGift is ready.</p><p><a href="${link}">Open your gift</a></p>`

  const resend = getResend()

  const recipientEmail = (song.recipient as any)?.email as string | undefined
  if (recipientEmail) {
    await resend.emails.send({
      from: workerEnv.RESEND_FROM_EMAIL!,
      to: recipientEmail,
      subject,
      html,
    })
  }

  const unlocks = Array.isArray(song.unlocks) ? (song.unlocks as any[]) : []
  const pending = unlocks.filter((u) => u && u.sent === false && typeof u.email === 'string')

  for (const u of pending) {
    await resend.emails.send({
      from: workerEnv.RESEND_FROM_EMAIL!,
      to: u.email,
      subject: `A HarmonyGift just unlocked`,
      html,
    })
  }

  if (pending.length > 0) {
    await supabaseAdmin.from('unlock_notifications').update({ sent: true }).eq('song_id', songId).in('email', pending.map((p) => p.email))
  }
}
