/**
 * api.js — Supabase data layer for KuchniAI
 * Replaces all window.storage (gU/sU/gP/sP/etc.) calls from the prototype.
 */
import { supabase } from './supabase.js';
export { createStripeCheckout, generateRecipeViaEdge, EDGE_RECIPE_ERROR_CODES } from './apiEdge.js';
import { ensureEnglishTitle } from './api/titleTranslation.js';
import { debugAgentLog } from './debugAgentLog.js';
import { normalizeCardMetaRaw, pickAuthorCardMeta } from './authorCardChrome.js';

const today = () => new Date().toISOString().slice(0, 10);
const GLOBAL_CHAT_FALLBACK_KEY = 'kai_global_chat_fallback';
const DM_FALLBACK_KEY = 'kai_dm_fallback';
const MISSING_RESOURCES_KEY = 'kai_missing_resources';

function readFallback(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}

function writeFallback(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { void 0; }
}

function getFallbackGlobalRows(channel) {
  const all = readFallback(GLOBAL_CHAT_FALLBACK_KEY, []);
  return all.filter(r => r.channel === channel);
}

function appendFallbackGlobalRow(row) {
  const all = readFallback(GLOBAL_CHAT_FALLBACK_KEY, []);
  const next = [...all, row].slice(-600);
  writeFallback(GLOBAL_CHAT_FALLBACK_KEY, next);
}

function getFallbackDmRows() {
  return readFallback(DM_FALLBACK_KEY, []);
}

function appendFallbackDmRow(row) {
  const all = getFallbackDmRows();
  const next = [...all, row].slice(-2000);
  writeFallback(DM_FALLBACK_KEY, next);
}

const missingResources = new Set(readFallback(MISSING_RESOURCES_KEY, []));
const isMarkedMissing = key => missingResources.has(key);
const markMissing = key => {
  if (!key || missingResources.has(key)) return;
  missingResources.add(key);
  writeFallback(MISSING_RESOURCES_KEY, Array.from(missingResources));
};
const unmarkMissing = key => {
  if (!key || !missingResources.has(key)) return;
  missingResources.delete(key);
  writeFallback(MISSING_RESOURCES_KEY, Array.from(missingResources));
};

const SOCIAL_STATUS_DEFAULT = Object.freeze({
  mode: 'online',
  reason: null,
  operation: null,
  ts: 0,
  errorCode: null,
  message: '',
});

const socialStatus = {
  global_chat: { ...SOCIAL_STATUS_DEFAULT },
  direct_messages: { ...SOCIAL_STATUS_DEFAULT },
  community_groups: { ...SOCIAL_STATUS_DEFAULT },
  community_group_chat: { ...SOCIAL_STATUS_DEFAULT },
  reports: { ...SOCIAL_STATUS_DEFAULT },
};

function setSocialStatus(module, patch = {}) {
  if (!module) return;
  const prev = socialStatus[module] || { ...SOCIAL_STATUS_DEFAULT };
  socialStatus[module] = {
    ...prev,
    ...patch,
    ts: Date.now(),
  };
}

function toApiError(rawError, { operation = 'unknown', module = 'general', source = 'supabase', code = null } = {}) {
  if (rawError?.isApiError) return rawError;
  const fallbackCode =
    code ||
    String(rawError?.code || rawError?.name || 'api_error')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
  const normalized = new Error(String(rawError?.message || fallbackCode || 'api_error'));
  normalized.name = 'ApiError';
  normalized.isApiError = true;
  normalized.code = fallbackCode || 'api_error';
  normalized.operation = operation;
  normalized.module = module;
  normalized.source = source;
  normalized.status = rawError?.status ?? null;
  normalized.details = rawError?.details ?? null;
  normalized.hint = rawError?.hint ?? null;
  normalized.cause = rawError || null;
  return normalized;
}

function markSocialOnline(module, operation) {
  setSocialStatus(module, {
    mode: 'online',
    reason: null,
    operation,
    errorCode: null,
    message: '',
  });
}

function markSocialDegraded(module, operation, reason, err = null) {
  const apiErr = err ? toApiError(err, { operation, module }) : null;
  setSocialStatus(module, {
    mode: 'degraded',
    reason,
    operation,
    errorCode: apiErr?.code || null,
    message: apiErr?.message || '',
  });
}

export function getSocialModuleStatus(module) {
  return { ...(socialStatus[module] || SOCIAL_STATUS_DEFAULT) };
}

// ── AUTH ──────────────────────────────────────────────────────────

export async function signUp(email, username, password, newsletter) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, newsletter: !!newsletter },
      // Supabase will send a 6-digit OTP to the email
      // Enable "Email OTP" in Supabase Dashboard → Auth → Settings
    },
  });
  if (error) throw error;
  // Supabase may return a "fake success" for already registered emails
  // when email confirmations are enabled (identities = []).
  if (!data?.session && Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
    throw new Error('email_exists');
  }
  return data;
}

export async function verifyOtp(email, token) {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'signup',
  });
  if (error) throw error;
  return data;
}

export async function signIn(emailOrUsername, password) {
  let email = emailOrUsername;
  const loginMode = emailOrUsername.includes('@') ? 'email' : 'username';
  // #region agent log
  debugAgentLog({ location: 'api.js:signIn', message: 'start', data: { loginMode }, hypothesisId: 'H-login-A' });
  // #endregion

  // If input looks like a username (no @), resolve to email first
  if (!emailOrUsername.includes('@')) {
    const { data, error } = await supabase.rpc('get_email_by_username', {
      uname: emailOrUsername,
    });
    // #region agent log
    debugAgentLog({ location: 'api.js:signIn', message: 'rpc_get_email', data: { rpcCode: String(error?.code || ''), hasEmail: !!data }, hypothesisId: 'H-login-B' });
    // #endregion
    if (error || !data) throw new Error('login_not_found');
    email = data;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // #region agent log
  debugAgentLog({ location: 'api.js:signIn', message: 'signInWithPassword', data: { ok: !error, pwdCode: String(error?.code || ''), pwdMsg: String(error?.message || '').slice(0, 100) }, hypothesisId: 'H-login-C' });
  // #endregion
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

/** Sign out on all devices (revokes refresh tokens). Falls back to local sign-out if unsupported. */
export async function signOutEverywhere() {
  const { error } = await supabase.auth.signOut({ scope: 'global' });
  if (error) {
    await supabase.auth.signOut();
  }
}

/** Updates password for the current session (Supabase Auth). Min length enforced client-side. */
export async function updateAuthPassword(newPassword) {
  const pwd = String(newPassword || "");
  if (pwd.length < 4) throw new Error("password_too_short");
  const { error } = await supabase.auth.updateUser({ password: pwd });
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Returns merged { id, username, email, isAdmin, isBanned, tier, newsletter } or null */
export async function getCurrentUser() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    // #region agent log
    debugAgentLog({ location: 'api.js:getCurrentUser', message: 'no_auth_user', data: { authCode: String(authError?.code || ''), hasUser: !!user }, hypothesisId: 'H-login-D' });
    // #endregion
    return null;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, username, is_admin, is_banned, tier, newsletter, notif_seen_at')
    .eq('id', user.id)
    .single();

  if (error || !profile) {
    // #region agent log
    debugAgentLog({ location: 'api.js:getCurrentUser', message: 'profile_missing', data: { profCode: String(error?.code || ''), profHint: String(error?.hint || '').slice(0, 60), hasProfile: !!profile }, hypothesisId: 'H-login-D' });
    // #endregion
    return null;
  }
  if (profile.is_banned) { await signOut(); return null; }

  // Backward compatibility: some users could have newsletter=true with tier still set to free
  // from older flows before self_enable_newsletter RPC was introduced.
  const rawTier = profile.tier || 'free';
  const shouldPromoteLegacyNewsletter = !!profile.newsletter && rawTier === 'free';
  if (shouldPromoteLegacyNewsletter) {
    try {
      await supabase.rpc('self_enable_newsletter');
      profile.tier = 'newsletter';
    } catch {
      // Graceful fallback for environments without the RPC applied yet.
      profile.tier = 'newsletter';
    }
  }

  return {
    id:         profile.id,
    username:   profile.username,
    email:      user.email,
    isAdmin:    profile.is_admin,
    isBanned:   profile.is_banned,
    tier:       profile.tier || 'free',
    newsletter: profile.newsletter || false,
    notifSeenAt: profile.notif_seen_at || 0,
  };
}

export async function resendOtp(email) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw error;
}

// ── RECIPES — PRIVATE ────────────────────────────────────────────

export async function getMyRecipes() {
  const session = await getSession();
  if (!session) return [];

  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .eq('author_id', session.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) console.warn('[getMyRecipes]', error);
    return [];
  }
  return (data || []).map(normalizeRecipe);
}

