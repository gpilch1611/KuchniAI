const LEVEL_PRIORITY = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  off: 99,
});

const REDACTED = "[redacted]";
const SENSITIVE_KEY_RX =
  /(token|auth|authorization|password|secret|email|text|prompt|content|message|recipe|ingredients|steps|checked|payload)/i;

function normalizeLevel(input, fallback) {
  const candidate = String(input || "")
    .trim()
    .toLowerCase();
  return Object.prototype.hasOwnProperty.call(LEVEL_PRIORITY, candidate) ? candidate : fallback;
}

function parseBoolFlag(value) {
  if (value == null || value === "") return null;
  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return null;
}

function safeError(error) {
  if (!error) return null;
  if (typeof error === "string") return { message: error };
  return {
    name: String(error.name || "Error"),
    code: error.code ? String(error.code) : null,
    status: Number.isFinite(Number(error.status)) ? Number(error.status) : null,
    message: error.message ? String(error.message) : null,
  };
}

function sanitizeValue(value, depth = 0) {
  if (value == null) return value;
  if (depth > 2) return "[truncated]";
  if (value instanceof Error) return safeError(value);
  if (Array.isArray(value)) return { kind: "array", size: value.length };
  if (typeof value === "object") {
    const out = {};
    for (const [key, next] of Object.entries(value)) {
      if (SENSITIVE_KEY_RX.test(key)) {
        out[key] = REDACTED;
      } else {
        out[key] = sanitizeValue(next, depth + 1);
      }
    }
    return out;
  }
  if (typeof value === "string" && value.length > 280) return `${value.slice(0, 280)}...`;
  return value;
}

function getLoggerConfig() {
  const env = import.meta?.env || {};
  const isDev = Boolean(env.DEV);
  const defaultLevel = isDev ? "debug" : "error";
  const level = normalizeLevel(env.VITE_OBS_LOG_LEVEL, defaultLevel);
  const verboseFlag = parseBoolFlag(env.VITE_OBS_VERBOSE);
  const verbose = verboseFlag == null ? isDev : verboseFlag;
  return { isDev, level, verbose };
}

export function createObservabilityLogger(scope) {
  const cfg = getLoggerConfig();
  const threshold = LEVEL_PRIORITY[cfg.level];

  const emit = (level, event, context = {}) => {
    if (!scope || !event || cfg.level === "off") return;
    const lvl = normalizeLevel(level, "info");
    if (LEVEL_PRIORITY[lvl] < threshold) return;
    if (!cfg.verbose && lvl !== "error") return;

    const payload = sanitizeValue({
      ts: new Date().toISOString(),
      runtime: "browser",
      scope,
      level: lvl,
      event: String(event),
      context,
    });
    const writer =
      lvl === "debug"
        ? console.debug
        : lvl === "info"
          ? console.info
          : lvl === "warn"
            ? console.warn
            : console.error;
    writer("[obs]", payload);
  };

  return {
    debug(event, context) {
      emit("debug", event, context);
    },
    info(event, context) {
      emit("info", event, context);
    },
    warn(event, context) {
      emit("warn", event, context);
    },
    error(event, context) {
      emit("error", event, context);
    },
  };
}

export function safeObsError(error) {
  return safeError(error);
}
