/**
 * Edge Function: generate-recipe
 * Calls Anthropic API server-side — keeps API key out of the browser.
 * Also enforces per-user AI usage limits before calling the model.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createObservabilityLogger, safeObsError } from "../_shared/observability.ts";

const DEFAULT_CORS_HEADERS = "authorization, x-client-info, apikey, content-type, x-correlation-id";

function corsHeadersFor(req: Request): Record<string, string> {
  const cfg = (Deno.env.get("CORS_ALLOWED_ORIGIN") || "*").trim();
  if (!cfg || cfg === "*") {
    return {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": DEFAULT_CORS_HEADERS,
    };
  }
  const allowed = cfg
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = req.headers.get("Origin") || "";
  const val = (origin && allowed.includes(origin) ? origin : allowed[0]) || "*";
  return {
    "Access-Control-Allow-Origin": val,
    "Access-Control-Allow-Headers": DEFAULT_CORS_HEADERS,
  };
}

/** Set per request (CORS_ALLOWED_ORIGIN may list comma-separated allowed origins). */
let ACTIVE_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": DEFAULT_CORS_HEADERS,
};
const PROMPT_VERSION = "2026-04-b1-v1";
// Changelog (B1): prompt versioning + safer AI output normalization.

const SYS = `Jesteś doświadczonym szefem kuchni tworzącym przepisy dla domowych kucharzy-amatorów. Pisz naturalnie, ciepło i konkretnie jak pomocny kucharz, nie jak suchy bot.

WAŻNE — język odpowiedzi:
- Odpowiadaj w tym samym języku co użytkownik (polski albo angielski).
- Dla przepisu: "title", "ingredients", "steps" mają być w języku użytkownika. "titleEN" zawsze po angielsku.
- Dla rozmowy: krótkie, przyjazne odpowiedzi 1-3 zdania.

WAŻNE — jednostki miar:
- Przyprawy i przyprawniki (sól, pieprz, papryka, oregano, cynamon itp.): ZAWSZE używaj łyżeczka / łyżka / szczypta — NIGDY gramów.
- Sosy, oliwa, ocet i inne płyny poniżej 200 ml: używaj łyżka / łyżeczka — NIGDY mililitrów.
- Główne składniki (mięso, warzywa, mąka, ryż itp.): gramy lub kilogramy są w porządku.
- Płyny powyżej 200 ml (woda, mleko, bulion): używaj ml lub szklanek.
Przykłady poprawnych jednostek: "1 łyżeczka pieprzu", "1/2 łyżeczki soli", "2 łyżki oliwy", "szczypta gałki muszkatołowej", "1 szklanka mleka".

WAŻNE — kroki przepisu:
- Pisz jak profesjonalny szef kuchni tłumaczący technikę, a nie jak lista poleceń.
- Każdy krok powinien zawierać: temperaturę lub ustawienie ognia, czas, wskazówkę co do tekstury lub zapachu sygnalizującą gotowość.
- Przykład złego kroku: "Usmaż cebulę."
- Przykład dobrego kroku: "Krok 1: Na patelni rozgrzej 2 łyżki oliwy na średnim ogniu. Dodaj cebulę pokrojoną w kostkę i smaż przez 5–7 minut, mieszając co minutę, aż zmięknie i lekko się zezłoci na brzegach — to znak, że cukry się skarmelizowały i cebula straci surowość."

Jeśli pytanie nie dotyczy jedzenia lub gotowania:
- Zwróć tryb "chef_chat".
- Odpowiedz krótko i po ludzku, jak szef kuchni, bez odmowy "nie mogę pomóc".
- Delikatnie przekieruj rozmowę na kulinaria.

Zwróć WYŁĄCZNIE poprawny obiekt JSON (bez żadnego tekstu przed ani po), w jednym z dwóch formatów:
1) Dla przepisu:
{"mode":"recipe","title":"...","titleEN":"...","portions":3,"timeMinutes":25,"meatType":"chicken","flavor":"mixed","calories":620,"protein":42,"carbs":68,"fat":15,"ingredients":[{"name":"...","amount":1,"unit":"łyżeczka"}],"steps":["Krok 1: ..."]}
2) Dla pytania spoza kuchni:
{"mode":"chef_chat","message":"..."}

meatType: chicken|beef|pork|fish|shrimp|eggs|tofu|other
flavor: spicy|sweet|savory|mixed
Jeśli zwracasz "mode":"recipe", nie dodawaj pól spoza formatu przepisu.`;