export async function addRecipe(recipe) {
  const session = await getSession();
  if (!session) throw new Error('Not authenticated');
  const titleEN = await ensureEnglishTitle(recipe);
  const { data, error } = await supabase
    .from('recipes')
    .insert({
      author_id:     session.user.id,
      author_name:   recipe.authorName || '',
      title:         recipe.title,
      title_en:      titleEN || null,
      meat_type:     recipe.meatType,
      flavor:        recipe.flavor,
      time_minutes:  recipe.timeMinutes,
      portions:      recipe.portions || 3,
      calories:      recipe.calories || null,
      protein:       recipe.protein || null,
      carbs:         recipe.carbs || null,
      fat:           recipe.fat || null,
      photo:         recipe.photo || null,
      tags:          recipe.tags || [],
      ingredients:   recipe.ingredients || [],
      steps:         recipe.steps || [],
      notes:         recipe.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return normalizeRecipe(data);
}

export async function updateRecipe(id, patch) {
  const dbPatch = {};
  if (patch.title        !== undefined) dbPatch.title         = patch.title;
  if (patch.titleEN      !== undefined) dbPatch.title_en      = patch.titleEN;
  if (patch.title !== undefined && patch.titleEN === undefined) {
    const autoTitleEN = await ensureEnglishTitle({ title: patch.title });
    if (autoTitleEN) dbPatch.title_en = autoTitleEN;
  }
  if (patch.photo        !== undefined) dbPatch.photo         = patch.photo;
  if (patch.notes        !== undefined) dbPatch.notes         = patch.notes;
  if (patch.rating       !== undefined) dbPatch.private_rating = patch.rating;
  if (patch.isPublished  !== undefined) dbPatch.is_published  = patch.isPublished;
  if (patch.publishedAt  !== undefined) dbPatch.published_at  = patch.publishedAt;
  if (patch.tags         !== undefined) dbPatch.tags          = patch.tags;
  if (patch.ingredients  !== undefined) dbPatch.ingredients   = patch.ingredients;
  if (patch.steps        !== undefined) dbPatch.steps         = patch.steps;

  const { data, error } = await supabase
    .from('recipes')
    .update(dbPatch)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return normalizeRecipe(data);
}

export async function deleteRecipe(id) {
  const { error } = await supabase.from('recipes').delete().eq('id', id);
  if (error) throw error;
}

export async function shareRecipe(id, authorName) {
  const { error } = await supabase
    .from('recipes')
    .update({
      is_published: true,
      author_name:  authorName,
      published_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}

export async function unshareRecipe(id) {
  const { error } = await supabase
    .from('recipes')
    .update({ is_published: false, published_at: null })
    .eq('id', id);
  if (error) throw error;
}

function pickAuthorCardMetaFromRow(r) {
  const raw = r?.authorCardMeta ?? r?.author_card_meta;
  return normalizeCardMetaRaw(raw);
}

/**
 * Merges `authorCardMeta` from `get_public_profile_meta` for every distinct author (anon-safe).
 * The public view can omit or flatten chrome (e.g. color vs nickColor); skipping RPC when
 * `profileTheme !== 'none'` left non-admin cards on view-only defaults while admins saw full meta.
 */
async function enrichPublicRecipesAuthorCardMeta(mapped) {
  if (!Array.isArray(mapped) || mapped.length === 0) return mapped;
  const ids = [...new Set(mapped.map((r) => r.authorId).filter(Boolean))];
  if (!ids.length) return mapped;
  const chunkSize = 10;
  const cardById = {};
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (authorId) => {
        try {
          const { data, error } = await supabase.rpc('get_public_profile_meta', {
            p_user_id: authorId,
          });
          if (error) return;
          const meta = normalizeCardMetaRaw(data) || {};
          if (!Object.keys(meta).length) return;
          const picked = pickAuthorCardMeta(meta);
          if (picked && typeof picked === 'object') cardById[String(authorId)] = picked;
        } catch {
          /* ignore */
        }
      }),
    );
  }
  const enriched = Object.keys(cardById).length;
  // #region agent log
  if (enriched > 0) {
    debugAgentLog({
      location: 'api.js:enrichPublicRecipesAuthorCardMeta',
      message: 'enrich_done',
      data: { nRecipes: mapped.length, nDistinctAuthors: ids.length, nEnrichedAuthors: enriched },
      hypothesisId: 'H_world',
    });
  }
  // #endregion
  if (!enriched) return mapped;
  return mapped.map((r) => {
    const card = cardById[String(r.authorId)];
    return card ? { ...r, authorCardMeta: card } : r;
  });
}

// ── RECIPES — PUBLIC ─────────────────────────────────────────────

export async function getPublicRecipes() {
  const { data, error } = await supabase
    .from('public_recipes_view')
    .select('*')
    .order('"publishedAt"', { ascending: false });


  if (error) throw error;
  const mapped = (data || []).map(r => ({
    ...r,
    id:             r.id,
    authorId:       r.author_id,
    authorName:     r.authorName,
    authorTier:     r.authorTier,
    authorCardMeta: pickAuthorCardMetaFromRow(r),
    titleEN:        r.titleEN,
    meatType:       r.meatType,
    timeMinutes:    r.timeMinutes,
    publishedAt:    r.publishedAt,
    createdAt:      r.createdAt,
    likes:          r.likes   || [],
    ratings:        r.ratings || {},
    comments:       r.comments || [],
  }));
  // #region agent log
  if (mapped.length > 0) {
    const row0 = mapped[0];
    const raw0 = data[0] && typeof data[0] === 'object' ? data[0] : {};
    debugAgentLog({ location: 'api.js:getPublicRecipes', message: 'sample_row0', data: { n: mapped.length, authorId: row0?.authorId, theme: row0?.authorCardMeta?.profileTheme, hasACM: !!row0?.authorCardMeta, hasRawCamel: !!raw0.authorCardMeta, hasRawSnake: !!raw0.author_card_meta, altKeys: Object.keys(raw0).filter((k) => /author|card|meta/i.test(k)) }, hypothesisId: 'H4' });
  }
  // #endregion
  return enrichPublicRecipesAuthorCardMeta(mapped);
}

/** Reload a single public recipe by id */
export async function getPublicRecipe(id) {
  const { data, error } = await supabase
    .from('public_recipes_view')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return null;
  const one = {
    ...data,
    authorId:       data.author_id,
    authorName:     data.authorName,
    authorTier:     data.authorTier,
    authorCardMeta: pickAuthorCardMetaFromRow(data),
    titleEN:        data.titleEN,
    meatType:       data.meatType,
    timeMinutes:    data.timeMinutes,
    publishedAt:    data.publishedAt,
    createdAt:      data.createdAt,
    likes:          data.likes   || [],
    ratings:        data.ratings || {},
    comments:       data.comments || [],
  };
  const [fixed] = await enrichPublicRecipesAuthorCardMeta([one]);
  return fixed || one;
}

export async function toggleLike(recipeId) {
  const session = await getSession();
  if (!session) return;
  const uid = session.user.id;

  const { data: existing } = await supabase
    .from('recipe_likes')
    .select('user_id')
    .eq('recipe_id', recipeId)
    .eq('user_id', uid)
    .maybeSingle();

  if (existing) {
    await supabase.from('recipe_likes').delete()
      .eq('recipe_id', recipeId).eq('user_id', uid);
  } else {
    await supabase.from('recipe_likes').insert({ recipe_id: recipeId, user_id: uid });
  }
  return getPublicRecipe(recipeId);
}

export async function rateRecipe(recipeId, rating) {
  const session = await getSession();
  if (!session) return;

  await supabase.from('recipe_ratings').upsert(
    { recipe_id: recipeId, user_id: session.user.id, rating, updated_at: new Date().toISOString() },
    { onConflict: 'recipe_id,user_id' }
  );
  return getPublicRecipe(recipeId);
}

export async function addComment(recipeId, text, userName) {
  const session = await getSession();
  if (!session) return;
  const { error } = await supabase.from('recipe_comments').insert({
    recipe_id: recipeId,
    user_id:   session.user.id,
    user_name: userName,
    text,
  });
  if (error) throw toApiError(error, { operation: 'addComment', module: 'comments' });
  return getPublicRecipe(recipeId);
}

export async function deleteComment(commentId, recipeId) {
  const { error } = await supabase.from('recipe_comments').delete().eq('id', commentId);
  if (error) throw toApiError(error, { operation: 'deleteComment', module: 'comments' });
  return getPublicRecipe(recipeId);
}

// ── FAVORITES ────────────────────────────────────────────────────

export async function getFavorites() {
  const session = await getSession();
  if (!session) return [];

  const { data } = await supabase
    .from('favorites')
    .select('recipe_id')
    .eq('user_id', session.user.id);

  return (data || []).map(r => r.recipe_id);
}

export async function addFavorite(recipeId) {
  const session = await getSession();
  if (!session) return;
  const { error } = await supabase.from('favorites').insert({ user_id: session.user.id, recipe_id: recipeId });
  if (error) throw toApiError(error, { operation: 'addFavorite', module: 'favorites' });
}

export async function removeFavorite(recipeId) {
  const session = await getSession();
  if (!session) return;
  const { error } = await supabase.from('favorites')
    .delete()
    .eq('user_id', session.user.id)
    .eq('recipe_id', recipeId);
  if (error) throw toApiError(error, { operation: 'removeFavorite', module: 'favorites' });
}

// ── AI USAGE ─────────────────────────────────────────────────────

export async function getAiUsage(userId) {
  const { data, error } = await supabase
    .from('ai_usage')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn('[getAiUsage]', error);
    }
    return { date: today(), count: 0, last_used: 0, reward_count: 0 };
  }
  if (!data || data.date !== today()) {
    return { date: today(), count: 0, last_used: 0, reward_count: 0 };
  }
  return data;
}

export async function recordAiUse(userId) {
  const usage = await getAiUsage(userId);
  const count = (usage.date === today() ? usage.count : 0) + 1;
  const { error } = await supabase.from('ai_usage').upsert(
    { user_id: userId, date: today(), count, last_used: Date.now(), reward_count: usage.reward_count },
    { onConflict: 'user_id' }
  );
  if (error && typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn('[recordAiUse]', error);
  }
}

export async function recordAdReward(userId) {
  const usage = await getAiUsage(userId);
  const count  = (usage.date === today() ? usage.count  : 0) + 1;
  const reward = (usage.date === today() ? usage.reward_count : 0) + 1;
  const { error } = await supabase.from('ai_usage').upsert(
    { user_id: userId, date: today(), count, last_used: Date.now(), reward_count: reward },
    { onConflict: 'user_id' }
  );
  if (error && typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn('[recordAdReward]', error);
  }
}

// ── AI HISTORY ───────────────────────────────────────────────────

export async function getAiHistory(userId) {
  const { data } = await supabase
    .from('ai_history')
    .select('id, recipe_id, title, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  return (data || []).map(h => ({
    id:        h.recipe_id || h.id,
    title:     h.title,
    createdAt: h.created_at,
  }));
}

export async function addAiHistory(userId, recipeId, title) {
  await supabase.from('ai_history').insert({ user_id: userId, recipe_id: recipeId, title });

  // Prune to 20 entries
  const { data } = await supabase
    .from('ai_history')
    .select('id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (data && data.length > 20) {
    const toDelete = data.slice(20).map(r => r.id);
    await supabase.from('ai_history').delete().in('id', toDelete);
  }
}

// ── NOTIFICATIONS ────────────────────────────────────────────────

export async function getNotifSeenAt(userId) {
  const { data } = await supabase
    .from('profiles')
    .select('notif_seen_at')
    .eq('id', userId)
    .single();
  return data?.notif_seen_at || 0;
}

export async function setNotifSeenAt(userId, timestamp) {
  await supabase.from('profiles').update({ notif_seen_at: timestamp }).eq('id', userId);
}

// ── FAMILY ───────────────────────────────────────────────────────

export async function getFamilyChat() {
  const { data } = await supabase
    .from('family_chat')
    .select('*')
    .order('created_at', { ascending: true });

  return (data || []).map(m => ({
    id:        m.id,
    userId:    m.user_id,
    userName:  m.user_name,
    text:      m.text,
    createdAt: m.created_at,
  }));
}

