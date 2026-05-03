import { useEffect, useMemo, useState } from "react";
import { FB, FT, LAYOUT, TIERS } from "../../constants.js";
import { getRecipeTitleForLang } from "../../lib/getRecipeTitleForLang.js";
import { RCard } from "../RecipeCards.jsx";
import { getScopedProfApp, saveScopedProfApp } from "../../lib/profileAppScopedStorage.js";
import { getProfileMeta, updateFollowRelation } from "../../services/profile.js";
import { getFriendStatusWith, respondFriendRequest, sendFriendRequest } from "../../services/social.js";
import { debugAgentLog } from "../../lib/debugAgentLog.js";
import { normalizeProfileMeta } from "../../utils/coreHelpers.js";
import ProfileHeroCard from "./ProfileHeroCard.jsx";

function sortUserPublicRecipes(list, mode) {
  const arr = [...list];
  const ts = (r) => new Date(r.createdAt || r.publishedAt || 0).getTime();
  const likeN = (r) => r.likes?.length || 0;
  const rateN = (r) => {
    const v = Object.values(r.ratings || {});
    if (!v.length) return -1;
    return v.reduce((a, b) => a + b, 0) / v.length;
  };
  if (mode === "newest") return arr.sort((a, b) => ts(b) - ts(a));
  if (mode === "likes") return arr.sort((a, b) => likeN(b) - likeN(a));
  if (mode === "rating")
    return arr.sort((a, b) => {
      const bv = rateN(b);
      const av = rateN(a);
      if (bv !== av) return bv - av;
      return likeN(b) - likeN(a);
    });
  const week = Date.now() - 7 * 86400000;
  const month = Date.now() - 30 * 86400000;
  if (mode === "popular_week") {
    const inW = arr.filter((r) => ts(r) >= week);
    const outW = arr.filter((r) => ts(r) < week);
    inW.sort((a, b) => likeN(b) - likeN(a));
    outW.sort((a, b) => likeN(b) - likeN(a));
    return [...inW, ...outW];
  }
  if (mode === "popular_month") {
    const inM = arr.filter((r) => ts(r) >= month);
    const outM = arr.filter((r) => ts(r) < month);
    inM.sort((a, b) => likeN(b) - likeN(a));
    outM.sort((a, b) => likeN(b) - likeN(a));
    return [...inM, ...outM];
  }
  return arr;
}

const RECIPE_SORT_IDS = ["newest", "likes", "rating", "popular_week", "popular_month"];