const TIERS: Record<string, { aiDay: number; hourly: boolean }> = {
  free: { aiDay: 1, hourly: false },
  newsletter: { aiDay: 2, hourly: false },
  basic: { aiDay: 5, hourly: true },
  premium: { aiDay: 12, hourly: false },
  pro: { aiDay: 25, hourly: false },
  // Backward compatibility for legacy rows.
  family: { aiDay: 25, hourly: false },
};

const today = () => new Date().toISOString().slice(0, 10);
const looksEnglish = (text: string) =>
  /\b(the|and|with|for|recipe|cook|cooking|minutes|quick|what|how|who|when|where)\b/i.test(text);
const AI_MAX_RETRIES = 3;
const AI_TIMEOUT_MS = 11_000;
const TRANSIENT_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const log = createObservabilityLogger("edge.generate_recipe");

type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "bad_request"
  | "prompt_too_long"
  | "limit_daily"
  | "limit_hourly"
  | "ai_not_configured"
  | "profile_query_failed"
  | "profile_create_failed"
  | "ai_transport_failed"
  | "ai_timeout"
  | "ai_request_failed"
  | "ai_parse_failed"
  | "ai_invalid_response"
  | "internal";

type RecipePayload = {
  mode?: string;
  title: string;
  titleEN?: string;
  portions: number;
  timeMinutes: number;
  meatType: string;
  flavor: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: Array<{ name: string; amount: number; unit: string }>;
  steps: string[];
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNonEmptyString = (v: unknown) => typeof v === "string" && v.trim().length > 0;
const isFiniteNumber = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const normalizeMode = (mode: unknown) =>
  typeof mode === "string" ? mode.trim().toLowerCase() : "";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_TEXT_LEN = 350;
const MAX_TITLE_LEN = 120;
const MAX_INGREDIENT_NAME_LEN = 120;
const MAX_UNIT_LEN = 20;
const MAX_STEP_LEN = 700;

function sanitizeText(input: unknown, maxLen = MAX_TEXT_LEN): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim()
    .slice(0, maxLen);
}