export async function sendFamilyMessage(userId, userName, text) {
  const { data, error } = await supabase
    .from('family_chat')
    .insert({ user_id: userId, user_name: userName, text })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, userId: data.user_id, userName: data.user_name, text: data.text, createdAt: data.created_at };
}

export async function getFamilyCollections() {
  const { data } = await supabase
    .from('family_collections')
    .select('*, family_collection_recipes(recipe_id)')
    .order('created_at', { ascending: false });

  return (data || []).map(c => ({
    id:          c.id,
    name:        c.name,
    createdBy:   c.created_by,
    creatorName: c.creator_name,
    createdAt:   c.created_at,
    recipeIds:   (c.family_collection_recipes || []).map(r => r.recipe_id),
  }));
}

export async function createFamilyCollection(userId, creatorName, name) {
  const { data, error } = await supabase
    .from('family_collections')
    .insert({ created_by: userId, creator_name: creatorName, name })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, name: data.name, createdBy: data.created_by, creatorName: data.creator_name, createdAt: data.created_at, recipeIds: [] };
}

export async function getFamilySharedRecipes() {
  const { data } = await supabase
    .from('family_shared_recipes')
    .select('*, recipes(*)')
    .order('shared_at', { ascending: false });

  return (data || []).map(s => ({
    ...normalizeRecipe(s.recipes),
    sharedBy:   s.shared_by_name,
    sharedAt:   s.shared_at,
  }));
}

export async function shareRecipeToFamily(userId, userName, recipeId) {
  await supabase.from('family_shared_recipes').upsert(
    { recipe_id: recipeId, shared_by: userId, shared_by_name: userName },
    { onConflict: 'recipe_id' }
  );
}

// ── ADMIN ────────────────────────────────────────────────────────

export async function getPublicProfilesByUsernames(usernames = []) {
  const normalized = Array.from(
    new Set(
      (Array.isArray(usernames) ? usernames : [])
        .map((name) => String(name || '').trim())
        .filter(Boolean),
    ),
  );
  if (normalized.length === 0) return [];

  const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_profiles_by_usernames', {
    p_usernames: normalized,
  });
  if (!rpcError) {
    return (rpcData || []).map((u) => ({
      id: u.id,
      username: u.username,
      tier: u.tier || 'free',
      createdAt: u.created_at,
    }));
  }
  if (!isMissingRpcError(rpcError)) throw rpcError;

  // Backward compatibility for environments before the RPC migration.
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, tier, created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  const wanted = new Set(normalized.map((name) => name.toLowerCase()));
  return (data || []).map((u) => ({
    id: u.id,
    username: u.username,
    tier: u.tier || 'free',
    createdAt: u.created_at,
  })).filter((u) => wanted.has(String(u.username || '').toLowerCase()));
}

export async function getAllUsers(options = {}) {
  const p_sort = options.sort || 'created_at';
  const p_dir = options.dir || 'desc';
  const { data: rpcData, error: rpcError } = await supabase.rpc('admin_list_profiles', {
    p_sort,
    p_dir,
  });
  if (!rpcError) {
    return (rpcData || []).map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email ?? '',
      isAdmin: u.is_admin,
      isBanned: u.is_banned,
      tier: u.tier || 'free',
      newsletter: u.newsletter,
      streak: u.streak ?? 0,
      totalCooked: u.total_cooked ?? 0,
      perkCount: Number(u.perk_count ?? 0),
      discoverable: !!u.discoverable,
      homeLat: u.home_lat,
      homeLng: u.home_lng,
      lastSignInAt: u.last_sign_in_at,
      createdAt: u.created_at,
    }));
  }
  if (!isMissingRpcError(rpcError)) throw rpcError;

  // Backward compatibility for environments before admin_list_profiles RPC exists.
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, is_admin, is_banned, tier, newsletter, created_at, streak, total_cooked, discoverable, home_lat, home_lng')
    .order('created_at', { ascending: true });
  if (error) throw error;

  return (data || []).map((u) => ({
    id: u.id,
    username: u.username,
    email: '',
    isAdmin: u.is_admin,
    isBanned: u.is_banned,
    tier: u.tier || 'free',
    newsletter: u.newsletter,
    streak: u.streak ?? 0,
    totalCooked: u.total_cooked ?? 0,
    perkCount: 0,
    discoverable: !!u.discoverable,
    homeLat: u.home_lat,
    homeLng: u.home_lng,
    lastSignInAt: null,
    createdAt: u.created_at,
  }));
}

export async function setUserTier(userId, tier) {
  const allowed = ['free', 'newsletter', 'basic', 'premium', 'pro', 'family'];
  if (!allowed.includes(tier)) throw new Error('invalid_tier');
  const { error } = await supabase.from('profiles').update({ tier }).eq('id', userId);
  if (error) throw error;
}

export async function setBanStatus(userId, isBanned) {
  const { error } = await supabase.from('profiles').update({ is_banned: isBanned }).eq('id', userId);
  if (error) throw error;
}

export async function adminDeleteRecipe(recipeId) {
  await supabase.from('recipes').delete().eq('id', recipeId);
}

export async function getModerators() {
  const { data, error } = await supabase.from('moderators').select('user_id');
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map(m => m.user_id);
}

export async function setModerator(userId, enabled) {
  if (enabled) {
    const session = await getSession();
    const { error } = await supabase
      .from('moderators')
      .upsert({ user_id: userId, granted_by: session?.user?.id || null }, { onConflict: 'user_id' });
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from('moderators').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function createReport(payload) {
  const { error } = await supabase.from('reports').insert({
    type: payload.type,
    target_id: payload.targetId || null,
    target_name: payload.targetName || null,
    reason: payload.reason || null,
    text: payload.text || null,
    reporter_id: payload.reporterId || null,
    reporter_name: payload.reporterName || '',
    status: 'pending',
  });
  if (error) {
    if (isMissingTableError(error)) return false;
    markSocialDegraded('reports', 'createReport', 'fetch_error', error);
    throw toApiError(error, { operation: 'createReport', module: 'reports' });
  }
  markSocialOnline('reports', 'createReport');
  return true;
}

export async function getReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map(r => ({
    id: r.id,
    type: r.type,
    targetId: r.target_id,
    targetName: r.target_name,
    reason: r.reason,
    text: r.text,
    reporterId: r.reporter_id,
    reporterName: r.reporter_name,
    date: r.created_at,
    status: r.status,
  }));
}

export async function resolveReport(reportId) {
  const session = await getSession();
  const { error } = await supabase
    .from('reports')
    .update({ status: 'resolved', resolved_by: session?.user?.id || null, resolved_at: new Date().toISOString() })
    .eq('id', reportId);
  if (error) throw error;
}

export async function deleteReport(reportId) {
  const { error } = await supabase.from('reports').delete().eq('id', reportId);
  if (error) throw error;
}

export async function getUserPerks(userId) {
  const { data, error } = await supabase
    .from('user_perks')
    .select('perk_id')
    .eq('user_id', userId);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map(r => r.perk_id);
}

export async function grantUserPerk(userId, perkId, source = 'manual') {
  const { error } = await supabase
    .from('user_perks')
    .upsert({ user_id: userId, perk_id: perkId, source }, { onConflict: 'user_id,perk_id' });
  if (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
  return true;
}

export async function revokeUserPerk(userId, perkId) {
  const { error } = await supabase.from('user_perks').delete().eq('user_id', userId).eq('perk_id', perkId);
  if (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
  return true;
}

export async function generateInviteCode(adminId, adminName) {
  const code = 'FAM-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  await supabase.from('invite_codes').insert({
    code,
    created_by:   adminId,
    creator_name: adminName,
  });
  return code;
}

export async function getInviteCodes() {
  const { data } = await supabase
    .from('invite_codes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  return (data || []).map(c => ({
    code:       c.code,
    createdBy:  c.creator_name,
    createdAt:  c.created_at,
    used:       !!c.used_by,
  }));
}

/** User redeems a FAM- code → upgrades to PRO tier (RPC; no broad invite_codes SELECT). */
export async function redeemFamilyCode(userId, code) {
  void userId;
  const { error } = await supabase.rpc('redeem_family_invite_code', { raw_code: code });
  if (error) throw new Error('invalid_code');
}

const RECIPE_PHOTOS_BUCKET = 'recipe-photos';

/** Upload recipe image to Storage (`userId/recipeId.ext`); returns public object URL. */
export async function uploadRecipePhoto(userId, recipeId, file) {
  if (!userId || !recipeId || !file) throw new Error('uploadRecipePhoto: missing args');
  const mime = String(file.type || '');
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  const path = `${userId}/${recipeId}.${ext}`;
  const { error } = await supabase.storage.from(RECIPE_PHOTOS_BUCKET).upload(path, file, {
    upsert: true,
    cacheControl: '3600',
    contentType: mime || 'image/jpeg',
  });
  if (error) throw error;
  const { data } = supabase.storage.from(RECIPE_PHOTOS_BUCKET).getPublicUrl(path);
  return data?.publicUrl || '';
}

// ── NEWSLETTER ───────────────────────────────────────────────────

export async function updateUsername(userId, newUsername) {
  const { error } = await supabase.from('profiles').update({ username: newUsername }).eq('id', userId);
  if (error) throw error;
}

export async function subscribeNewsletter(userId) {
  const { error: rpcError } = await supabase.rpc('self_enable_newsletter');
  if (!rpcError) return;

  // Backward compatibility fallback for environments without the RPC yet.
  const { error: tierUpgradeError } = await supabase.from('profiles').update({
    newsletter: true,
    tier:       'newsletter',
  }).eq('id', userId).eq('tier', 'free');
  if (!tierUpgradeError) return;

  const { error: newsletterOnlyError } = await supabase
    .from('profiles')
    .update({ newsletter: true })
    .eq('id', userId);
  if (newsletterOnlyError) throw newsletterOnlyError;
}

