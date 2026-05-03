/** NDJSON debug ingest (Cursor session) — dev mirror writes to repo `debug-3fbb47.log` via Vite. */
const ENDPOINT = 'http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08';
const SESSION_ID = '3fbb47';

export function debugAgentLog({ location, message, data = {}, hypothesisId = '' }) {
  const payload = {
    sessionId: SESSION_ID,
    location,
    message,
    data,
    hypothesisId,
    timestamp: Date.now(),
  };
  const body = JSON.stringify(payload);
  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': SESSION_ID },
    body,
  }).catch(() => {});
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    fetch('/__debug_agent_ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }).catch(() => {});
  }
}
