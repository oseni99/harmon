import { Webhook } from 'svix'
import { clerkClient } from '@clerk/nextjs/server'
import { getServerEnv } from '@/lib/env'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

type ClerkWebhookEvent = {
  type: string
  data: Record<string, unknown>
}

function getString(value: unknown) {
  return typeof value === 'string' ? value : null
}

export async function POST(req: Request) {
  const { CLERK_WEBHOOK_SECRET } = getServerEnv()

  const payload = await req.text()
  const svixId = req.headers.get('svix-id')
  const svixTimestamp = req.headers.get('svix-timestamp')
  const svixSignature = req.headers.get('svix-signature')

  if (!svixId || !svixTimestamp || !svixSignature) {
    return jsonError('Missing Svix headers.', 400)
  }

  let evt: ClerkWebhookEvent
  try {
    const wh = new Webhook(CLERK_WEBHOOK_SECRET)
    evt = wh.verify(payload, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as ClerkWebhookEvent
  } catch {
    return jsonError('Invalid webhook signature.', 400)
  }

  if (evt.type !== 'user.created' && evt.type !== 'user.updated') {
    return json({ ok: true })
  }

  const clerkId = getString(evt.data['id'])
  if (!clerkId) {
    return jsonError('Missing Clerk user id.', 400)
  }

  const emailAddresses = Array.isArray(evt.data['email_addresses']) ? (evt.data['email_addresses'] as any[]) : []
  const primaryEmailId = getString(evt.data['primary_email_address_id'])
  const primaryEmail =
    emailAddresses.find((e) => e?.id === primaryEmailId)?.email_address ?? emailAddresses[0]?.email_address ?? null

  const firstName = getString(evt.data['first_name'])
  const lastName = getString(evt.data['last_name'])
  const name = [firstName, lastName].filter(Boolean).join(' ').trim() || getString(evt.data['username']) || null

  if (!primaryEmail) {
    return jsonError('Missing email address on Clerk user.', 400)
  }

  const admin = getSupabaseAdminClient()
  const { data: userRow, error } = await admin
    .from('users')
    .upsert({ clerk_id: clerkId, email: primaryEmail, name }, { onConflict: 'clerk_id' })
    .select('id')
    .single()

  if (error) {
    return jsonError('Failed to sync user to Supabase.', 500, { details: error.message })
  }

  const supabaseUserId = userRow.id as string

  const client = typeof clerkClient === 'function' ? await clerkClient() : clerkClient
  await client.users.updateUserMetadata(clerkId, {
    publicMetadata: { supabase_user_id: supabaseUserId },
  })

  return json({ ok: true })
}