export async function unsubscribeNewsletter(userId) {
  const { error: rpcError } = await supabase.rpc('self_disable_newsletter');
  if (!rpcError) return;

  // Backward compatibility fallback for environments without the RPC yet.
  let tier = null;
  try {
    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('tier')
      .eq('id', userId)
      .single();
    if (!profileError) tier = profileRow?.tier || null;
  } catch {
    tier = null;
  }

  const patch = { newsletter: false };
  if (tier === 'newsletter') patch.tier = 'free';
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

// ── STRIPE CHECKOUT + EDGE AI moved to apiEdge.js (re-exported at top) ──

// ── PROFILE META ─────────────────────────────────────────────────

function isMissingColumnError(error) {
  const msg = String(error?.message || "").toLowerCase();
  const details = String(error?.details || "").toLowerCase();
  const hint = String(error?.hint || "").toLowerCase();
  const code = String(error?.code || "");
  const status = Number(error?.status || 0);
  return (
    code === "42703" ||
    code === "PGRST204" ||
    status === 404 ||
    (status === 400 && msg.includes("bad request")) ||
    (msg.includes("column") && msg.includes("does not exist")) ||
    details.includes("does not exist") ||
    msg.includes("could not find the") && msg.includes("column") ||
    msg.includes("not found") ||
    hint.includes("schema cache")
  );
}

function isMissingTableError(error) {
  const msg = String(error?.message || "").toLowerCase();
  const details = String(error?.details || "").toLowerCase();
  const code = String(error?.code || "");
  const status = Number(error?.status || 0);
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    status === 404 ||
    (msg.includes("relation") && msg.includes("does not exist")) ||
    msg.includes("could not find the table") ||
    msg.includes("not found") ||
    details.includes("could not find the table")
  );
}

function isMissingRpcError(error) {
  const msg = String(error?.message || "").toLowerCase();
  const details = String(error?.details || "").toLowerCase();
  const hint = String(error?.hint || "").toLowerCase();
  const code = String(error?.code || "");
  const status = Number(error?.status || 0);
  return (
    code === "PGRST202" ||
    code === "42883" ||
    status === 404 ||
    msg.includes("function") && msg.includes("does not exist") ||
    msg.includes("could not find the function") ||
    details.includes("function") && details.includes("does not exist") ||
    hint.includes("schema cache")
  );
}

/** Maps Postgres `raise exception 'code'` messages from social RPCs to a stable client code. */
function inferSocialRpcCode(err) {
  const raw = String(err?.message || err?.details || "").trim();
  const m = raw.toLowerCase();
  const codes = [
    "dm_blocked",
    "dm_blocked_by_recipient_privacy",
    "friend_blocked",
    "already_friends",
    "incoming_pending_respond_first",
    "no_pending_request",
    "target_not_found",
    "invalid_target",
    "invalid_from",
    "invalid_recipient",
    "recipient_not_found",
    "admin_required",
    "not_authenticated",
    "location_cooldown",
    "viewer_no_home_location",
  ];
  for (const c of codes) {
    if (m === c || m.endsWith(c) || m.includes(c)) return c;
  }
  return null;
}

export async function updateProfileMeta(userId, meta) {
  if (isMarkedMissing('profiles.profile_meta')) return;
  const { error } = await supabase.from('profiles').update({ profile_meta: meta }).eq('id', userId);
  if (error) {
    if (isMissingColumnError(error) || isMissingTableError(error)) {
      markMissing('profiles.profile_meta');
      return;
    }
    throw error;
  }
}

export async function getProfileMeta(userId) {
  if (isMarkedMissing('profiles.profile_meta')) return {};
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const selfId = session?.user?.id ?? null;

  /** Własny profil: bez zmian (RLS pozwala na SELECT własnego wiersza). */
  if (selfId && userId === selfId) {
    const { data, error } = await supabase.from('profiles').select('profile_meta').eq('id', userId).single();
    if (error) {
      if (isMissingColumnError(error) || isMissingTableError(error)) {
        markMissing('profiles.profile_meta');
        return {};
      }
      throw error;
    }
    const meta = data?.profile_meta || {};
    // #region agent log
    debugAgentLog({ location: 'api.js:getProfileMeta', message: 'self_direct', data: { userId, selfId, path: 'self_direct', theme: meta?.profileTheme, keyCount: Object.keys(meta || {}).length }, hypothesisId: 'H1' });
    // #endregion
    return meta;
  }

  /** Cudzy profil: po migracji 027 bez RPC nie da się odczytać profile_meta (RLS). */
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_profile_meta', {
    p_user_id: userId,
  });
  if (!rpcError) {
    const out = rpcData != null && typeof rpcData === 'object' ? rpcData : {};
    // #region agent log
    debugAgentLog({ location: 'api.js:getProfileMeta', message: 'rpc_ok', data: { userId, selfId, path: 'rpc', theme: out?.profileTheme, keyCount: Object.keys(out || {}).length }, hypothesisId: 'H1' });
    // #endregion
    return out;
  }
  // #region agent log
  debugAgentLog({ location: 'api.js:getProfileMeta', message: 'rpc_err', data: { userId, selfId, code: String(rpcError?.code || ''), msg: String(rpcError?.message || '').slice(0, 120), missing: isMissingRpcError(rpcError) }, hypothesisId: 'H1' });
  // #endregion
  if (!isMissingRpcError(rpcError)) {
    throw toApiError(rpcError, { operation: 'getProfileMeta', module: 'profile' });
  }
  const { data: fb, error: fbErr } = await supabase
    .from('profiles')
    .select('profile_meta')
    .eq('id', userId)
    .maybeSingle();
  if (!fbErr && fb) {
    const m = fb.profile_meta || {};
    // #region agent log
    debugAgentLog({ location: 'api.js:getProfileMeta', message: 'fallback_select', data: { userId, selfId, theme: m?.profileTheme, keyCount: Object.keys(m || {}).length }, hypothesisId: 'H1' });
    // #endregion
    return m;
  }
  // #region agent log
  debugAgentLog({ location: 'api.js:getProfileMeta', message: 'empty_return', data: { userId, selfId, fbErr: String(fbErr?.message || '').slice(0, 80) }, hypothesisId: 'H2' });
  // #endregion
  return {};
}

export async function updateFollowRelation({ actorUserId, targetUserId, follow }) {
  if (!actorUserId || !targetUserId) throw new Error('invalid_follow_payload');
  if (actorUserId === targetUserId) throw new Error('self_follow_not_allowed');
  const insertOrDelete = follow
    ? supabase.from('user_follows').upsert({ follower_id: actorUserId, followed_id: targetUserId }, { onConflict: 'follower_id,followed_id' })
    : supabase.from('user_follows').delete().eq('follower_id', actorUserId).eq('followed_id', targetUserId);
  const { error: followTableError } = await insertOrDelete;
  if (!followTableError) {
    return { nextActorMeta: null, nextTargetMeta: null };
  }
  if (!isMissingTableError(followTableError)) {
    throw followTableError;
  }
  const [actorMetaRaw, targetMetaRaw] = await Promise.all([
    getProfileMeta(actorUserId),
    getProfileMeta(targetUserId),
  ]);
  const actorMeta = actorMetaRaw && typeof actorMetaRaw === 'object' ? actorMetaRaw : {};
  const targetMeta = targetMetaRaw && typeof targetMetaRaw === 'object' ? targetMetaRaw : {};
  const actorFollowing = Array.isArray(actorMeta.following) ? actorMeta.following : [];
  const targetFollowers = Array.isArray(targetMeta.followers) ? targetMeta.followers : [];
  const nextFollowing = follow
    ? Array.from(new Set([...actorFollowing, targetUserId]))
    : actorFollowing.filter(id => id !== targetUserId);
  const nextFollowers = follow
    ? Array.from(new Set([...targetFollowers, actorUserId]))
    : targetFollowers.filter(id => id !== actorUserId);
  const nextActorMeta = { ...actorMeta, following: nextFollowing };
  const nextTargetMeta = { ...targetMeta, followers: nextFollowers };
  await Promise.all([
    updateProfileMeta(actorUserId, nextActorMeta),
    updateProfileMeta(targetUserId, nextTargetMeta),
  ]);
  return { nextActorMeta, nextTargetMeta };
}

export async function sendFriendRequest(toUserId) {
  if (!toUserId) throw new Error("invalid_friend_target");
  const { error } = await supabase.rpc("social_friend_send", { p_to_id: toUserId });
  if (error) {
    if (isMissingRpcError(error)) return;
    throw toApiError(error, {
      operation: "sendFriendRequest",
      module: "social",
      code: inferSocialRpcCode(error) || undefined,
    });
  }
}

export async function respondFriendRequest(fromUserId, accept) {
  if (!fromUserId) throw new Error("invalid_friend_from");
  const { error } = await supabase.rpc("social_friend_respond", {
    p_from_id: fromUserId,
    p_accept: !!accept,
  });
  if (error) {
    if (isMissingRpcError(error)) return;
    throw toApiError(error, {
      operation: "respondFriendRequest",
      module: "social",
      code: inferSocialRpcCode(error) || undefined,
    });
  }
}

export async function getFriendStatusWith(otherUserId) {
  if (!otherUserId) return { outgoing_pending: false, incoming_pending: false, friends: false };
  const { data, error } = await supabase.rpc("social_friend_status", { p_other: otherUserId });
  if (error) {
    if (isMissingRpcError(error)) return { outgoing_pending: false, incoming_pending: false, friends: false };
    throw toApiError(error, {
      operation: "getFriendStatusWith",
      module: "social",
      code: inferSocialRpcCode(error) || undefined,
    });
  }
  const d = data && typeof data === "object" ? data : {};
  return {
    outgoing_pending: !!d.outgoing_pending,
    incoming_pending: !!d.incoming_pending,
    friends: !!d.friends,
  };
}

export async function listMyBlockedUserIds() {
  const session = await getSession();
  const uid = session?.user?.id;
  if (!uid) return [];
  const { data, error } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", uid);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw toApiError(error, { operation: "listMyBlockedUserIds", module: "social" });
  }
  return (data || []).map((row) => row.blocked_id);
}

export async function blockUser(blockedId) {
  const session = await getSession();
  const uid = session?.user?.id;
  if (!uid) throw toApiError(new Error("not_authenticated"), { operation: "blockUser", module: "social", code: "not_authenticated" });
  if (!blockedId || blockedId === uid) throw new Error("invalid_block_payload");
  const { error } = await supabase.from("user_blocks").insert({ blocker_id: uid, blocked_id: blockedId });
  if (error) {
    if (isMissingTableError(error)) return;
    throw toApiError(error, { operation: "blockUser", module: "social" });
  }
}

export async function unblockUser(blockedId) {
  const session = await getSession();
  const uid = session?.user?.id;
  if (!uid) throw toApiError(new Error("not_authenticated"), { operation: "unblockUser", module: "social", code: "not_authenticated" });
  if (!blockedId) throw new Error("invalid_block_payload");
  const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", uid).eq("blocked_id", blockedId);
  if (error) {
    if (isMissingTableError(error)) return;
    throw toApiError(error, { operation: "unblockUser", module: "social" });
  }
}

