/**
 * Edge Function: create-checkout
 * Creates a Stripe Checkout Session for plan upgrades.
 * Called from frontend via supabase.functions.invoke('create-checkout', { body: { tier, interval, userId } })
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});

function corsHeadersFor(req: Request): Record<string, string> {
  const allowHeaders = "authorization, x-client-info, apikey, content-type";
  const cfg = (Deno.env.get("CORS_ALLOWED_ORIGIN") || "*").trim();
  if (!cfg || cfg === "*") {
    return { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": allowHeaders };
  }
  const allowed = cfg
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = req.headers.get("Origin") || "";
  const val = (origin && allowed.includes(origin) ? origin : allowed[0]) || "*";
  return { "Access-Control-Allow-Origin": val, "Access-Control-Allow-Headers": allowHeaders };
}

const ALLOWED_TIERS = new Set(["basic", "premium", "pro"]);
const ALLOWED_INTERVALS = new Set(["monthly", "yearly"]);

// Map tier+interval → Stripe Price ID (set in .env)
function getPriceId(tier: string, interval: "monthly" | "yearly"): string {
  const key = `STRIPE_PRICE_${tier.toUpperCase()}_${interval.toUpperCase()}`;
  return Deno.env.get(key) ?? "";
}

serve(async (req) => {
  const cors = corsHeadersFor(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "unauthorized" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser(token);
    if (authErr || !user) return json({ error: "unauthorized" }, 401);

    const { tier, interval = "monthly" } = await req.json();
    const normalizedTier = String(tier || "")
      .trim()
      .toLowerCase();
    const normalizedInterval = String(interval || "monthly")
      .trim()
      .toLowerCase();
    if (!ALLOWED_TIERS.has(normalizedTier)) return json({ error: "invalid_tier" }, 400);
    if (!ALLOWED_INTERVALS.has(normalizedInterval)) return json({ error: "invalid_interval" }, 400);
    const priceId = getPriceId(normalizedTier, normalizedInterval as "monthly" | "yearly");
    if (!priceId) return json({ error: "invalid_plan" }, 400);

    // Get or create Stripe customer
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .single();

    let customerId = profile?.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      await supabase.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
    }

    const appUrl = Deno.env.get("APP_URL") ?? "http://localhost:5173";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}?upgrade=success`,
      cancel_url: `${appUrl}?upgrade=cancelled`,
      metadata: {
        supabase_user_id: user.id,
        price_id: priceId,
        tier: normalizedTier,
        interval: normalizedInterval,
      },
    });

    return json({ url: session.url });
  } catch (err) {
    console.error(err);
    return json({ error: "internal" }, 500);
  }
});