/** Full-screen profile view for another user (or self via scoped local meta). */
export default function UserProfileFullView({
  C,
  t,
  lang,
  uid,
  username,
  pub,
  onClose,
  sess,
  onOpenDMUser,
  onOpenPublicRecipe,
}) {
  const userPub = pub.filter((r) => r.authorId === uid);
  const totalLikes = userPub.reduce((s, r) => s + (r.likes?.length || 0), 0);
  const avgRatingVals = userPub.flatMap((r) => Object.values(r.ratings || {}));
  const avgRating = avgRatingVals.length
    ? (avgRatingVals.reduce((a, b) => a + b, 0) / avgRatingVals.length).toFixed(1)
    : null;
  const remoteTier = userPub.find((r) => r.authorTier)?.authorTier || "free";
  const remoteTierMeta = TIERS[remoteTier] || TIERS.free;
  const pl = lang === "pl";
  const [remoteProf, setRemoteProf] = useState(() =>
    sess?.id && uid === sess.id ? normalizeProfileMeta(getScopedProfApp(sess.id) || {}) : normalizeProfileMeta({}),
  );
  const [loading, setLoading] = useState(() => !(sess?.id && uid === sess.id));
  const [loadErr, setLoadErr] = useState("");
  const [followBusy, setFollowBusy] = useState(false);
  const [friendStatus, setFriendStatus] = useState({
    outgoing_pending: false,
    incoming_pending: false,
    friends: false,
  });
  const [friendBusy, setFriendBusy] = useState(false);
  const [socialNote, setSocialNote] = useState("");
  const [recipeSort, setRecipeSort] = useState("newest");
  useEffect(() => {
    let mounted = true;
    const isSelf = sess?.id && uid === sess.id;
    if (isSelf) {
      setRemoteProf(normalizeProfileMeta(getScopedProfApp(sess.id) || {}));
      setLoadErr("");
      setLoading(false);
      return undefined;
    }
    if (!uid) {
      setLoadErr(pl ? "Nie można otworzyć profilu bez identyfikatora użytkownika." : "Cannot open profile without user id.");
      return () => {
        mounted = false;
      };
    }
    setRemoteProf(normalizeProfileMeta({}));
    setLoading(true);
    setLoadErr("");
    getProfileMeta(uid)
      .then((d) => {
        const norm = normalizeProfileMeta(d || {});
        // #region agent log
        debugAgentLog({ location: 'UserProfileFullView.jsx:getProfileMeta', message: 'loaded_other', data: { uid, sessId: sess?.id, rawTheme: d?.profileTheme, normTheme: norm.profileTheme, keyCount: Object.keys(d || {}).length }, hypothesisId: 'H3' });
        // #endregion
        if (mounted) setRemoteProf(norm);
      })
      .catch(() => {
        if (mounted) setLoadErr(pl ? "Nie udało się pobrać danych profilu." : "Could not fetch profile data.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [uid, sess?.id, pl]);

  useEffect(() => {
    if (!socialNote) return undefined;
    const t = setTimeout(() => setSocialNote(""), 3200);
    return () => clearTimeout(t);
  }, [socialNote]);

  useEffect(() => {
    const isSelf = sess?.id && uid === sess.id;
    if (!sess?.id || !uid || isSelf) {
      setFriendStatus({ outgoing_pending: false, incoming_pending: false, friends: false });
      return undefined;
    }
    let mounted = true;
    getFriendStatusWith(uid)
      .then((s) => {
        if (mounted) setFriendStatus(s);
      })
      .catch(() => {
        if (mounted) setFriendStatus({ outgoing_pending: false, incoming_pending: false, friends: false });
      });
    return () => {
      mounted = false;
    };
  }, [sess?.id, uid]);

  const normalizedProf = normalizeProfileMeta(remoteProf || {});
  const displayTierLabel = remoteTier === "family" ? "" : remoteTierMeta.label;
  const targetIsAdmin = !!normalizedProf?.isAdmin;
  const mods = () => {
    try {
      return JSON.parse(localStorage.getItem("kai_moderators") || "[]");
    } catch {
      return [];
    }
  };
  const featuredRecipeIds = normalizedProf.featuredRecipeIds || [];
  const showcaseSlotsCap = Math.min(5, 3 + Math.max(0, Number(normalizedProf.showcaseSlotsBonus || 0)));
  const featuredRecipesResolved = featuredRecipeIds
    .map((id) => userPub.find((r) => r.id === id))
    .filter(Boolean)
    .slice(0, showcaseSlotsCap);
  const sortedUserPub = useMemo(() => sortUserPublicRecipes(userPub, recipeSort), [userPub, recipeSort]);
  const isMe = sess?.id === uid;
  const isFollowing = Array.isArray(normalizedProf?.followers) ? normalizedProf.followers.includes(sess?.id) : false;
  const followerCount = (normalizedProf?.followers || []).length;
  const toggleFollow = async () => {
    if (!sess?.id || !uid || isMe || followBusy) return;
    setFollowBusy(true);
    const nextFollow = !isFollowing;
    try {
      const { nextActorMeta, nextTargetMeta } = await updateFollowRelation({
        actorUserId: sess.id,
        targetUserId: uid,
        follow: nextFollow,
      });
      saveScopedProfApp(normalizeProfileMeta(nextActorMeta), sess.id);
      const nextFollowers = Array.isArray(nextTargetMeta?.followers) ? nextTargetMeta.followers : [];
      setRemoteProf((prev) => normalizeProfileMeta({ ...prev, followers: nextFollowers }));
    } finally {
      setFollowBusy(false);
    }
  };

  const onSendFriend = async () => {
    if (!sess?.id || !uid || friendBusy || isMe) return;
    setFriendBusy(true);
    setSocialNote("");
    try {
      await sendFriendRequest(uid);
      setFriendStatus((prev) => ({ ...prev, outgoing_pending: true }));
      setSocialNote(pl ? "Zaproszenie wysłane." : "Friend request sent.");
    } catch (e) {
      const c = e?.code;
      if (c === "friend_blocked")
        setSocialNote(pl ? "Nie możesz wysłać zaproszenia (blokada)." : "Cannot send request (blocked).");
      else if (c === "already_friends") setSocialNote(pl ? "Już jesteście znajomymi." : "Already friends.");
      else if (c === "incoming_pending_respond_first")
        setSocialNote(
          pl
            ? "Ta osoba zaprosiła Cię wcześniej — zaakceptuj lub odrzuć zaproszenie."
            : "They already sent you a request — accept or decline first.",
        );
      else setSocialNote(pl ? "Nie udało się wysłać zaproszenia." : "Could not send friend request.");
    } finally {
      setFriendBusy(false);
    }
  };

  const onRespondFriend = async (accept) => {
    if (!sess?.id || !uid || friendBusy || isMe) return;
    setFriendBusy(true);
    setSocialNote("");
    try {
      await respondFriendRequest(uid, accept);
      setFriendStatus({
        outgoing_pending: false,
        incoming_pending: false,
        friends: !!accept,
      });
      setSocialNote(
        accept ? (pl ? "Jesteście teraz znajomymi!" : "You are now friends.") : pl ? "Zaproszenie odrzucone." : "Request declined.",
      );
    } catch {
      setSocialNote(pl ? "Nie udało się przetworzyć zaproszenia." : "Could not process friend request.");
    } finally {
      setFriendBusy(false);
    }
  };

  const profileHeroActions =
    !isMe && sess?.id ? (
      <>
        <button
          type="button"
          onClick={toggleFollow}
          disabled={followBusy}
          style={{
            background: isFollowing ? `${C.gr}18` : `${C.am}18`,
            color: isFollowing ? C.gr : C.am,
            border: `1px solid ${isFollowing ? C.gr + "44" : C.am + "44"}`,
            borderRadius: 8,
            padding: "6px 10px",
            cursor: followBusy ? "not-allowed" : "pointer",
            fontWeight: 700,
            fontSize: 12,
            fontFamily: FB,
          }}
        >
          {followBusy ? (pl ? "..." : "...") : isFollowing ? (pl ? "✓ Obserwujesz" : "✓ Following") : pl ? "＋ Obserwuj" : "＋ Follow"}
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenDMUser &&
            onOpenDMUser({
              id: uid,
              username,
              starterText: pl
                ? "Cześć! Świetny profil — chętnie wymienię się pomysłami na przepisy 👨‍🍳"
                : "Hi! Great profile — happy to exchange recipe ideas 👨‍🍳",
            })
          }
          style={{
            background: `${C.bl}14`,
            color: C.bl,
            border: `1px solid ${C.bl}33`,
            borderRadius: 8,
            padding: "6px 10px",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 12,
            fontFamily: FB,
          }}
        >
          {pl ? "✉️ PW" : "✉️ DM"}
        </button>
        {friendStatus.friends ? (
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              fontFamily: FB,
              color: C.gr,
              padding: "6px 10px",
              borderRadius: 8,
              border: `1px solid ${C.gr}44`,
              background: `${C.gr}14`,
            }}
          >
            {pl ? "Znajomi" : "Friends"}
          </span>
        ) : friendStatus.incoming_pending ? (
          <>
            <button
              type="button"
              onClick={() => onRespondFriend(true)}
              disabled={friendBusy}
              style={{
                background: `${C.gr}18`,
                color: C.gr,
                border: `1px solid ${C.gr}44`,
                borderRadius: 8,
                padding: "6px 10px",
                cursor: friendBusy ? "not-allowed" : "pointer",
                fontWeight: 700,
                fontSize: 12,
                fontFamily: FB,
              }}
            >
              {friendBusy ? "…" : pl ? "✓ Akceptuj" : "✓ Accept"}
            </button>
            <button
              type="button"
              onClick={() => onRespondFriend(false)}
              disabled={friendBusy}
              style={{
                background: `${C.mu}18`,
                color: C.mu,
                border: `1px solid ${C.bd}`,
                borderRadius: 8,
                padding: "6px 10px",
                cursor: friendBusy ? "not-allowed" : "pointer",
                fontWeight: 700,
                fontSize: 12,
                fontFamily: FB,
              }}
            >
              {pl ? "Odrzuć" : "Decline"}
            </button>
          </>
        ) : friendStatus.outgoing_pending ? (
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              fontFamily: FB,
              color: C.mu,
              padding: "6px 10px",
            }}
          >
            {pl ? "Zaproszenie wysłane" : "Request pending"}
          </span>
        ) : (
          <button
            type="button"
            onClick={onSendFriend}
            disabled={friendBusy}
            style={{
              background: `${C.pu}18`,
              color: C.pu,
              border: `1px solid ${C.pu}44`,
              borderRadius: 8,
              padding: "6px 10px",
              cursor: friendBusy ? "not-allowed" : "pointer",
              fontWeight: 700,
              fontSize: 12,
              fontFamily: FB,
            }}
          >
            {friendBusy ? "…" : pl ? "＋ Znajomy" : "＋ Add friend"}
          </button>
        )}
      </>
    ) : null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.92)",
        zIndex: LAYOUT.profileOverlayZ,
        display: "flex",
        flexDirection: "column",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div
        style={{
          background: C.card,
          borderBottom: `1px solid ${C.bd}`,
          padding: "12px 20px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexShrink: 0,
        }}
      >
        <button
          onClick={onClose}
          style={{
            background: `${C.am}18`,
            color: C.am,
            border: `1px solid ${C.am}44`,
            borderRadius: 8,
            padding: "6px 14px",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13,
            fontFamily: FB,
          }}
        >
          ← {pl ? "Wróć" : "Back"}
        </button>
        <span style={{ fontFamily: FT, fontSize: 16, color: C.tx }}>{pl ? "Profil użytkownika" : "User Profile"}</span>
      </div>
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          maxWidth: 900,
          margin: "0 auto",
          width: "100%",
          background: C.bg,
        }}
      >
        {loading && (
          <div style={{ background: `${C.bl}14`, border: `1px solid ${C.bl}33`, borderRadius: 9, padding: "9px 12px", color: C.bl, fontSize: 13, marginBottom: 12 }}>
            ⏳ {pl ? "Ładowanie profilu..." : "Loading profile..."}
          </div>
        )}
        {!!loadErr && (
          <div style={{ background: `${C.rd}14`, border: `1px solid ${C.rd}33`, borderRadius: 9, padding: "9px 12px", color: C.rd, fontSize: 13, marginBottom: 12 }}>{loadErr}</div>
        )}
        <div
          style={{
            marginBottom: 14,
            paddingBottom: 12,
            borderBottom: `1px solid ${C.bd}`,
          }}
        >
          <ProfileHeroCard
            C={C}
            lang={lang}
            username={username || "User"}
            profile={normalizedProf}
            tierLabel={displayTierLabel}
            tierColor={remoteTierMeta.color}
            isAdmin={targetIsAdmin}
            isModerator={mods().includes(uid)}
            isFamily={remoteTier === "family"}
            followerCount={followerCount}
            stats={{ recipes: userPub.length, likes: totalLikes, rating: avgRating || "—" }}
            heroActions={profileHeroActions}
          />
        </div>
        {!!socialNote && (
          <div
            style={{
              fontSize: 12,
              color: C.tx,
              textAlign: "center",
              marginBottom: 10,
              padding: "8px 12px",
              background: `${C.bl}12`,
              border: `1px solid ${C.bl}33`,
              borderRadius: 9,
              maxWidth: 520,
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            {socialNote}
          </div>
        )}
        {featuredRecipeIds.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, marginBottom: 8 }}>{pl ? "⭐ Wyróżnione przepisy" : "⭐ Featured recipes"}</div>
            {featuredRecipesResolved.length === 0 ? (
              <div
                style={{
                  fontSize: 12,
                  color: C.mu,
                  lineHeight: 1.45,
                  padding: "12px 14px",
                  background: C.dim,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 10,
                }}
              >
                {pl
                  ? "Przypięte pozycje nie są już publiczne lub zostały usunięte — zaktualizuj wyróżnienia w profilu (zakładka Content)."
                  : "Pinned items are no longer public or were removed — update featured recipes in profile (Content tab)."}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
                  gap: 12,
                }}
              >
                {featuredRecipesResolved.map((r, i) => (
                  <RCard
                    key={r.id}
                    C={C}
                    t={t}
                    r={r}
                    lang={lang}
                    isPub
                    idx={i}
                    showAd={false}
                    dark={false}
                    onClick={() => onOpenPublicRecipe?.(r.id)}
                    onViewUser={null}
                    getRecipeTitleForLang={getRecipeTitleForLang}
                    themeDensity="feed"
                  />
                ))}
              </div>
            )}
          </div>
        )}
        {userPub.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: C.mu,
              padding: "28px 16px",
              fontSize: 14,
              background: C.card,
              border: `1px solid ${C.bd}`,
              borderRadius: 12,
              maxWidth: 440,
              margin: "0 auto",
            }}
          >
            {pl ? "Brak publicznych przepisów." : "No public recipes yet."}
          </div>
        ) : (
          <div style={{ marginBottom: 10 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 12,
              }}
            >
              <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, fontWeight: 600 }}>
                {pl ? "🍳 Wszystkie przepisy" : "🍳 All recipes"}
              </div>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                  color: C.mu,
                  fontFamily: FB,
                  cursor: "pointer",
                }}
              >
                <span style={{ whiteSpace: "nowrap" }}>{pl ? "Sortuj według" : "Sort by"}</span>
                <select
                  value={recipeSort}
                  onChange={(e) => setRecipeSort(e.target.value)}
                  aria-label={pl ? "Sortowanie listy przepisów" : "Recipe list sort order"}
                  style={{
                    minWidth: 200,
                    maxWidth: "min(56vw, 280px)",
                    padding: "8px 32px 8px 12px",
                    fontSize: 12,
                    fontFamily: FB,
                    fontWeight: 600,
                    color: C.tx,
                    background: C.card,
                    border: `1px solid ${C.bd}`,
                    borderRadius: 10,
                    cursor: "pointer",
                    outline: "none",
                    boxSizing: "border-box",
                    appearance: "none",
                    backgroundImage: `linear-gradient(45deg,transparent 50%,${C.mu} 50%),linear-gradient(135deg,${C.mu} 50%,transparent 50%)`,
                    backgroundPosition: "calc(100% - 18px) calc(50% + 3px),calc(100% - 13px) calc(50% + 3px)",
                    backgroundSize: "5px 5px,5px 5px",
                    backgroundRepeat: "no-repeat",
                  }}
                >
                  {RECIPE_SORT_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id === "newest"
                        ? pl
                          ? "Najnowsze"
                          : "Newest"
                        : id === "likes"
                          ? pl
                            ? "Najwięcej polubień"
                            : "Most likes"
                          : id === "rating"
                            ? pl
                              ? "Średnia ocena"
                              : "Highest rating"
                            : id === "popular_week"
                              ? pl
                                ? "Popularność (7 dni)"
                                : "Trending (7 days)"
                              : pl
                                ? "Popularność (30 dni)"
                                : "Trending (30 days)"}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
                gap: 12,
              }}
            >
              {sortedUserPub.map((r, i) => (
                <RCard
                  key={r.id}
                  C={C}
                  t={t}
                  r={r}
                  lang={lang}
                  isPub
                  idx={i}
                  showAd={false}
                  dark={false}
                  onClick={() => onOpenPublicRecipe?.(r.id)}
                  onViewUser={null}
                  getRecipeTitleForLang={getRecipeTitleForLang}
                  themeDensity="feed"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