export async function listMyBlocksDetailed() {
  const { data, error } = await supabase.rpc("list_my_blocks_detailed");
  if (error) {
    if (isMissingRpcError(error)) return [];
    throw toApiError(error, { operation: "listMyBlocksDetailed", module: "social" });
  }
  return (data || []).map((row) => ({
    blockedId: row.blocked_id,
    username: row.username,
  }));
}

export async function profileSetHomeLocation({ lat, lng, discoverable, consent }) {
  const { error } = await supabase.rpc("profile_set_home_location", {
    p_lat: lat,
    p_lng: lng,
    p_discoverable: !!discoverable,
    p_consent: !!consent,
  });
  if (error) {
    if (isMissingRpcError(error)) return;
    throw toApiError(error, {
      operation: "profileSetHomeLocation",
      module: "profile",
      code: inferSocialRpcCode(error) || undefined,
    });
  }
}

export async function discoverNearbyProfiles(radiusKm = 50, limit = 40) {
  const { data, error } = await supabase.rpc("discover_nearby_profiles", {
    p_radius_km: radiusKm,
    p_limit: limit,
  });
  if (error) {
    if (isMissingRpcError(error)) return [];
    throw toApiError(error, {
      operation: "discoverNearbyProfiles",
      module: "social",
      code: inferSocialRpcCode(error) || undefined,
    });
  }
  return (data || []).map((row) => ({
    id: row.id,
    username: row.username,
    distanceKm: row.distance_km,
    tier: row.tier,
  }));
}

export async function discoverPublicGroupsNearby(radiusKm = 50, limit = 30) {
  const { data, error } = await supabase.rpc("discover_public_groups_nearby", {
    p_radius_km: radiusKm,
    p_limit: limit,
  });
  if (error) {
    if (isMissingRpcError(error)) return [];
    throw toApiError(error, { operation: "discoverPublicGroupsNearby", module: "social" });
  }
  return (data || []).map((row) => ({
    id: row.group_id,
    name: row.name,
    icon: row.icon,
    distanceKm: row.distance_km,
  }));
}

export async function discoverableFlags(userIds = []) {
  const ids = (Array.isArray(userIds) ? userIds : []).filter(Boolean);
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.rpc("discoverable_flags", {
    p_user_ids: ids,
  });
  if (error) {
    if (isMissingRpcError(error)) return new Map();
    throw toApiError(error, { operation: "discoverableFlags", module: "social" });
  }
  const m = new Map();
  (data || []).forEach((row) => {
    m.set(row.id, !!row.discoverable);
  });
  return m;
}

export async function getAdminAuditLog(limit = 80) {
  const { data, error } = await supabase.rpc("admin_list_audit", { p_limit: limit });
  if (error) {
    if (isMissingRpcError(error)) return [];
    throw toApiError(error, { operation: "getAdminAuditLog", module: "admin" });
  }
  return (data || []).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    targetUserId: row.target_user_id,
    payload: row.payload,
    createdAt: row.created_at,
  }));
}

export async function adminLogAction(action, targetUserId = null, payload = {}) {
  const { error } = await supabase.rpc("admin_log_action", {
    p_action: action,
    p_target_user_id: targetUserId,
    p_payload: payload,
  });
  if (error) {
    if (isMissingRpcError(error)) return;
    throw toApiError(error, { operation: "adminLogAction", module: "admin" });
  }
}

export async function adminOverrideUserLocation(userId, lat, lng) {
  const { error } = await supabase.rpc("admin_override_user_location", {
    p_user_id: userId,
    p_lat: lat,
    p_lng: lng,
  });
  if (error) throw toApiError(error, { operation: "adminOverrideUserLocation", module: "admin" });
}

export async function getFollowers(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('user_follows')
    .select('follower_id')
    .eq('followed_id', userId);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map((row) => row.follower_id);
}

export async function getFollowing(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('user_follows')
    .select('followed_id')
    .eq('follower_id', userId);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map((row) => row.followed_id);
}

export async function getProfileActivityEvents(userId, limit = 20) {
  if (!userId) return [];
  const safeLimit = Math.max(1, Math.min(100, Number(limit || 20)));
  const { data, error } = await supabase
    .from('profile_activity_events')
    .select('id, event_type, actor_id, subject_id, title, payload, created_at')
    .eq('subject_id', userId)
    .order('created_at', { ascending: false })
    .limit(safeLimit);
  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data || []).map((row) => ({
    id: row.id,
    eventType: row.event_type,
    actorId: row.actor_id,
    subjectId: row.subject_id,
    title: row.title || '',
    payload: row.payload || {},
    createdAt: row.created_at,
  }));
}

export async function getProfilePrivacyRules(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profile_privacy_rules')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    if (isMissingTableError(error)) return null;
    throw error;
  }
  return data;
}

export async function upsertProfilePrivacyRules(userId, patch = {}) {
  if (!userId) throw new Error('missing_user_id');
  const payload = {
    user_id: userId,
    profile_visibility: patch.profile_visibility || patch.profileVisibility || 'public',
    show_followers: patch.show_followers ?? patch.showFollowers ?? true,
    show_following: patch.show_following ?? patch.showFollowing ?? true,
    show_activity: patch.show_activity ?? patch.showActivity ?? true,
    dm_permission: patch.dm_permission || patch.dmPermission || 'everyone',
    show_social_links: patch.show_social_links ?? patch.showSocialLinks ?? true,
  };
  const { error } = await supabase
    .from('profile_privacy_rules')
    .upsert(payload, { onConflict: 'user_id' });
  if (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
  return true;
}

export async function upsertProfileStatDaily(userId, date, patch = {}) {
  if (!userId || !date) return false;
  const payload = {
    user_id: userId,
    day: date,
    profile_views: Number(patch.profile_views ?? patch.profileViews ?? 0),
    profile_visitors: Number(patch.profile_visitors ?? patch.profileVisitors ?? 0),
    follows_gained: Number(patch.follows_gained ?? patch.followsGained ?? 0),
    link_clicks: Number(patch.link_clicks ?? patch.linkClicks ?? 0),
    recipe_opens: Number(patch.recipe_opens ?? patch.recipeOpens ?? 0),
  };
  const { error } = await supabase
    .from('profile_stats_daily')
    .upsert(payload, { onConflict: 'user_id,day' });
  if (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
  return true;
}

// ── STREAK / GAMIFICATION ─────────────────────────────────────────

export async function updateUserStreak(userId, streak, totalCooked) {
  const { error } = await supabase.from('profiles').update({
    streak,
    total_cooked: totalCooked,
    streak_updated: new Date().toISOString().slice(0, 10),
  }).eq('id', userId);
  if (error) {
    if (isMissingColumnError(error)) return;
    throw error;
  }
}

export async function getStreakLeaderboard() {
  if (isMarkedMissing('rpc.get_streak_leaderboard')) return [];
  const { data, error } = await supabase.rpc('get_streak_leaderboard');
  if (error) {
    if (isMissingTableError(error) || Number(error?.status || 0) === 404) {
      markMissing('rpc.get_streak_leaderboard');
      return [];
    }
    throw error;
  }
  return data || [];
}

// ── GLOBAL CHAT ───────────────────────────────────────────────────

export async function getGlobalMessages(channel = 'pl') {
  const wasMarkedMissing = isMarkedMissing('global_chat');
  let data = null;
  try {
    const res = await supabase
      .from('global_chat')
      .select('*')
      .eq('channel', channel)
      .order('created_at', { ascending: false })
      .limit(300);
    data = res.data;
    if (res.error) {
      if (isMissingTableError(res.error)) {
        markMissing('global_chat');
        markSocialDegraded('global_chat', 'getGlobalMessages', 'missing_resource', res.error);
        data = getFallbackGlobalRows(channel);
        return formatGlobalMessages(data);
      }
      markSocialDegraded('global_chat', 'getGlobalMessages', 'fetch_error', res.error);
      throw toApiError(res.error, { operation: 'getGlobalMessages', module: 'global_chat' });
    }
  } catch (e) {
    if (isMissingTableError(e)) {
      markMissing('global_chat');
      markSocialDegraded('global_chat', 'getGlobalMessages', 'missing_resource', e);
      data = getFallbackGlobalRows(channel);
      return formatGlobalMessages(data);
    }
    markSocialDegraded('global_chat', 'getGlobalMessages', 'fetch_error', e);
    throw toApiError(e, { operation: 'getGlobalMessages', module: 'global_chat' });
  }

  const rows = data || [];
  const now = Date.now();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const inWindow = rows.filter(m => now - new Date(m.created_at).getTime() <= sixHoursMs);
  const effective = (inWindow.length >= 6 ? inWindow : rows.slice(0, 6)).slice().reverse();
  if (wasMarkedMissing) unmarkMissing('global_chat');

  markSocialOnline('global_chat', 'getGlobalMessages');
  return effective.map(m => ({
    id:        m.id,
    userId:    m.user_id,
    userName:  m.user_name,
    text:      m.text,
    createdAt: m.created_at,
  }));
}

function formatGlobalMessages(rows) {
  const now = Date.now();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const inWindow = rows.filter(m => now - new Date(m.created_at).getTime() <= sixHoursMs);
  const effective = (inWindow.length >= 6 ? inWindow : rows.slice(-6)).slice();
  return effective.map(m => ({
    id: m.id,
    userId: m.user_id,
    userName: m.user_name,
    text: m.text,
    createdAt: m.created_at,
  }));
}

export async function sendGlobalMessage(userId, userName, text, channel = 'pl') {
  const wasMarkedMissing = isMarkedMissing('global_chat');
  let data = null;
  try {
    let res = await supabase.rpc('social_send_global_message_secure', {
      p_text: String(text || ''),
      p_channel: channel,
    });
    if (res.error && isMissingRpcError(res.error)) {
      res = await supabase
        .from('global_chat')
        .insert({ user_id: userId, user_name: userName, text, channel })
        .select()
        .single();
    }
    data = res.data;
    if (res.error) {
      if (isMissingTableError(res.error)) {
        markMissing('global_chat');
        markSocialDegraded('global_chat', 'sendGlobalMessage', 'missing_resource', res.error);
        const fallbackRow = { id: `local_${Date.now()}`, user_id: userId, user_name: userName, text, channel, created_at: new Date().toISOString() };
        appendFallbackGlobalRow(fallbackRow);
        return { id: fallbackRow.id, userId, userName, text, createdAt: fallbackRow.created_at, channel, local: true };
      }
      markSocialDegraded('global_chat', 'sendGlobalMessage', 'fetch_error', res.error);
      throw toApiError(res.error, { operation: 'sendGlobalMessage', module: 'global_chat' });
    }
  } catch (e) {
    if (isMissingTableError(e)) {
      markMissing('global_chat');
      markSocialDegraded('global_chat', 'sendGlobalMessage', 'missing_resource', e);
      const fallbackRow = { id: `local_${Date.now()}`, user_id: userId, user_name: userName, text, channel, created_at: new Date().toISOString() };
      appendFallbackGlobalRow(fallbackRow);
      return { id: fallbackRow.id, userId, userName, text, createdAt: fallbackRow.created_at, channel, local: true };
    }
    markSocialDegraded('global_chat', 'sendGlobalMessage', 'fetch_error', e);
    throw toApiError(e, { operation: 'sendGlobalMessage', module: 'global_chat' });
  }
  markSocialOnline('global_chat', 'sendGlobalMessage');
  if (wasMarkedMissing) unmarkMissing('global_chat');
  return { id: data.id, userId: data.user_id, userName: data.user_name, text: data.text, createdAt: data.created_at, channel: data.channel };
}

export function subscribeGlobalChat(channel, onMessage) {
  const sub = supabase
    .channel(`global_chat_${channel}`)
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'global_chat',
      filter: `channel=eq.${channel}`,
    }, payload => {
      const m = payload.new;
      onMessage({ id: m.id, userId: m.user_id, userName: m.user_name, text: m.text, createdAt: m.created_at });
    })
    .subscribe();
  return sub;
}

