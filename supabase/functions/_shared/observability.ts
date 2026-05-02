type ObsLevel = "debug" | "info" | "warn" | "error" | "off";

const LEVEL_PRIORITY: Record<ObsLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  off: 99,
};

const REDACTED = "[redacted]";
const SENSITIVE_KEY_RX =
  /(token|auth|authorization|password|secret|email|text|prompt|content|message|recipe|ingredients|steps|payload)/i;

function normalizeLevel(input: string | null | undefined, fallback: ObsLevel): ObsLevel {
  const candidate = String(input || "")
    .trim()
    .toLowerCase() as ObsLevel;
  return candidate in LEVEL_PRIORITY ? candidate : fallback;
}

function parseBoolFlag(raw: string | null | undefined): boolean | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return null;
}

function safeError(error: unknown) {
  const e = error as Record<string, unknown> | null;
  if (!e) return null;
  return {
    name: String(e.name || "Error"),
    code: e.code ? String(e.code) : null,
    status: Number.isFinite(Number(e.status)) ? Number(e.status) : null,
    message: e.message ? String(e.message) : null,
  };
}

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (value == null) return value;
  if (depth > 2) return "[truncated]";
  if (value instanceof Error) return safeError(value);
  if (Array.isArray(value)) return { kind: "array", size: value.length };
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, next] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY_RX.test(key) ? REDACTED : sanitizeValue(next, depth + 1);
    }
    return out;
  }
  if (typeof value === "string" && value.length > 280) return `${value.slice(0, 280)}...`;
  return value;
}

function isDevRuntime() {
  const env = Deno.env.get("SUPABASE_ENV") || Deno.env.get("DENO_ENV") || "";
  return ["local", "development", "dev"].includes(env.trim().toLowerCase());
}

export function createObservabilityLogger(scope: string) {
  const level = normalizeLevel(Deno.env.get("OBS_LOG_LEVEL"), isDevRuntime() ? "debug" : "error");
  const threshold = LEVEL_PRIORITY[level];
  const verbose = parseBoolFlag(Deno.env.get("OBS_VERBOSE"));
  const verboseEnabled = verbose == null ? isDevRuntime() : verbose;

  const emit = (lvl: ObsLevel, event: string, context: Record<string, unknown> = {}) => {
    if (!scope || !event || level === "off") return;
    if (LEVEL_PRIORITY[lvl] < threshold) return;
    if (!verboseEnabled && lvl !== "error") return;
    const payload = sanitizeValue({
      ts: new Date().toISOString(),
      runtime: "edge",
      scope,
      level: lvl,
      event,
      context,
    });
    const serialized = JSON.stringify(payload);
    if (lvl === "error") console.error("[obs]", serialized);
    else if (lvl === "warn") console.warn("[obs]", serialized);
    else if (lvl === "info") console.info("[obs]", serialized);
    else console.debug("[obs]", serialized);
  };

  return {
    debug(event: string, context?: Record<string, unknown>) {
      emit("debug", event, context);
    },
    info(event: string, context?: Record<string, unknown>) {
      emit("info", event, context);
    },
    warn(event: string, context?: Record<string, unknown>) {
      emit("warn", event, context);
    },
    error(event: string, context?: Record<string, unknown>) {
      emit("error", event, context);
    },
  };
}

export function safeObsError(error: unknown) {
  return safeError(error);
}
