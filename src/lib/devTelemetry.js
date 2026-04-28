const TELEMETRY_URL = import.meta?.env?.VITE_DEBUG_TELEMETRY_URL || "";
const TELEMETRY_SESSION_ID = import.meta?.env?.VITE_DEBUG_TELEMETRY_SESSION_ID || "";
const TELEMETRY_HEADERS = {
  "Content-Type": "application/json",
  ...(TELEMETRY_SESSION_ID ? { "X-Debug-Session-Id": TELEMETRY_SESSION_ID } : {}),
};

const TRUE_VALUES = new Set(["1", "true", "yes", "on"]);
const FALSE_VALUES = new Set(["0", "false", "no", "off"]);

function readFlag() {
  const raw = import.meta?.env?.VITE_DEBUG_TELEMETRY;
  if (raw == null || raw === "") return null;
  const normalized = String(raw).trim().toLowerCase();
  if (TRUE_VALUES.has(normalized)) return true;
  if (FALSE_VALUES.has(normalized)) return false;
  return null;
}

export function isDevTelemetryEnabled() {
  const flag = readFlag();
  if (flag != null) return flag;
  return Boolean(import.meta?.env?.DEV);
}

export function sendDevTelemetry(payload, { timeoutMs = 700 } = {}) {
  if (!isDevTelemetryEnabled()) return;
  if (!TELEMETRY_URL) return;
  try {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    fetch(TELEMETRY_URL, {
      method: "POST",
      headers: TELEMETRY_HEADERS,
      body: JSON.stringify(payload),
      signal: controller?.signal,
    })
      .catch(() => {})
      .finally(() => {
        if (timerId) clearTimeout(timerId);
      });
  } catch {
    // Intentionally swallow telemetry errors.
  }
}