export function unsubscribeGlobalChat(sub) {
  try { supabase.removeChannel(sub); } catch { void 0; }
}

// ── DIRECT MESSAGES (1:1) ──────────────────────────────────────────

export async function getDirectConversations(userId) {
  if (!userId) return [];
  const wasMarkedMissing = isMarkedMissing('direct_messages');
  const { data, error } = await supabase
    .from('direct_messages')
    .select('id, sender_id, sender_name, recipient_id, recipient_name, text, created_at')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('direct_messages');
      markSocialDegraded('direct_messages', 'getDirectConversations', 'missing_resource', error);
      const rows = getFallbackDmRows().filter(m => m.sender_id === userId || m.recipient_id === userId);
      return foldConversations(rows, userId);
    }
    markSocialDegraded('direct_messages', 'getDirectConversations', 'fetch_error', error);
    throw toApiError(error, { operation: 'getDirectConversations', module: 'direct_messages' });
  }
  markSocialOnline('direct_messages', 'getDirectConversations');
  if (wasMarkedMissing) unmarkMissing('direct_messages');
  return foldConversations(data || [], userId);
}

function foldConversations(rows, userId) {
  const map = new Map();
  for (const m of (rows || [])) {
    const isSender = m.sender_id === userId;
    const peerId = isSender ? m.recipient_id : m.sender_id;
    const peerName = isSender ? m.recipient_name : m.sender_name;
    if (!peerId || !peerName) continue;
    const prev = map.get(peerId);
    if (!prev) {
      map.set(peerId, {
        peerId,
        peerName,
        lastMessageText: m.text,
        lastMessageAt: m.created_at,
        lastFromUserId: m.sender_id,
        count: 1,
      });
      continue;
    }
    prev.count += 1;
  }
  return Array.from(map.values()).sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
}

export async function getDirectMessages(userId, withUserId, options = {}) {
  if (!userId || !withUserId) return [];
  const wasMarkedMissing = isMarkedMissing('direct_messages');
  const limit = Math.max(1, Math.min(200, Number(options.limit || 50)));
  const before = options.before || null;
  let query = supabase
    .from('direct_messages')
    .select('id, sender_id, sender_name, recipient_id, recipient_name, text, created_at')
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${withUserId}),and(sender_id.eq.${withUserId},recipient_id.eq.${userId})`)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('direct_messages');
      markSocialDegraded('direct_messages', 'getDirectMessages', 'missing_resource', error);
      const rows = getFallbackDmRows()
        .filter(m => (m.sender_id === userId && m.recipient_id === withUserId) || (m.sender_id === withUserId && m.recipient_id === userId))
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      return rows.map(m => ({
        id: m.id,
        fromUserId: m.sender_id,
        fromUserName: m.sender_name,
        toUserId: m.recipient_id,
        toUserName: m.recipient_name,
        text: m.text,
        ts: new Date(m.created_at).getTime(),
        createdAt: m.created_at,
      }));
    }
    markSocialDegraded('direct_messages', 'getDirectMessages', 'fetch_error', error);
    throw toApiError(error, { operation: 'getDirectMessages', module: 'direct_messages' });
  }
  markSocialOnline('direct_messages', 'getDirectMessages');
  if (wasMarkedMissing) unmarkMissing('direct_messages');
  const rows = (data || []).slice().reverse();
  return rows.map(m => ({
    id: m.id,
    fromUserId: m.sender_id,
    fromUserName: m.sender_name,
    toUserId: m.recipient_id,
    toUserName: m.recipient_name,
    text: m.text,
    ts: new Date(m.created_at).getTime(),
    createdAt: m.created_at,
  }));
}

export async function sendDirectMessage(senderId, senderName, recipientId, recipientName, text) {
  const payloadText = String(text || '').trim();
  if (!senderId || !recipientId || !payloadText) {
    throw new Error('invalid_direct_message_payload');
  }
  const wasMarkedMissing = isMarkedMissing('direct_messages');
  let data;
  let error;
  {
    let res = await supabase.rpc('social_send_direct_message_secure', {
      p_recipient_id: recipientId,
      p_text: payloadText,
    });
    if (res.error && isMissingRpcError(res.error)) {
      res = await supabase
        .from('direct_messages')
        .insert({
          sender_id: senderId,
          sender_name: senderName || '',
          recipient_id: recipientId,
          recipient_name: recipientName || '',
          text: payloadText,
        })
        .select('id, sender_id, sender_name, recipient_id, recipient_name, text, created_at')
        .single();
    }
    data = res.data;
    error = res.error;
  }
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('direct_messages');
      markSocialDegraded('direct_messages', 'sendDirectMessage', 'missing_resource', error);
      const createdAt = new Date().toISOString();
      const row = {
        id: `local_dm_${Date.now()}`,
        sender_id: senderId,
        sender_name: senderName || '',
        recipient_id: recipientId,
        recipient_name: recipientName || '',
        text: payloadText,
        created_at: createdAt,
      };
      appendFallbackDmRow(row);
      return {
        id: row.id,
        fromUserId: row.sender_id,
        fromUserName: row.sender_name,
        toUserId: row.recipient_id,
        toUserName: row.recipient_name,
        text: row.text,
        ts: new Date(row.created_at).getTime(),
        createdAt: row.created_at,
        local: true,
      };
    }
    markSocialDegraded('direct_messages', 'sendDirectMessage', 'fetch_error', error);
    throw toApiError(error, {
      operation: 'sendDirectMessage',
      module: 'direct_messages',
      code: inferSocialRpcCode(error) || undefined,
    });
  }
  markSocialOnline('direct_messages', 'sendDirectMessage');
  if (wasMarkedMissing) unmarkMissing('direct_messages');
  return {
    id: data.id,
    fromUserId: data.sender_id,
    fromUserName: data.sender_name,
    toUserId: data.recipient_id,
    toUserName: data.recipient_name,
    text: data.text,
    ts: new Date(data.created_at).getTime(),
    createdAt: data.created_at,
  };
}

export function subscribeDirectMessages(userId, onMessage) {
  const sub = supabase
    .channel(`direct_messages_${userId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'direct_messages',
      filter: `sender_id=eq.${userId}`,
    }, payload => {
      const m = payload.new;
      onMessage({
        id: m.id,
        fromUserId: m.sender_id,
        fromUserName: m.sender_name,
        toUserId: m.recipient_id,
        toUserName: m.recipient_name,
        text: m.text,
        ts: new Date(m.created_at).getTime(),
        createdAt: m.created_at,
      });
    })
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'direct_messages',
      filter: `recipient_id=eq.${userId}`,
    }, payload => {
      const m = payload.new;
      onMessage({
        id: m.id,
        fromUserId: m.sender_id,
        fromUserName: m.sender_name,
        toUserId: m.recipient_id,
        toUserName: m.recipient_name,
        text: m.text,
        ts: new Date(m.created_at).getTime(),
        createdAt: m.created_at,
      });
    })
    .subscribe();
  return sub;
}

export function unsubscribeDirectMessages(sub) {
  try { supabase.removeChannel(sub); } catch { void 0; }
}

export async function importDirectMessages(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  const safeSourceKey = row => {
    if (row?.sourceKey) return String(row.sourceKey).slice(0, 180);
    const sender = String(row?.senderId || '');
    const recipient = String(row?.recipientId || '');
    const created = String(row?.createdAt || row?.ts || '');
    const text = String(row?.text || '').slice(0, 80);
    return `${sender}|${recipient}|${created}|${text}`;
  };
  const payload = rows
    .map(r => ({
      sender_id: r.senderId,
      sender_name: r.senderName || '',
      recipient_id: r.recipientId,
      recipient_name: r.recipientName || '',
      text: String(r.text || '').trim(),
      created_at: r.createdAt || new Date(r.ts || Date.now()).toISOString(),
      source_key: safeSourceKey(r),
    }))
    .filter(r => r.sender_id && r.recipient_id && r.text);
  if (payload.length === 0) return 0;
  const { error } = await supabase
    .from('direct_messages')
    .upsert(payload, { onConflict: 'source_key' });
  if (error) {
    if (isMissingTableError(error)) return 0;
    throw error;
  }
  return payload.length;
}

// ── COMMUNITY GROUP CHAT ──────────────────────────────────────────

export async function getCommunityGroupMessages(groupId) {
  const wasMarkedMissing = isMarkedMissing('community_group_chat');
  const { data, error } = await supabase
    .from('community_group_chat')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true })
    .limit(300);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_chat');
      markSocialDegraded('community_group_chat', 'getCommunityGroupMessages', 'missing_resource', error);
      return [];
    }
    markSocialDegraded('community_group_chat', 'getCommunityGroupMessages', 'fetch_error', error);
    throw toApiError(error, { operation: 'getCommunityGroupMessages', module: 'community_group_chat' });
  }
  markSocialOnline('community_group_chat', 'getCommunityGroupMessages');
  if (wasMarkedMissing) unmarkMissing('community_group_chat');
  return (data || []).map(m => ({
    id: m.id,
    groupId: m.group_id,
    userId: m.user_id,
    userName: m.user_name,
    text: m.text,
    createdAt: m.created_at,
  }));
}

