/**
 * api.js — Supabase data layer for KuchniAI
 * Replaces all window.storage (gU/sU/gP/sP/etc.) calls from the prototype.
 */
import { supabase } from './supabase.js';

const today = () => new Date().toISOString().slice(0, 10);
const GLOBAL_CHAT_FALLBACK_KEY = 'kai_global_chat_fallback';
const DM_FALLBACK_KEY = 'kai_dm_fallback';
const MISSING_RESOURCES_KEY = 'kai_missing_resources';
const TITLE_TRANSLATION_GLOSSARY_EN = [
  ['kurczak', 'chicken'], ['wołowina', 'beef'], ['wieprzowina', 'pork'], ['ryż', 'rice'], ['makaron', 'pasta'],
  ['z', 'with'], ['w', 'in'], ['na', 'on'], ['po', 'style'], ['sosie', 'sauce'], ['sos', 'sauce'],
  ['grzybowym', 'mushroom'], ['truskawkami', 'strawberries'], ['placki', 'pancakes'], ['sernik', 'cheesecake'],
];

const escRx = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toTitle = s => String(s || '').replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1));

function applyGlossary(text, glossary) {
  let out = ` ${String(text || '').toLowerCase()} `;
  for (const [pl, en] of [...glossary].sort((a, b) => b[0].length - a[0].length)) {
    out = out.replace(new RegExp(`\\b${escRx(pl)}\\b`, 'gi'), en);
  }
  return out.trim().replace(/\s+/g, ' ');
}

function normalizeEnglishText(text) {
  return String(text || '')
    .replace(/\bchilli\b/gi, 'chili')
    .replace(/\bcapsium\b/gi, 'chili pepper')
    .replace(/\bcapsicum\b/gi, 'chili pepper')
    .replace(/\s+/g, ' ')
    .trim();
}

async function myMemoryTranslate(text, from, to) {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
    const r = await fetch(url);
    const d = await r.json();
    return d?.responseStatus === 200 ? d.responseData?.translatedText || text : text;
  } catch {
    return text;
  }
}

async function ensureEnglishTitle(recipeLike) {
  const title = String(recipeLike?.title || '').trim();
  if (!title) return '';
  if (recipeLike?.titleEN && String(recipeLike.titleEN).trim()) return String(recipeLike.titleEN).trim();
  const fromGlossary = applyGlossary(title, TITLE_TRANSLATION_GLOSSARY_EN);
  if (fromGlossary && fromGlossary !== title.toLowerCase()) return normalizeEnglishText(toTitle(fromGlossary));
  return normalizeEnglishText(await myMemoryTranslate(title, 'pl', 'en'));
}

function readFallback(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}

function writeFallback(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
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

  // If input looks like a username (no @), resolve to email first
  if (!emailOrUsername.includes('@')) {
    const { data, error } = await supabase.rpc('get_email_by_username', {
      uname: emailOrUsername,
    });
    if (error || !data) throw new Error('login_not_found');
    email = data;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Returns merged { id, username, email, isAdmin, isBanned, tier, newsletter } or null */
export async function getCurrentUser() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error || !profile) return null;
  if (profile.is_banned) { await signOut(); return null; }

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

  if (error) throw error;
  return (data || []).map(normalizeRecipe);
}

