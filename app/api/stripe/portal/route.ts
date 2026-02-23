import Stripe from 'stripe'
import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { getServerEnv, publicEnv } from '@/lib/env'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

function getStripeClient() {
  const { STRIPE_SECRET_KEY } = getServerEnv()
  if (!STRIPE_SECRET_KEY) throw new Error('Missing STRIPE_SECRET_KEY.')
  return new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2026-01-28.clover' })
}

export async function POST() {
  try {
    const { supabaseUserId } = await requireAuthContext()
    const admin = getSupabaseAdminClient()

    const { data: userRow, error } = await admin.from('users').select('stripe_customer_id').eq('id', supabaseUserId).single()
    if (error) throw error

    const customerId = userRow.stripe_customer_id as string | null
    if (!customerId) {
      return jsonError('No Stripe customer on file for this user.', 400)
    }

    const stripe = getStripeClient()
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${publicEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
    })

    return json({ url: session.url })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Failed to create Stripe portal session.', 500, { details: message })
  }
}