export async function sendCommunityGroupMessage(groupId, userId, userName, text) {
  const wasMarkedMissing = isMarkedMissing('community_group_chat');
  let data;
  let error;
  {
    let res = await supabase.rpc('social_send_group_message_secure', {
      p_group_id: groupId,
      p_text: String(text || ''),
    });
    if (res.error && isMissingRpcError(res.error)) {
      res = await supabase
        .from('community_group_chat')
        .insert({ group_id: groupId, user_id: userId, user_name: userName, text })
        .select()
        .single();
    }
    data = res.data;
    error = res.error;
  }
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_chat');
      markSocialDegraded('community_group_chat', 'sendCommunityGroupMessage', 'missing_resource', error);
      return {
        id: `local_cg_${Date.now()}`,
        groupId,
        userId,
        userName,
        text,
        createdAt: new Date().toISOString(),
        local: true,
      };
    }
    markSocialDegraded('community_group_chat', 'sendCommunityGroupMessage', 'fetch_error', error);
    throw toApiError(error, { operation: 'sendCommunityGroupMessage', module: 'community_group_chat' });
  }
  markSocialOnline('community_group_chat', 'sendCommunityGroupMessage');
  if (wasMarkedMissing) unmarkMissing('community_group_chat');
  return {
    id: data.id,
    groupId: data.group_id,
    userId: data.user_id,
    userName: data.user_name,
    text: data.text,
    createdAt: data.created_at,
  };
}