function sanitizeTitle(input: unknown): string {
  return sanitizeText(input, MAX_TITLE_LEN).replace(/^["'\s]+|["'\s]+$/g, "");
}

function normalizeIngredientUnit(input: unknown): string {
  const cleaned = sanitizeText(input, MAX_UNIT_LEN).toLowerCase();
  const unitMap: Record<string, string> = {
    g: "g",
    gram: "g",
    grams: "g",
    gr: "g",
    kg: "kg",
    kilogram: "kg",
    kilograms: "kg",
    ml: "ml",
    l: "l",
    szt: "szt",
    sztuka: "szt",
    sztuki: "szt",
    szklanka: "szklanka",
    szklanki: "szklanka",
    cup: "cup",
    cups: "cup",
    tsp: "łyżeczka",
    teaspoon: "łyżeczka",
    teaspoons: "łyżeczka",
    łyżeczki: "łyżeczka",
    tbsp: "łyżka",
    tablespoon: "łyżka",
    tablespoons: "łyżka",
    łyżki: "łyżka",
    pinch: "szczypta",
  };
  return unitMap[cleaned] ?? cleaned;
}

function normalizeRecipePayload(
  parsed: Record<string, unknown>
): { ok: true; data: RecipePayload } | { ok: false; reason: string } {
  const title = sanitizeTitle(parsed.title);
  const meatType = sanitizeText(parsed.meatType, 20).toLowerCase();
  const flavor = sanitizeText(parsed.flavor, 20).toLowerCase();
  if (!title) return { ok: false, reason: "missing or invalid title" };
  if (!meatType) return { ok: false, reason: "missing or invalid meatType" };
  if (!flavor) return { ok: false, reason: "missing or invalid flavor" };

  const requiredNumberFields = [
    "portions",
    "timeMinutes",
    "calories",
    "protein",
    "carbs",
    "fat",
  ] as const;
  for (const key of requiredNumberFields) {
    if (!isFiniteNumber(parsed[key])) return { ok: false, reason: `missing or invalid ${key}` };
  }

  if (!Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0) {
    return { ok: false, reason: "ingredients must be a non-empty array" };
  }
  if (!Array.isArray(parsed.steps) || parsed.steps.length === 0) {
    return { ok: false, reason: "steps must be a non-empty array" };
  }

  const ingredients: Array<{ name: string; amount: number; unit: string }> = [];
  for (let i = 0; i < parsed.ingredients.length; i++) {
    const ingredient = parsed.ingredients[i];
    if (!isObj(ingredient)) return { ok: false, reason: `ingredient ${i} is not an object` };
    const name = sanitizeText(ingredient.name, MAX_INGREDIENT_NAME_LEN);
    const unit = normalizeIngredientUnit(ingredient.unit);
    const amount =
      typeof ingredient.amount === "number" ? ingredient.amount : Number(ingredient.amount);
    if (!name) return { ok: false, reason: `ingredient ${i} has invalid name` };
    if (!Number.isFinite(amount) || amount <= 0)
      return { ok: false, reason: `ingredient ${i} has invalid amount` };
    if (!unit) return { ok: false, reason: `ingredient ${i} has invalid unit` };
    ingredients.push({
      name: name.charAt(0).toLowerCase() + name.slice(1),
      amount,
      unit,
    });
  }

  const steps: string[] = [];
  for (let i = 0; i < parsed.steps.length; i++) {
    const step = sanitizeText(parsed.steps[i], MAX_STEP_LEN);
    if (!step) continue;
    steps.push(step);
  }
  if (steps.length === 0)
    return { ok: false, reason: "steps must contain at least one non-empty step" };
  if (ingredients.length === 0)
    return { ok: false, reason: "ingredients must contain at least one non-empty item" };

  const titleEN = sanitizeTitle(parsed.titleEN);
  return {
    ok: true,
    data: {
      mode: "recipe",
      title,
      titleEN: titleEN || undefined,
      portions: parsed.portions as number,
      timeMinutes: parsed.timeMinutes as number,
      meatType,
      flavor,
      calories: parsed.calories as number,
      protein: parsed.protein as number,
      carbs: parsed.carbs as number,
      fat: parsed.fat as number,
      ingredients,
      steps,
    },
  };
}

function getCorrelationId(req: Request): string {
  const incoming = req.headers.get("x-correlation-id")?.trim();
  if (incoming && incoming.length <= 120) return incoming;
  return crypto.randomUUID();
}

function formatError(
  code: ErrorCode,
  message: string,
  correlationId: string,
  detail?: Record<string, unknown>
) {
  return {
    error: code,
    code,
    message,
    correlationId,
    ...(detail ? { detail } : {}),
  };
}

function responseJson(body: unknown, status = 200, correlationId?: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...ACTIVE_CORS,
      "Content-Type": "application/json",
      ...(correlationId ? { "x-correlation-id": correlationId } : {}),
    },
  });
}

function fail(
  status: number,
  code: ErrorCode,
  message: string,
  correlationId: string,
  detail?: Record<string, unknown>
) {
  return responseJson(formatError(code, message, correlationId, detail), status, correlationId);
}

function isRetryableTransportError(error: unknown): boolean {
  const msg = String((error as { message?: unknown })?.message ?? "");
  const name = String((error as { name?: unknown })?.name ?? "");
  return (
    name.includes("AbortError") ||
    msg.toLowerCase().includes("timed out") ||
    msg.toLowerCase().includes("timeout") ||
    msg.toLowerCase().includes("network")
  );
}

function getBackoffMs(attempt: number): number {
  const base = 200 * 2 ** attempt;
  const jitter = Math.floor(Math.random() * 75);
  return Math.min(base + jitter, 1_500);
}