export async function addRecipe(recipe) {
  const session = await getSession();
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

// ── RECIPES — PUBLIC ─────────────────────────────────────────────

export async function getPublicRecipes() {
  const { data, error } = await supabase
    .from('public_recipes_view')
    .select('*')
    .order('"publishedAt"', { ascending: false });

  if (error) throw error;
  return (data || []).map(r => ({
    ...r,
    id:          r.id,
    authorId:    r.author_id,
    authorName:  r.authorName,
    authorTier:  r.authorTier,
    titleEN:     r.titleEN,
    meatType:    r.meatType,
    timeMinutes: r.timeMinutes,
    publishedAt: r.publishedAt,
    createdAt:   r.createdAt,
    likes:       r.likes   || [],
    ratings:     r.ratings || {},
    comments:    r.comments || [],
  }));
}

/** Reload a single public recipe by id */
export async function getPublicRecipe(id) {
  const { data, error } = await supabase
    .from('public_recipes_view')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return null;
  return {
    ...data,
    authorId:    data.author_id,
    authorName:  data.authorName,
    authorTier:  data.authorTier,
    titleEN:     data.titleEN,
    meatType:    data.meatType,
    timeMinutes: data.timeMinutes,
    publishedAt: data.publishedAt,
    createdAt:   data.createdAt,
    likes:       data.likes   || [],
    ratings:     data.ratings || {},
    comments:    data.comments || [],
  };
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

  await supabase.from('recipe_comments').insert({
    recipe_id: recipeId,
    user_id:   session.user.id,
    user_name: userName,
    text,
  });
  return getPublicRecipe(recipeId);
}

export async function deleteComment(commentId, recipeId) {
  await supabase.from('recipe_comments').delete().eq('id', commentId);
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
  await supabase.from('favorites').insert({ user_id: session.user.id, recipe_id: recipeId });
}

export async function removeFavorite(recipeId) {
  const session = await getSession();
  await supabase.from('favorites')
    .delete()
    .eq('user_id', session.user.id)
    .eq('recipe_id', recipeId);
}

// ── AI USAGE ─────────────────────────────────────────────────────

export async function getAiUsage(userId) {
  const { data } = await supabase
    .from('ai_usage')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!data || data.date !== today()) {
    return { date: today(), count: 0, last_used: 0, reward_count: 0 };
  }
  return data;
}

export async function recordAiUse(userId) {
  const usage = await getAiUsage(userId);
  const count = (usage.date === today() ? usage.count : 0) + 1;
  await supabase.from('ai_usage').upsert(
    { user_id: userId, date: today(), count, last_used: Date.now(), reward_count: usage.reward_count },
    { onConflict: 'user_id' }
  );
}

export async function recordAdReward(userId) {
  const usage = await getAiUsage(userId);
  const count  = (usage.date === today() ? usage.count  : 0) + 1;
  const reward = (usage.date === today() ? usage.reward_count : 0) + 1;
  await supabase.from('ai_usage').upsert(
    { user_id: userId, date: today(), count, last_used: Date.now(), reward_count: reward },
    { onConflict: 'user_id' }
  );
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

export async function getAllUsers() {
  const { data } = await supabase
    .from('profiles')
    .select('id, username, is_admin, is_banned, tier, newsletter, created_at')
    .order('created_at', { ascending: true });

  return (data || []).map(u => ({
    id:        u.id,
    username:  u.username,
    isAdmin:   u.is_admin,
    isBanned:  u.is_banned,
    tier:      u.tier || 'free',
    newsletter: u.newsletter,
    createdAt: u.created_at,
    // email not exposed for privacy — fetch per user if needed
  }));
}

export async function setUserTier(userId, tier) {
  const allowed = ['free', 'newsletter', 'basic', 'premium', 'pro'];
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
    throw error;
  }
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

/** User redeems a FAM- code → upgrades to PRO tier */
export async function redeemFamilyCode(userId, code) {
  const { data: row, error } = await supabase
    .from('invite_codes')
    .select('*')
    .eq('code', code.toUpperCase())
    .is('used_by', null)
    .maybeSingle();

  if (error || !row) throw new Error('invalid_code');

  await supabase.from('invite_codes').update({
    used_by: userId,
    used_at: new Date().toISOString(),
  }).eq('id', row.id);

  await supabase.from('profiles').update({ tier: 'pro' }).eq('id', userId);
}

// ── NEWSLETTER ───────────────────────────────────────────────────

export async function updateUsername(userId, newUsername) {
  const { error } = await supabase.from('profiles').update({ username: newUsername }).eq('id', userId);
  if (error) throw error;
}

export async function subscribeNewsletter(userId) {
  await supabase.from('profiles').update({
    newsletter: true,
    tier:       'newsletter',   // upgrade Free → Newsletter
  }).eq('id', userId).eq('tier', 'free');   // only if still free

  // If already on paid tier, just mark newsletter
  await supabase.from('profiles').update({ newsletter: true }).eq('id', userId);
}

// ── STRIPE CHECKOUT ──────────────────────────────────────────────

/** Calls the Supabase Edge Function that creates a Stripe Checkout Session */
export async function createStripeCheckout(tier, interval) {
  const session = await getSession();
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: { tier, interval, userId: session.user.id },
  });
  if (error) throw error;
  return data.url;  // Stripe checkout URL
}

