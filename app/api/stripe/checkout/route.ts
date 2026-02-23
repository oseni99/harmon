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

export async function POST(req: Request) {
  try {
    const { STRIPE_SUCCESS_URL, STRIPE_CANCEL_URL, STRIPE_PRICE_SUBSCRIPTION_ID, STRIPE_PRICE_TOPUP_ID } =
      getServerEnv()

    const { clerkUserId, supabaseUserId } = await requireAuthContext()
    const body = (await req.json().catch(() => ({}))) as { priceId?: string; mode?: 'subscription' | 'payment' }

    const priceId = body.priceId || STRIPE_PRICE_TOPUP_ID || STRIPE_PRICE_SUBSCRIPTION_ID
    if (!priceId) {
      return jsonError('Missing Stripe price id (set STRIPE_PRICE_TOPUP_ID or STRIPE_PRICE_SUBSCRIPTION_ID).', 500)
    }

    const mode: Stripe.Checkout.SessionCreateParams.Mode = body.mode ?? 'payment'

    const admin = getSupabaseAdminClient()
    const { data: userRow, error } = await admin
      .from('users')
      .select('email,name,stripe_customer_id')
      .eq('id', supabaseUserId)
      .single()
    if (error) throw error

    const stripe = getStripeClient()

    let customerId = userRow.stripe_customer_id as string | null
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: userRow.email,
        name: userRow.name ?? undefined,
        metadata: {
          supabase_user_id: supabaseUserId,
          clerk_user_id: clerkUserId,
        },
      })
      customerId = customer.id
      await admin.from('users').update({ stripe_customer_id: customerId }).eq('id', supabaseUserId)
    }

    const successUrl = STRIPE_SUCCESS_URL || `${publicEnv.NEXT_PUBLIC_APP_URL}/dashboard?checkout=success`
    const cancelUrl = STRIPE_CANCEL_URL || `${publicEnv.NEXT_PUBLIC_APP_URL}/dashboard?checkout=cancel`

    const session = await stripe.checkout.sessions.create({
      mode,
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        supabase_user_id: supabaseUserId,
        clerk_user_id: clerkUserId,
      },
    })

    return json({ url: session.url })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Failed to create Stripe checkout session.', 500, { details: message })
  }
}