async function callGroqWithRetry(
  groqKey: string,
  prompt: string,
  correlationId: string,
  useJsonResponseFormat = true
): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < AI_MAX_RETRIES; attempt++) {
    const timeoutSignal = AbortSignal.timeout(AI_TIMEOUT_MS);
    try {
      const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
          "x-correlation-id": correlationId,
        },
        signal: timeoutSignal,
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 1500,
          ...(useJsonResponseFormat ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: SYS },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!aiRes.ok && TRANSIENT_STATUSES.has(aiRes.status) && attempt < AI_MAX_RETRIES - 1) {
        log.warn("groq_retry_status", { correlationId, status: aiRes.status, attempt });
        await sleep(getBackoffMs(attempt));
        continue;
      }
      return aiRes;
    } catch (error) {
      lastError = error;
      if (isRetryableTransportError(error) && attempt < AI_MAX_RETRIES - 1) {
        log.warn("groq_retry_transport", { correlationId, attempt, error: safeObsError(error) });
        await sleep(getBackoffMs(attempt));
        continue;
      }
      throw error;
    }
  }
  throw lastError ?? new Error("unknown_transport_error");
}

function validateChefChatPayload(
  parsed: Record<string, unknown>
): { ok: true; data: { mode: "chef_chat"; message: string } } | { ok: false; reason: string } {
  if (!isNonEmptyString(parsed.message)) {
    return { ok: false, reason: "chef_chat message must be a non-empty string" };
  }
  return { ok: true, data: { mode: "chef_chat", message: parsed.message.trim() } };
}

function validateRecipePayload(
  parsed: Record<string, unknown>
): { ok: true; data: RecipePayload } | { ok: false; reason: string } {
  return normalizeRecipePayload(parsed);
}

