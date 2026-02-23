import Stripe from 'stripe'
import { getServerEnv } from '@/lib/env'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

function getStripeClient() {
  const { STRIPE_SECRET_KEY } = getServerEnv()
  if (!STRIPE_SECRET_KEY) {
    throw new Error('Missing STRIPE_SECRET_KEY.')
  }
  return new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2026-01-28.clover' })
}

function parseCredits(value: unknown) {
  const n = Number.parseInt(String(value ?? ''), 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export async function POST(req: Request) {
  const { STRIPE_WEBHOOK_SECRET } = getServerEnv()
  if (!STRIPE_WEBHOOK_SECRET) {
    return jsonError('Missing STRIPE_WEBHOOK_SECRET.', 500)
  }

  const signature = req.headers.get('stripe-signature')
  if (!signature) {
    return jsonError('Missing Stripe signature header.', 400)
  }

  const body = await req.text()

  let event: Stripe.Event
  try {
    const stripe = getStripeClient()
    event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET)
  } catch {
    return jsonError('Invalid webhook signature.', 400)
  }

  const stripe = getStripeClient()
  const admin = getSupabaseAdminClient()

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const supabaseUserId = session.metadata?.supabase_user_id

      if (!supabaseUserId) {
        return json({ received: true })
      }

      const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { expand: ['data.price'] })
      const credits = lineItems.data.reduce((sum, item) => {
        const price = item.price as Stripe.Price | null
        const perUnit = parseCredits(price?.metadata?.credits)
        const qty = item.quantity ?? 1
        return sum + perUnit * qty
      }, 0)

      if (session.customer && typeof session.customer === 'string') {
        await admin.from('users').update({ stripe_customer_id: session.customer }).eq('id', supabaseUserId)
      }

      if (credits > 0) {
        const { data: userRow, error: userErr } = await admin.from('users').select('credits').eq('id', supabaseUserId).single()
        if (userErr) throw userErr
        const current = typeof userRow.credits === 'number' ? userRow.credits : 0
        const { error: updateErr } = await admin.from('users').update({ credits: current + credits }).eq('id', supabaseUserId)
        if (updateErr) throw updateErr
      }

      return json({ received: true })
    }

    if (
      event.type === 'customer.subscription.created' ||
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      const subscription = event.data.object as Stripe.Subscription
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : null
      const subscriptionId = subscription.id
      const supabaseUserId = subscription.metadata?.supabase_user_id

      let userIdToUpdate: string | null = null
      if (supabaseUserId) {
        userIdToUpdate = supabaseUserId
      } else if (customerId) {
        const { data: userRow, error } = await admin.from('users').select('id').eq('stripe_customer_id', customerId).maybeSingle()
        if (error) throw error
        userIdToUpdate = userRow?.id ?? null
      }

      if (userIdToUpdate) {
        await admin.from('users').update({
          stripe_customer_id: customerId ?? undefined,
          stripe_subscription_id: event.type === 'customer.subscription.deleted' ? null : subscriptionId,
        }).eq('id', userIdToUpdate)
      }

      return json({ received: true })
    }

    return json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return jsonError('Stripe webhook handler failed.', 500, { details: message })
  }
}
