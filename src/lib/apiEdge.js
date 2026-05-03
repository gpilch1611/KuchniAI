import { supabase } from './supabase.js';
import { createObservabilityLogger, safeObsError } from './observability.js';

const log = createObservabilityLogger('edge.client');

export const EDGE_RECIPE_ERROR_CODES = [
  'not_food',
  'limit_daily',
  'limit_hourly',
  'forbidden',
  'unauthorized',
  'ai_not_configured',
  'ai_request_failed',
  'ai_parse_failed',
  'ai_invalid_response',
  'bad_request',
  'prompt_too_long',
  'internal',
  'profile_query_failed',
  'profile_create_failed',
  'ai_transport_failed',
  'ai_timeout',
  'ai_usage_write_failed',
];

async function getSessionLocal() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** JSON export of profile + recipes (requires deployed `export-user-data` function). */
export async function exportUserDataViaEdge() {
  const session = await getSessionLocal();
  if (!session?.access_token) throw new Error('not_signed_in');
  const { data, error } = await supabase.functions.invoke('export-user-data', {
    method: 'GET',
  });
  if (error) throw error;
  return data;
}

/** Deletes the auth user (requires deployed `delete-user-account` + service role secret). */
export async function deleteAccountViaEdge() {
  const session = await getSessionLocal();
  if (!session?.access_token) throw new Error('not_signed_in');
  const { data, error } = await supabase.functions.invoke('delete-user-account', {
    method: 'POST',
    body: {},
  });
  if (error) throw error;
  return data;
}

/** Calls the Supabase Edge Function that creates a Stripe Checkout Session */
export async function createStripeCheckout(tier, interval) {
  const session = await getSessionLocal();
  if (!session?.user?.id) throw new Error('not_signed_in');
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: { tier, interval, userId: session.user.id },
  });
  if (error) throw error;
  return data.url;
}

export async function generateRecipeViaEdge(prompt) {
  const correlationId =
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
      ? crypto.randomUUID()
      : `kai-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const withEdgeMeta = (code, message, payload = null) => {
    const err = new Error(code);
    err.code = code;
    err.edgeMessage = message || '';
    err.correlationId = payload?.correlationId || correlationId;
    err.edgePayload = payload;
    return err;
  };
  const normalizeEdgePayload = payload => {
    if (!payload || typeof payload !== 'object') return null;
    const p = payload;
    const code = p.code || p.error || null;
    return {
      code: code ? String(code) : null,
      message: p.message ? String(p.message) : '',
      correlationId: p.correlationId ? String(p.correlationId) : correlationId,
      detail: p.detail || null,
      raw: p,
    };
  };

  // AI requests must stay server-side (Edge Function) to avoid exposing API secrets in the browser.
  const AI_CLIENT_INVOCATION_MS = 120_000;
  try {
    log.debug('invoke_started', { promptLength: String(prompt || '').length });
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), AI_CLIENT_INVOCATION_MS);
    let data;
    let error;
    try {
      const out = await supabase.functions.invoke('generate-recipe', {
        body: { prompt },
        signal: ctrl.signal,
      });
      data = out.data;
      error = out.error;
    } finally {
      clearTimeout(tid);
    }

    /** Supabase sets `error` to FunctionsHttpError on non-2xx; JSON body `{ error: "..." }` is on `error.context` (see functions-js docs). */
    let edgeFnErrPayload = null;
    if (error?.name === 'FunctionsHttpError' && error.context && typeof error.context.json === 'function') {
      try {
        edgeFnErrPayload = normalizeEdgePayload(await error.context.json());
      } catch {
        void 0;
      }
    }

    if (edgeFnErrPayload?.code) throw withEdgeMeta(edgeFnErrPayload.code, edgeFnErrPayload.message, edgeFnErrPayload);

    // If Edge Function returned an app-level error, throw it
    const appLevelPayload = normalizeEdgePayload(data);
    if (appLevelPayload?.code) throw withEdgeMeta(appLevelPayload.code, appLevelPayload.message, appLevelPayload);
    // If supabase invoke itself errored (404 = not deployed, network issue, etc.)
    if (error) throw error;
    if (data && typeof data === 'object') {
      data.correlationId = data.correlationId || correlationId;
    }
    log.info('invoke_succeeded', {
      correlationId: data?.correlationId || correlationId,
      mode: data?.mode || 'unknown',
    });
    return data;
  } catch (edgeErr) {
    const msg = String(edgeErr?.message || edgeErr || '');
    const nm = String(edgeErr?.name || '');
    const code = String(edgeErr?.code || '');
    const errCorrelationId = String(edgeErr?.correlationId || correlationId);
    if (nm === 'AbortError' || /\babort(ed)?\b/i.test(msg)) {
      log.error('invoke_failed', { reason: 'timeout', correlationId: errCorrelationId, error: safeObsError(edgeErr) });
      throw withEdgeMeta('ai_timeout', 'Client invocation timed out', { correlationId: errCorrelationId });
    }
    // App-level codes from Edge Function JSON — pass through to UI.
    if (EDGE_RECIPE_ERROR_CODES.includes(code) || EDGE_RECIPE_ERROR_CODES.some(k => msg.includes(k))) {
      log.warn('invoke_failed', { reason: 'edge_error', code: code || null, correlationId: errCorrelationId });
      if (EDGE_RECIPE_ERROR_CODES.includes(code)) throw edgeErr;
      throw withEdgeMeta(EDGE_RECIPE_ERROR_CODES.find(k => msg.includes(k)) || 'internal', '', { correlationId: errCorrelationId });
    }
    // True transport / missing function URL.
    if (nm === 'FunctionsFetchError' || msg.includes('Failed to send a request to the Edge Function')) {
      log.error('invoke_failed', { reason: 'transport', correlationId: errCorrelationId, error: safeObsError(edgeErr) });
      throw withEdgeMeta('edge_not_deployed', 'Edge function transport failure', { correlationId: errCorrelationId });
    }
    // Non-2xx without readable JSON body.
    if (nm === 'FunctionsHttpError') {
      log.error('invoke_failed', { reason: 'http_error', correlationId: errCorrelationId, error: safeObsError(edgeErr) });
      throw withEdgeMeta('edge_http_error', 'Non-2xx HTTP from edge function', { correlationId: errCorrelationId });
    }
    log.error('invoke_failed', { reason: 'unknown', correlationId: errCorrelationId, error: safeObsError(edgeErr) });
    throw withEdgeMeta('edge_not_deployed', 'Unknown edge invocation failure', { correlationId: errCorrelationId });
  }
}

