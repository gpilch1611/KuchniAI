/**
 * Edge Function: stripe-webhook
 * Handles Stripe events to upgrade/downgrade user tiers in Supabase.
 *
 * Stripe → Dashboard → Webhooks → add endpoint:
 *   https://<project>.supabase.co/functions/v1/stripe-webhook
 * Events to listen for:
 *   checkout.session.completed
 *   customer.subscription.updated
 *   customer.subscription.deleted
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@14?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const PRICE_TO_TIER: Record<string, string> = {
  // Set these to your actual Stripe Price IDs
  [Deno.env.get('STRIPE_PRICE_BASIC_MONTHLY')  ?? '']: 'basic',
  [Deno.env.get('STRIPE_PRICE_BASIC_YEARLY')   ?? '']: 'basic',
  [Deno.env.get('STRIPE_PRICE_PREMIUM_MONTHLY')?? '']: 'premium',
  [Deno.env.get('STRIPE_PRICE_PREMIUM_YEARLY') ?? '']: 'premium',
  [Deno.env.get('STRIPE_PRICE_PRO_MONTHLY')    ?? '']: 'pro',
  [Deno.env.get('STRIPE_PRICE_PRO_YEARLY')     ?? '']: 'pro',
};

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing']);

async function updateTierIfChangedByUserId(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  nextTier: string,
  stripeCustomerId?: string | null,
) {
  const { data: existing } = await supabase
    .from('profiles')
    .select('tier, stripe_customer_id')
    .eq('id', userId)
    .maybeSingle();
  if (!existing) return;
  const currentTier = String(existing.tier || '');
  const currentCustomer = String(existing.stripe_customer_id || '');
  const nextCustomer = String(stripeCustomerId || '');
  if (currentTier === nextTier && (!nextCustomer || nextCustomer === currentCustomer)) return;
  await supabase
    .from('profiles')
    .update({
      tier: nextTier,
      ...(nextCustomer ? { stripe_customer_id: nextCustomer } : {}),
    })
    .eq('id', userId);
}

async function updateTierIfChangedByCustomerId(
  supabase: ReturnType<typeof createClient>,
  customerId: string,
  nextTier: string,
) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, tier')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  if (!profile) return;
  if (String(profile.tier || '') === nextTier) return;
  await supabase.from('profiles').update({ tier: nextTier }).eq('id', profile.id);
}

serve(async (req) => {
  const body      = await req.text();
  const signature = req.headers.get('stripe-signature') ?? '';
  const secret    = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, secret);
  } catch (err) {
    console.error('Webhook signature failed:', err);
    return new Response('Webhook signature failed', { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { error: dedupeErr } = await supabase
    .from('stripe_webhook_events')
    .insert({ id: event.id, event_type: event.type });
  if (dedupeErr) {
    const code = String((dedupeErr as { code?: string }).code ?? '');
    if (code === '23505') {
      return new Response(JSON.stringify({ received: true, duplicate: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    console.error('stripe_webhook_events insert failed:', dedupeErr);
    return new Response(JSON.stringify({ error: 'dedupe_log_failed' }), { status: 500 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId  = session.metadata?.supabase_user_id;
        const priceId = session.metadata?.price_id;
        if (!userId || !priceId) break;

        const tier = PRICE_TO_TIER[priceId];
        if (!tier) break;

        await updateTierIfChangedByUserId(supabase, userId, tier, String(session.customer || ''));

        console.log(`✅ User ${userId} upgraded to ${tier}`);
        break;
      }

      case 'customer.subscription.updated': {
        const sub     = event.data.object as Stripe.Subscription;
        if (!ACTIVE_SUBSCRIPTION_STATUSES.has(String(sub.status || ''))) {
          console.log(`ℹ️ Ignored status ${sub.status} for ${sub.id}`);
          break;
        }
        const priceId = sub.items.data[0]?.price.id;
        const tier    = PRICE_TO_TIER[priceId ?? ''];

        if (sub.customer && tier) {
          await updateTierIfChangedByCustomerId(supabase, String(sub.customer), tier);
          console.log(`🔄 Subscription ${sub.id} tier checked -> ${tier}`);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;

        const { data: profile } = await supabase
          .from('profiles')
          .select('id, newsletter')
          .eq('stripe_customer_id', sub.customer as string)
          .maybeSingle();

        if (profile) {
          // Downgrade: if subscribed to newsletter keep that tier, otherwise free
          const fallback = profile.newsletter ? 'newsletter' : 'free';
          await supabase.from('profiles').update({ tier: fallback }).eq('id', profile.id);
          console.log(`⬇️ User ${profile.id} downgraded to ${fallback}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('stripe webhook handler failed:', err);
    await supabase.from('stripe_webhook_events').delete().eq('id', event.id);
    return new Response(JSON.stringify({ error: 'handler_failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
