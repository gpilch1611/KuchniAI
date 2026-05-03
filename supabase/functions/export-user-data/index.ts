/**
 * Returns a JSON bundle of the caller's recipes + profile (JWT required).
 * Deploy: supabase functions deploy export-user-data --no-verify-jwt
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(url, anon, {
    global: { headers: { Authorization: auth } },
  });
  const {
    data: { user },
    error: uerr,
  } = await supabase.auth.getUser();
  if (uerr || !user) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const uid = user.id;
  const [{ data: profile, error: perr }, { data: recipes }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("recipes").select("*").eq("author_id", uid),
  ]);
  if (perr) {
    return new Response(JSON.stringify({ error: perr.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const body = {
    exportedAt: new Date().toISOString(),
    userId: uid,
    profile: profile ?? null,
    recipes: recipes ?? [],
  };
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="kuchniai-export-${uid.slice(0, 8)}.json"`,
    },
  });
});
