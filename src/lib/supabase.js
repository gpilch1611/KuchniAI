import { createClient } from '@supabase/supabase-js';

const url  = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isPlaceholder =
  !url ||
  !anonKey ||
  String(url).includes('your-project-id') ||
  String(anonKey).includes('your-anon-key');

const missingCfgMsg = 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env (replace placeholder values)';

const fail = () => {
  throw new Error(missingCfgMsg);
};

// Keep Supabase-like shape so calls such as supabase.auth.signUp(...)
// fail with a clear config error instead of "is not a function".
const noopSubscription = { unsubscribe: () => {} };

const notConfiguredClient = {
  auth: {
    signUp: fail,
    verifyOtp: fail,
    signInWithPassword: fail,
    signOut: fail,
    getSession: fail,
    getUser: () => Promise.resolve({ data: { user: null }, error: null }),
    resend: fail,
    onAuthStateChange: () => ({ data: { subscription: noopSubscription } }),
  },
  from: fail,
  rpc: fail,
  functions: {
    invoke: fail,
  },
  // Realtime stub — returns a no-op channel so Realtime setup doesn't throw
  channel: () => {
    const ch = { on: () => ch, subscribe: () => ({ unsubscribe: () => {} }) };
    return ch;
  },
  removeChannel: () => {},
};

export const supabase = (!isPlaceholder)
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : notConfiguredClient;

/** False when .env has placeholder Supabase URL/key (stub client). */
export const isSupabaseConfigured = !isPlaceholder;