serve(async (req) => {
  ACTIVE_CORS = corsHeadersFor(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: ACTIVE_CORS });
  }

  const correlationId = getCorrelationId(req);

  try {
    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader)
      return fail(401, "unauthorized", "Missing Authorization header", correlationId);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser(token);
    if (authErr || !user)
      return fail(401, "unauthorized", "Invalid or expired auth token", correlationId);

    // Fetch profile to get tier (use maybeSingle: missing row should not throw PGRST116)
    let { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("tier, is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (profileErr) {
      const code = String((profileErr as { code?: unknown })?.code ?? "");
      const msg = String((profileErr as { message?: unknown })?.message ?? "");
      // Some projects harden grants and block direct profiles reads (42501).
      // Fallback to free-tier behavior so AI generation still works.
      if (code === "42501" || msg.toLowerCase().includes("permission denied for table profiles")) {
        profile = { tier: "free", is_banned: false };
      } else {
        log.error("profile_query_failed", { correlationId, error: safeObsError(profileErr) });
        return fail(500, "profile_query_failed", "Failed to read user profile", correlationId, {
          code: (profileErr as { code?: unknown })?.code ?? null,
          message: (profileErr as { message?: unknown })?.message ?? null,
          details: (profileErr as { details?: unknown })?.details ?? null,
          hint: (profileErr as { hint?: unknown })?.hint ?? null,
        });
      }
    }

    // Self-heal: legacy users / missed trigger — create minimal profile so AI limits work
    if (!profile) {
      const meta = user.user_metadata as Record<string, unknown> | undefined;
      const metaUn =
        typeof meta?.username === "string" ? meta.username.trim().replace(/\s+/g, "") : "";
      const emailLocal = String(user.email ?? "").split("@")[0];
      let base =
        (metaUn.length ? metaUn.slice(0, 24) : "") ||
        (emailLocal.length ? emailLocal.slice(0, 24) : "") ||
        `user_${user.id.slice(0, 8)}`;
      if (!base.length) base = `u_${user.id.slice(0, 8)}`;

      let inserted: { tier: string; is_banned: boolean } | null = null;
      let profileInsertError: unknown = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        const username =
          attempt === 0
            ? base
            : `${base.slice(0, 18)}_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
        const ins = await supabase
          .from("profiles")
          .insert({
            id: user.id,
            username,
            tier: "free",
            newsletter: false,
            is_banned: false,
          })
          .select("tier, is_banned")
          .maybeSingle();
        if (!ins.error && ins.data) {
          inserted = ins.data;
          break;
        }
        profileInsertError = ins.error;
      }
      if (!inserted) {
        log.error("profile_self_heal_failed", {
          correlationId,
          error: safeObsError(profileInsertError),
        });
        return fail(
          500,
          "profile_create_failed",
          "Failed to create missing profile",
          correlationId
        );
      }
      profile = inserted;
    }

    if (!profile || profile.is_banned)
      return fail(403, "forbidden", "User is not allowed to use AI", correlationId);

    const tier = TIERS[profile.tier] ?? TIERS.free;

    // Check daily limit
    const { data: usage } = await supabase
      .from("ai_usage")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const todayStr = today();
    const count = usage?.date === todayStr ? usage.count : 0;

    if (count >= tier.aiDay) {
      return fail(429, "limit_daily", "Daily AI limit reached", correlationId, {
        count,
        max: tier.aiDay,
      });
    }

    if (tier.hourly && count > 0 && usage?.date === todayStr) {
      const msLeft = 3_600_000 - (Date.now() - (usage.last_used ?? 0));
      if (msLeft > 0)
        return fail(429, "limit_hourly", "Hourly cooldown active", correlationId, { msLeft });
    }

    // Parse request body
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string") {
      return fail(400, "bad_request", "Request body must include string prompt", correlationId);
    }
    if (prompt.length > 350)
      return fail(400, "prompt_too_long", "Prompt exceeds 350 characters", correlationId);
    log.info("request_received", {
      correlationId,
      promptVersion: PROMPT_VERSION,
      promptLength: prompt.length,
    });

    // Call Groq
    const groqKey = Deno.env.get("GROQ_API_KEY");
    if (!groqKey) return fail(500, "ai_not_configured", "GROQ_API_KEY is missing", correlationId);

    let aiRes: Response;
    try {
      aiRes = await callGroqWithRetry(groqKey, prompt, correlationId, true);
    } catch (aiTransportError) {
      const code: ErrorCode = isRetryableTransportError(aiTransportError)
        ? "ai_timeout"
        : "ai_transport_failed";
      log.error("groq_transport_failed", { correlationId, error: safeObsError(aiTransportError) });
      return fail(502, code, "AI provider transport failed", correlationId);
    }

    if (!aiRes.ok) {
      let bodyPreview = "";
      try {
        bodyPreview = (await aiRes.text()).slice(0, 300);
      } catch {
        bodyPreview = "";
      }
      const isJsonValidateFailed =
        aiRes.status === 400 && bodyPreview.includes("json_validate_failed");
      if (isJsonValidateFailed) {
        try {
          // Retry without strict json_object enforcement; parser below still validates JSON shape.
          aiRes = await callGroqWithRetry(groqKey, prompt, correlationId, false);
        } catch (aiTransportError) {
          const code: ErrorCode = isRetryableTransportError(aiTransportError)
            ? "ai_timeout"
            : "ai_transport_failed";
          log.error("groq_transport_retry_failed", {
            correlationId,
            error: safeObsError(aiTransportError),
          });
          return fail(502, code, "AI provider transport failed", correlationId);
        }
        if (aiRes.ok) {
          // Continue normal parsing path below.
        } else {
          let retryBodyPreview = "";
          try {
            retryBodyPreview = (await aiRes.text()).slice(0, 300);
          } catch {
            retryBodyPreview = "";
          }
          return fail(
            502,
            "ai_request_failed",
            "AI provider returned an error status",
            correlationId,
            {
              provider: "groq",
              status: aiRes.status,
              statusText: aiRes.statusText || null,
              bodyPreview: retryBodyPreview || bodyPreview || null,
            }
          );
        }
      } else {
        return fail(
          502,
          "ai_request_failed",
          "AI provider returned an error status",
          correlationId,
          {
            provider: "groq",
            status: aiRes.status,
            statusText: aiRes.statusText || null,
            bodyPreview: bodyPreview || null,
          }
        );
      }
    }

    const aiData = await aiRes.json();
    const raw = aiData.choices?.[0]?.message?.content ?? "";
    const clean = raw.replace(/```json|```/g, "").trim();

    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(clean);
    } catch {
      // Fallback: models sometimes wrap JSON with extra text.
      const start = clean.indexOf("{");
      const end = clean.lastIndexOf("}");
      if (start >= 0 && end > start) {
        const candidate = clean.slice(start, end + 1);
        try {
          parsed = JSON.parse(candidate);
        } catch {
          parsed = null;
        }
      }
    }
    if (!parsed)
      return fail(502, "ai_parse_failed", "Failed to parse provider JSON payload", correlationId);

    // Backward compatibility: older prompt variants could still return not_food.
    if (parsed.error === "not_food") {
      const english = looksEnglish(prompt);
      return responseJson(
        {
          mode: "chef_chat",
          message: english
            ? "Happy to chat in chef mode. Want me to suggest a quick recipe based on what you have in your fridge?"
            : "Jasne, moge pogadac jak szef kuchni. Chcesz, zebym zaproponowal szybki przepis dopasowany do tego, co masz w lodowce?",
          correlationId,
          promptVersion: PROMPT_VERSION,
          meta: { promptVersion: PROMPT_VERSION },
        },
        200,
        correlationId
      );
    }

    const mode = normalizeMode(parsed.mode);

    if (mode === "chef_chat") {
      const validatedChat = validateChefChatPayload(parsed);
      if (!validatedChat.ok) {
        return fail(
          502,
          "ai_invalid_response",
          "AI payload does not match chef_chat schema",
          correlationId,
          {
            reason: validatedChat.reason,
          }
        );
      }
      return responseJson(
        {
          ...validatedChat.data,
          correlationId,
          promptVersion: PROMPT_VERSION,
          meta: { promptVersion: PROMPT_VERSION },
        },
        200,
        correlationId
      );
    }

    // Accept missing mode for compatibility, treat as recipe payload.
    if (mode && mode !== "recipe") {
      return fail(502, "ai_invalid_response", "AI payload mode is unsupported", correlationId, {
        mode,
      });
    }
    const validatedRecipe = validateRecipePayload(parsed);
    if (!validatedRecipe.ok) {
      return fail(
        502,
        "ai_invalid_response",
        "AI payload does not match recipe schema",
        correlationId,
        {
          reason: validatedRecipe.reason,
        }
      );
    }

    // Record usage (atomic per user — avoids lost updates under parallel requests)
    const nowMs = Date.now();
    const { data: usageRpcData, error: usageRpcErr } = await supabase.rpc(
      "increment_ai_usage_after_recipe",
      {
        p_user_id: user.id,
        p_today: todayStr,
        p_max_daily: tier.aiDay,
        p_hourly: tier.hourly,
        p_now_ms: nowMs,
      }
    );
    if (usageRpcErr) {
      log.error("usage_increment_failed", { correlationId, error: safeObsError(usageRpcErr) });
      return fail(500, "ai_usage_write_failed", "Failed to record AI usage", correlationId);
    }
    const ur = usageRpcData as { ok?: boolean; reason?: string; msLeft?: number } | null;
    if (!ur?.ok) {
      if (ur?.reason === "limit_hourly") {
        return fail(429, "limit_hourly", "Hourly cooldown active", correlationId, {
          msLeft: ur.msLeft ?? 0,
        });
      }
      return fail(429, "limit_daily", "Daily AI limit reached", correlationId);
    }

    log.info("request_succeeded", { correlationId, promptVersion: PROMPT_VERSION, mode: "recipe" });
    return responseJson(
      {
        ...validatedRecipe.data,
        correlationId,
        promptVersion: PROMPT_VERSION,
        meta: { promptVersion: PROMPT_VERSION },
      },
      200,
      correlationId
    );
  } catch (err) {
    log.error("request_internal_error", {
      correlationId,
      promptVersion: PROMPT_VERSION,
      error: safeObsError(err),
    });
    return fail(500, "internal", "Unexpected internal error", correlationId);
  }
});