// ── AI (EDGE FUNCTION ONLY) ───────────────────────────────────────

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
  const knownEdgeCodes = [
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

  // AI requests must stay server-side (Edge Function) to avoid exposing API secrets in the browser.
  try {
    const { data, error } = await supabase.functions.invoke('generate-recipe', {
      body: { prompt },
      headers: { 'x-correlation-id': correlationId },
    });

    /** Supabase sets `error` to FunctionsHttpError on non-2xx; JSON body `{ error: "..." }` is on `error.context` (see functions-js docs). */
    let edgeFnErrPayload = null;
    if (error?.name === 'FunctionsHttpError' && error.context && typeof error.context.json === 'function') {
      try {
        edgeFnErrPayload = normalizeEdgePayload(await error.context.json());
      } catch (_) {}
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
    return data;
  } catch (edgeErr) {
    const msg = String(edgeErr?.message || edgeErr || '');
    const nm = String(edgeErr?.name || '');
    const code = String(edgeErr?.code || '');
    const errCorrelationId = String(edgeErr?.correlationId || correlationId);
    // App-level codes from Edge Function JSON — pass through to UI.
    if (knownEdgeCodes.includes(code) || knownEdgeCodes.some(k => msg.includes(k))) {
      if (knownEdgeCodes.includes(code)) throw edgeErr;
      throw withEdgeMeta(knownEdgeCodes.find(k => msg.includes(k)) || 'internal', '', { correlationId: errCorrelationId });
    }
    // True transport / missing function URL.
    if (nm === 'FunctionsFetchError' || msg.includes('Failed to send a request to the Edge Function')) {
      throw withEdgeMeta('edge_not_deployed', 'Edge function transport failure', { correlationId: errCorrelationId });
    }
    // Non-2xx without readable JSON body.
    if (nm === 'FunctionsHttpError') throw withEdgeMeta('edge_http_error', 'Non-2xx HTTP from edge function', { correlationId: errCorrelationId });
    throw withEdgeMeta('edge_not_deployed', 'Unknown edge invocation failure', { correlationId: errCorrelationId });
  }
}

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
  const { data, error } = await supabase
    .from('profiles')
    .select('profile_meta')
    .eq('id', userId)
    .single();
  if (error) {
    if (isMissingColumnError(error) || isMissingTableError(error)) {
      markMissing('profiles.profile_meta');
      return {};
    }
    throw error;
  }
  return data?.profile_meta || {};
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
  if (isMarkedMissing('global_chat')) {
    return formatGlobalMessages(getFallbackGlobalRows(channel));
  }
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
        data = getFallbackGlobalRows(channel);
        return formatGlobalMessages(data);
      }
      throw res.error;
    }
  } catch (e) {
    if (isMissingTableError(e)) {
      markMissing('global_chat');
      data = getFallbackGlobalRows(channel);
      return formatGlobalMessages(data);
    }
    throw e;
  }

  const rows = data || [];
  const now = Date.now();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const inWindow = rows.filter(m => now - new Date(m.created_at).getTime() <= sixHoursMs);
  const effective = (inWindow.length >= 6 ? inWindow : rows.slice(0, 6)).slice().reverse();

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
  if (isMarkedMissing('global_chat')) {
    const fallbackRow = { id: `local_${Date.now()}`, user_id: userId, user_name: userName, text, channel, created_at: new Date().toISOString() };
    appendFallbackGlobalRow(fallbackRow);
    return { id: fallbackRow.id, userId, userName, text, createdAt: fallbackRow.created_at, channel, local: true };
  }
  let data = null;
  try {
    const res = await supabase
      .from('global_chat')
      .insert({ user_id: userId, user_name: userName, text, channel })
      .select()
      .single();
    data = res.data;
    if (res.error) {
      if (isMissingTableError(res.error)) {
        markMissing('global_chat');
        const fallbackRow = { id: `local_${Date.now()}`, user_id: userId, user_name: userName, text, channel, created_at: new Date().toISOString() };
        appendFallbackGlobalRow(fallbackRow);
        return { id: fallbackRow.id, userId, userName, text, createdAt: fallbackRow.created_at, channel, local: true };
      }
      throw res.error;
    }
  } catch (e) {
    if (isMissingTableError(e)) {
      markMissing('global_chat');
      const fallbackRow = { id: `local_${Date.now()}`, user_id: userId, user_name: userName, text, channel, created_at: new Date().toISOString() };
      appendFallbackGlobalRow(fallbackRow);
      return { id: fallbackRow.id, userId, userName, text, createdAt: fallbackRow.created_at, channel, local: true };
    }
    throw e;
  }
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
  try { supabase.removeChannel(sub); } catch {}
}