export function subscribeCommunityGroupChat(groupId, onMessage) {
  const sub = supabase
    .channel(`community_group_chat_${groupId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'community_group_chat',
      filter: `group_id=eq.${groupId}`,
    }, payload => {
      const m = payload.new;
      onMessage({
        id: m.id,
        groupId: m.group_id,
        userId: m.user_id,
        userName: m.user_name,
        text: m.text,
        createdAt: m.created_at,
      });
    })
    .subscribe();
  return sub;
}

export function unsubscribeCommunityGroupChat(sub) {
  try { supabase.removeChannel(sub); } catch { void 0; }
}

// ── COMMUNITY GROUPS ──────────────────────────────────────────────

export async function getCommunityGroups() {
  const wasMarkedMissing = isMarkedMissing('community_groups');
  const { data: groups, error } = await supabase
    .from('community_groups')
    .select('id, icon, name, description, type, creator_name, created_by, created_at, community_group_members(user_id, user_name)')
    .order('created_at', { ascending: false });
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_groups');
      markSocialDegraded('community_groups', 'getCommunityGroups', 'missing_resource', error);
      return [];
    }
    markSocialDegraded('community_groups', 'getCommunityGroups', 'fetch_error', error);
    throw toApiError(error, { operation: 'getCommunityGroups', module: 'community_groups' });
  }
  markSocialOnline('community_groups', 'getCommunityGroups');
  if (wasMarkedMissing) {
    unmarkMissing('community_groups');
    unmarkMissing('community_group_members');
  }
  return (groups || []).map(g => ({
    id: g.id,
    icon: g.icon || '🍽️',
    name: g.name,
    desc: g.description || '',
    type: g.type || 'public',
    createdBy: g.creator_name || '?',
    createdById: g.created_by,
    ts: new Date(g.created_at || Date.now()).getTime(),
    members: (g.community_group_members || []).map(m => m.user_name),
    memberUserIds: (g.community_group_members || []).map(m => m.user_id),
  }));
}

export async function createCommunityGroup(userId, userName, name, type = 'public', icon = '🍽️') {
  if (isMarkedMissing('community_groups') || isMarkedMissing('community_group_members')) {
    markSocialDegraded('community_groups', 'createCommunityGroup', 'missing_resource');
    throw toApiError(new Error('community_unavailable'), { operation: 'createCommunityGroup', module: 'community_groups', source: 'local', code: 'community_unavailable' });
  }
  let data;
  let error;
  let usedSecureRpc = false;
  {
    let res = await supabase.rpc('community_create_group_secure', {
      p_name: name,
      p_type: type,
      p_icon: icon,
    });
    usedSecureRpc = !res.error;
    if (res.error && isMissingRpcError(res.error)) {
      usedSecureRpc = false;
      res = await supabase
        .from('community_groups')
        .insert({
          icon,
          name,
          type,
          description: '',
          created_by: userId,
          creator_name: userName,
        })
        .select('id, icon, name, description, type, creator_name, created_by, created_at')
        .single();
    }
    data = res.data;
    error = res.error;
  }
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_groups');
      markSocialDegraded('community_groups', 'createCommunityGroup', 'missing_resource', error);
      throw toApiError(error, { operation: 'createCommunityGroup', module: 'community_groups', code: 'community_unavailable' });
    }
    markSocialDegraded('community_groups', 'createCommunityGroup', 'fetch_error', error);
    throw toApiError(error, { operation: 'createCommunityGroup', module: 'community_groups' });
  }

  if (!usedSecureRpc) {
    const { error: memberError } = await supabase.from('community_group_members').upsert(
      { group_id: data.id, user_id: userId, user_name: userName },
      { onConflict: 'group_id,user_id' },
    );
    if (memberError) {
      if (isMissingTableError(memberError)) {
        markMissing('community_group_members');
        markSocialDegraded('community_groups', 'createCommunityGroup', 'missing_resource', memberError);
        throw toApiError(memberError, { operation: 'createCommunityGroup', module: 'community_groups', code: 'community_unavailable' });
      }
      markSocialDegraded('community_groups', 'createCommunityGroup', 'fetch_error', memberError);
      throw toApiError(memberError, { operation: 'createCommunityGroup', module: 'community_groups' });
    }
  }
  markSocialOnline('community_groups', 'createCommunityGroup');
  return data;
}

export async function joinCommunityGroup(groupId, userId, userName) {
  if (isMarkedMissing('community_group_members')) {
    markSocialDegraded('community_groups', 'joinCommunityGroup', 'missing_resource');
    return;
  }
  let error = null;
  {
    let res = await supabase.rpc('community_join_group_secure', {
      p_group_id: groupId,
    });
    if (res.error && isMissingRpcError(res.error)) {
      res = await supabase
        .from('community_group_members')
        .upsert({ group_id: groupId, user_id: userId, user_name: userName }, { onConflict: 'group_id,user_id' });
    }
    error = res.error;
  }
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_members');
      markSocialDegraded('community_groups', 'joinCommunityGroup', 'missing_resource', error);
      return;
    }
    markSocialDegraded('community_groups', 'joinCommunityGroup', 'fetch_error', error);
    throw toApiError(error, { operation: 'joinCommunityGroup', module: 'community_groups' });
  }
  markSocialOnline('community_groups', 'joinCommunityGroup');
}

export async function leaveCommunityGroup(groupId, userId) {
  if (isMarkedMissing('community_group_members')) {
    markSocialDegraded('community_groups', 'leaveCommunityGroup', 'missing_resource');
    return;
  }
  const { error } = await supabase
    .from('community_group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_members');
      markSocialDegraded('community_groups', 'leaveCommunityGroup', 'missing_resource', error);
      return;
    }
    markSocialDegraded('community_groups', 'leaveCommunityGroup', 'fetch_error', error);
    throw toApiError(error, { operation: 'leaveCommunityGroup', module: 'community_groups' });
  }
  markSocialOnline('community_groups', 'leaveCommunityGroup');
}

// ── BATTLE SUBMISSIONS ────────────────────────────────────────────

export async function getBattleSubmissions() {
  const { data } = await supabase
    .from('battle_submissions')
    .select('*')
    .order('created_at', { ascending: true });

  return (data || []).map(s => ({
    id:       s.id,
    userId:   s.user_id,
    username: s.username,
    recipeId: s.recipe_id,
    title:    s.recipe_title,
    photo:    s.photo,
    votes:    s.votes || [],
    ts:       new Date(s.created_at).getTime(),
  }));
}

export async function submitToBattle(userId, username, recipeId, title, photo) {
  const { data, error } = await supabase
    .from('battle_submissions')
    .insert({ user_id: userId, username, recipe_id: recipeId, recipe_title: title, photo: photo || null })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, userId: data.user_id, username: data.username, recipeId: data.recipe_id, title: data.recipe_title, photo: data.photo, votes: [], ts: new Date(data.created_at).getTime() };
}

export async function voteBattleSubmission(submissionId, userId) {
  void userId;
  const { data, error } = await supabase.rpc('vote_battle_submission', { submission_id: submissionId });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function clearBattleSubmissions() {
  await supabase.from('battle_submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
}

// ── PLANNER / SHOPPING / PANTRY ──────────────────────────────────

const DEFAULT_PLAN_TITLE = 'default';
const DEFAULT_SHOPPING_TITLE = 'default';

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = value => UUID_RX.test(String(value || ''));

function emptyPlannerState() {
  return { available: false, plan: {}, done: {}, hist: [] };
}

function emptyShoppingState() {
  return { available: false, recipes: [], checked: {} };
}

function toPlanEntryMeta(entry) {
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    const recId = entry.id ?? entry.recipeId ?? null;
    const portions = Number(entry.portions);
    return {
      recipeId: recId ? String(recId) : null,
      portions: Number.isFinite(portions) && portions > 0 ? portions : 3,
    };
  }
  return {
    recipeId: entry ? String(entry) : null,
    portions: 3,
  };
}

function plannerHasAnyData(state) {
  return !!(Object.keys(state?.plan || {}).length || Object.keys(state?.done || {}).length || (state?.hist || []).length);
}

function shoppingHasAnyData(state) {
  return !!((state?.recipes || []).length || Object.keys(state?.checked || {}).length);
}

async function ensureMealPlanRow(userId) {
  const { data: existing, error: existingError } = await supabase
    .from('meal_plans')
    .select('id')
    .eq('user_id', userId)
    .eq('title', DEFAULT_PLAN_TITLE)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.id) return existing.id;

  const { data: created, error: createError } = await supabase
    .from('meal_plans')
    .insert({ user_id: userId, title: DEFAULT_PLAN_TITLE })
    .select('id')
    .single();
  if (createError) throw createError;
  return created.id;
}

async function ensureShoppingListRow(userId) {
  const { data: existing, error: existingError } = await supabase
    .from('shopping_lists')
    .select('id')
    .eq('user_id', userId)
    .eq('title', DEFAULT_SHOPPING_TITLE)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.id) return existing.id;

  const { data: created, error: createError } = await supabase
    .from('shopping_lists')
    .insert({ user_id: userId, title: DEFAULT_SHOPPING_TITLE })
    .select('id')
    .single();
  if (createError) throw createError;
  return created.id;
}

export async function getPlannerState() {
  const session = await getSession();
  if (!session?.user?.id) return emptyPlannerState();
  if (isMarkedMissing('meal_plans') || isMarkedMissing('meal_plan_entries') || isMarkedMissing('meal_plan_history')) {
    return emptyPlannerState();
  }
  const userId = session.user.id;
  try {
    const planId = await ensureMealPlanRow(userId);
    const [{ data: entries, error: entriesError }, { data: historyRows, error: historyError }] = await Promise.all([
      supabase
        .from('meal_plan_entries')
        .select('day, slot, recipe_id, recipe_snapshot, planned_portions, is_done')
        .eq('plan_id', planId)
        .eq('user_id', userId)
        .order('day', { ascending: true }),
      supabase
        .from('meal_plan_history')
        .select('week_start, payload, saved_at')
        .eq('user_id', userId)
        .order('week_start', { ascending: false })
        .limit(12),
    ]);
    if (entriesError) throw entriesError;
    if (historyError) throw historyError;

    const plan = {};
    const done = {};
    for (const row of entries || []) {
      const dateKey = String(row.day || '');
      if (!dateKey) continue;
      if (!plan[dateKey]) plan[dateKey] = {};
      const recipeId = row.recipe_id || row.recipe_snapshot?.id || row.recipe_snapshot?.recipeId || null;
      const portions = Number(row.planned_portions);
      plan[dateKey][row.slot] = recipeId
        ? { id: recipeId, portions: Number.isFinite(portions) && portions > 0 ? portions : 3 }
        : null;
      if (row.is_done) done[`${dateKey}_${row.slot}`] = true;
    }
    const hist = (historyRows || []).map(row => ({
      week: row.week_start,
      plan: row.payload?.plan && typeof row.payload.plan === 'object' ? row.payload.plan : {},
      done: row.payload?.done && typeof row.payload.done === 'object' ? row.payload.done : {},
      savedAt: row.saved_at || row.payload?.savedAt || new Date().toISOString(),
    }));
    return { available: true, plan, done, hist };
  } catch (error) {
    if (isMissingTableError(error)) {
      markMissing('meal_plans');
      markMissing('meal_plan_entries');
      markMissing('meal_plan_history');
      return emptyPlannerState();
    }
    throw error;
  }
}

export async function replacePlannerState(state) {
  const session = await getSession();
  if (!session?.user?.id) return false;
  if (isMarkedMissing('meal_plans') || isMarkedMissing('meal_plan_entries') || isMarkedMissing('meal_plan_history')) {
    return false;
  }
  const userId = session.user.id;
  const plan = state?.plan && typeof state.plan === 'object' ? state.plan : {};
  const done = state?.done && typeof state.done === 'object' ? state.done : {};
  const hist = Array.isArray(state?.hist) ? state.hist : [];

  try {
    const planId = await ensureMealPlanRow(userId);
    const { error: delEntriesError } = await supabase.from('meal_plan_entries').delete().eq('plan_id', planId).eq('user_id', userId);
    if (delEntriesError) throw delEntriesError;

    const entryRows = [];
    Object.entries(plan).forEach(([day, slots]) => {
      if (!slots || typeof slots !== 'object') return;
      Object.entries(slots).forEach(([slot, rawEntry]) => {
        if (!['brk', 'lun', 'din'].includes(slot)) return;
        const meta = toPlanEntryMeta(rawEntry);
        if (!meta.recipeId) return;
        entryRows.push({
          plan_id: planId,
          user_id: userId,
          day,
          slot,
          recipe_id: isUuid(meta.recipeId) ? meta.recipeId : null,
          recipe_snapshot: { id: meta.recipeId },
          planned_portions: meta.portions,
          is_done: !!done[`${day}_${slot}`],
        });
      });
    });
    if (entryRows.length) {
      const { error: insEntriesError } = await supabase.from('meal_plan_entries').insert(entryRows);
      if (insEntriesError) throw insEntriesError;
    }

    const { error: delHistoryError } = await supabase.from('meal_plan_history').delete().eq('user_id', userId);
    if (delHistoryError) throw delHistoryError;
    const historyRows = hist.slice(0, 12).map(entry => ({
      user_id: userId,
      week_start: entry?.week,
      payload: {
        week: entry?.week,
        plan: entry?.plan && typeof entry.plan === 'object' ? entry.plan : {},
        done: entry?.done && typeof entry.done === 'object' ? entry.done : {},
        savedAt: entry?.savedAt || new Date().toISOString(),
      },
      saved_at: entry?.savedAt || new Date().toISOString(),
    })).filter(row => row.week_start);
    if (historyRows.length) {
      const { error: insHistoryError } = await supabase
        .from('meal_plan_history')
        .upsert(historyRows, { onConflict: 'user_id,week_start' });
      if (insHistoryError) throw insHistoryError;
    }
    return true;
  } catch (error) {
    if (isMissingTableError(error)) {
      markMissing('meal_plans');
      markMissing('meal_plan_entries');
      markMissing('meal_plan_history');
      return false;
    }
    throw error;
  }
}

export async function getShoppingStateRemote() {
  const session = await getSession();
  if (!session?.user?.id) return emptyShoppingState();
  const wasMarkedMissing = isMarkedMissing('shopping_lists') || isMarkedMissing('shopping_list_items');
  const userId = session.user.id;
  try {
    const listId = await ensureShoppingListRow(userId);
    const { data: listRow, error: listError } = await supabase
      .from('shopping_lists')
      .select('checked_map')
      .eq('id', listId)
      .eq('user_id', userId)
      .maybeSingle();
    if (listError) throw listError;
    const { data: rows, error } = await supabase
      .from('shopping_list_items')
      .select('item_key, is_checked, recipe_id, recipe_snapshot, position')
      .eq('list_id', listId)
      .eq('user_id', userId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    const recipes = [];
    const checked = listRow?.checked_map && typeof listRow.checked_map === 'object' && !Array.isArray(listRow.checked_map)
      ? listRow.checked_map
      : {};
    for (const row of rows || []) {
      const snapshot = row.recipe_snapshot && typeof row.recipe_snapshot === 'object' ? row.recipe_snapshot : {};
      const recipe = Object.keys(snapshot).length ? snapshot : (row.recipe_id ? { id: row.recipe_id } : null);
      if (recipe) recipes.push(recipe);
    }
    if (wasMarkedMissing) {
      unmarkMissing('shopping_lists');
      unmarkMissing('shopping_list_items');
    }
    return { available: true, recipes, checked };
  } catch (error) {
    if (isMissingTableError(error)) {
      markMissing('shopping_lists');
      markMissing('shopping_list_items');
      return emptyShoppingState();
    }
    throw error;
  }
}

export async function replaceShoppingStateRemote(state) {
  const session = await getSession();
  if (!session?.user?.id) return false;
  const wasMarkedMissing = isMarkedMissing('shopping_lists') || isMarkedMissing('shopping_list_items');
  const userId = session.user.id;
  const recipes = Array.isArray(state?.recipes) ? state.recipes : [];
  const checked = state?.checked && typeof state.checked === 'object' ? state.checked : {};
  try {
    const listId = await ensureShoppingListRow(userId);
    const { error: listUpdateError } = await supabase
      .from('shopping_lists')
      .update({ checked_map: checked })
      .eq('id', listId)
      .eq('user_id', userId);
    if (listUpdateError) throw listUpdateError;
    const { error: delError } = await supabase.from('shopping_list_items').delete().eq('list_id', listId).eq('user_id', userId);
    if (delError) throw delError;

    const rows = recipes.map((recipe, idx) => {
      const recipeId = recipe?.id ? String(recipe.id) : null;
      const itemKey = recipeId || `idx_${idx}`;
      return {
        list_id: listId,
        user_id: userId,
        recipe_id: recipeId && isUuid(recipeId) ? recipeId : null,
        recipe_snapshot: recipe && typeof recipe === 'object' ? recipe : {},
        item_key: itemKey,
        is_checked: false,
        position: idx,
      };
    });
    if (rows.length) {
      const { error: insError } = await supabase.from('shopping_list_items').insert(rows);
      if (insError) throw insError;
    }
    if (wasMarkedMissing) {
      unmarkMissing('shopping_lists');
      unmarkMissing('shopping_list_items');
    }
    return true;
  } catch (error) {
    if (isMissingTableError(error)) {
      markMissing('shopping_lists');
      markMissing('shopping_list_items');
      return false;
    }
    throw error;
  }
}

export async function migrateLocalPlannerShopping(localState) {
  const plannerLocal = localState?.planner || {};
  const shoppingLocal = localState?.shopping || {};

  const plannerRemote = await getPlannerState();
  const shoppingRemote = await getShoppingStateRemote();

  const migrated = {
    planner: false,
    shopping: false,
  };

  if (plannerRemote.available && !plannerHasAnyData(plannerRemote) && plannerHasAnyData(plannerLocal)) {
    migrated.planner = await replacePlannerState(plannerLocal);
  }
  if (shoppingRemote.available && !shoppingHasAnyData(shoppingRemote) && shoppingHasAnyData(shoppingLocal)) {
    migrated.shopping = await replaceShoppingStateRemote(shoppingLocal);
  }

  const [finalPlanner, finalShopping] = await Promise.all([getPlannerState(), getShoppingStateRemote()]);

  return {
    migrated,
    planner: finalPlanner,
    shopping: finalShopping,
  };
}

// ── HELPERS ──────────────────────────────────────────────────────

/** Normalize a DB row → camelCase shape that React components expect */
function normalizeRecipe(r) {
  if (!r) return null;
  return {
    id:          r.id,
    authorId:    r.author_id,
    authorName:  r.author_name,
    title:       r.title,
    titleEN:     r.title_en || '',
    meatType:    r.meat_type,
    flavor:      r.flavor,
    timeMinutes: r.time_minutes,
    portions:    r.portions || 3,
    calories:    r.calories,
    protein:     r.protein,
    carbs:       r.carbs,
    fat:         r.fat,
    photo:       r.photo || null,
    tags:        r.tags || [],
    ingredients: r.ingredients || [],
    steps:       r.steps || [],
    isPublished: r.is_published || false,
    rating:      r.private_rating || null,
    notes:       r.notes || '',
    publishedAt: r.published_at || null,
    createdAt:   r.created_at,
    // Public-only fields (not present on private recipes)
    likes:       r.likes    || [],
    ratings:     r.ratings  || {},
    comments:    r.comments || [],
  };
}