// ── DIRECT MESSAGES (1:1) ──────────────────────────────────────────

export async function getDirectConversations(userId) {
  if (!userId) return [];
  if (isMarkedMissing('direct_messages')) {
    const rows = getFallbackDmRows().filter(m => m.sender_id === userId || m.recipient_id === userId);
    return foldConversations(rows, userId);
  }
  const { data, error } = await supabase
    .from('direct_messages')
    .select('id, sender_id, sender_name, recipient_id, recipient_name, text, created_at')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('direct_messages');
      const rows = getFallbackDmRows().filter(m => m.sender_id === userId || m.recipient_id === userId);
      return foldConversations(rows, userId);
    }
    throw error;
  }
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
  if (isMarkedMissing('direct_messages')) {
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
    throw error;
  }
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
  if (isMarkedMissing('direct_messages')) {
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
  const { data, error } = await supabase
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
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('direct_messages');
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
    throw error;
  }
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
  try { supabase.removeChannel(sub); } catch {}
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
  if (isMarkedMissing('community_group_chat')) return [];
  const { data, error } = await supabase
    .from('community_group_chat')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true })
    .limit(300);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_chat');
      return [];
    }
    throw error;
  }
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
  if (isMarkedMissing('community_group_chat')) {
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
  const { data, error } = await supabase
    .from('community_group_chat')
    .insert({ group_id: groupId, user_id: userId, user_name: userName, text })
    .select()
    .single();
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_chat');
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
    throw error;
  }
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
  try { supabase.removeChannel(sub); } catch {}
}

// ── COMMUNITY GROUPS ──────────────────────────────────────────────

export async function getCommunityGroups() {
  if (isMarkedMissing('community_groups')) return [];
  const { data: groups, error } = await supabase
    .from('community_groups')
    .select('id, icon, name, description, type, creator_name, created_by, created_at, community_group_members(user_id, user_name)')
    .order('created_at', { ascending: false });
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_groups');
      return [];
    }
    throw error;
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
    throw new Error('community_unavailable');
  }
  const { data, error } = await supabase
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
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_groups');
      throw new Error('community_unavailable');
    }
    throw error;
  }

  const { error: memberError } = await supabase.from('community_group_members').upsert(
    { group_id: data.id, user_id: userId, user_name: userName },
    { onConflict: 'group_id,user_id' },
  );
  if (memberError) {
    if (isMissingTableError(memberError)) {
      markMissing('community_group_members');
      throw new Error('community_unavailable');
    }
    throw memberError;
  }
  return data;
}

export async function joinCommunityGroup(groupId, userId, userName) {
  if (isMarkedMissing('community_group_members')) return;
  const { error } = await supabase
    .from('community_group_members')
    .upsert({ group_id: groupId, user_id: userId, user_name: userName }, { onConflict: 'group_id,user_id' });
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_members');
      return;
    }
    throw error;
  }
}

export async function leaveCommunityGroup(groupId, userId) {
  if (isMarkedMissing('community_group_members')) return;
  const { error } = await supabase
    .from('community_group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) {
    if (isMissingTableError(error)) {
      markMissing('community_group_members');
      return;
    }
    throw error;
  }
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
  const { data: sub } = await supabase.from('battle_submissions').select('votes').eq('id', submissionId).single();
  const votes = sub?.votes || [];
  const newVotes = votes.includes(userId) ? votes.filter(v => v !== userId) : [...votes, userId];
  await supabase.from('battle_submissions').update({ votes: newVotes }).eq('id', submissionId);
  return newVotes;
}

export async function clearBattleSubmissions() {
  await supabase.from('battle_submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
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
