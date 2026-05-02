import { useEffect, useState } from "react";
import { FB, FT, ME, TIERS } from "../../constants.js";
import { getRecipeTitleForLang } from "../../lib/getRecipeTitleForLang.js";
import { normalizeExtUrl } from "../../lib/profilePageThemes.js";
import { saveScopedProfApp } from "../../lib/profileAppScopedStorage.js";
import { getProfileMeta, updateFollowRelation } from "../../services/profile.js";
import { avgR, normalizeProfileMeta } from "../../utils/coreHelpers.js";
import ProfileHeroCard from "./ProfileHeroCard.jsx";

/** Full-screen profile view for another user. */
export default function UserProfileFullView({
  C,
  lang,
  uid,
  username,
  pub,
  onClose,
  profData,
  sess,
  onOpenDMUser,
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
  const [remoteProf, setRemoteProf] = useState(() => normalizeProfileMeta(profData || {}));
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  useEffect(() => {
    let mounted = true;
    if (profData) {
      setRemoteProf(normalizeProfileMeta(profData));
      setLoadErr("");
      return () => {
        mounted = false;
      };
    }
    if (!uid) {
      setLoadErr(
        pl
          ? "Nie można otworzyć profilu bez identyfikatora użytkownika."
          : "Cannot open profile without user id."
      );
      return () => {
        mounted = false;
      };
    }
    setLoading(true);
    setLoadErr("");
    getProfileMeta(uid)
      .then((d) => {
        if (mounted) setRemoteProf(normalizeProfileMeta(d || {}));
      })
      .catch(() => {
        if (mounted)
          setLoadErr(pl ? "Nie udało się pobrać danych profilu." : "Could not fetch profile data.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [profData, uid, pl]);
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
  const socialLinks = normalizedProf.socialLinks || {};
  const socialItems = [
    socialLinks.instagram
      ? { id: "ig", label: "Instagram", icon: "📷", href: normalizeExtUrl(socialLinks.instagram) }
      : null,
    socialLinks.tiktok
      ? { id: "tt", label: "TikTok", icon: "🎵", href: normalizeExtUrl(socialLinks.tiktok) }
      : null,
    socialLinks.website
      ? {
          id: "web",
          label: pl ? "Strona" : "Website",
          icon: "🔗",
          href: normalizeExtUrl(socialLinks.website),
        }
      : null,
  ].filter(Boolean);
  const publicCollections = Array.isArray(normalizedProf.publicCollections)
    ? normalizedProf.publicCollections
    : [];
  const [followBusy, setFollowBusy] = useState(false);
  const isMe = sess?.id === uid;
  const isFollowing = Array.isArray(normalizedProf?.followers)
    ? normalizedProf.followers.includes(sess?.id)
    : false;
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
      const nextFollowers = Array.isArray(nextTargetMeta?.followers)
        ? nextTargetMeta.followers
        : [];
      setRemoteProf((prev) => normalizeProfileMeta({ ...prev, followers: nextFollowers }));
    } finally {
      setFollowBusy(false);
    }
  };
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.92)",
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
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
        <span style={{ fontFamily: FT, fontSize: 16, color: C.tx }}>
          {pl ? "Profil użytkownika" : "User Profile"}
        </span>
        {!isMe && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <button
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
              {followBusy
                ? pl
                  ? "..."
                  : "..."
                : isFollowing
                  ? pl
                    ? "✓ Obserwujesz"
                    : "✓ Following"
                  : pl
                    ? "＋ Obserwuj"
                    : "＋ Follow"}
            </button>
            <button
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
          </div>
        )}
      </div>
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          maxWidth: 820,
          margin: "0 auto",
          width: "100%",
        }}
      >
        {loading && (
          <div
            style={{
              background: `${C.bl}14`,
              border: `1px solid ${C.bl}33`,
              borderRadius: 9,
              padding: "9px 12px",
              color: C.bl,
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            ⏳ {pl ? "Ładowanie profilu..." : "Loading profile..."}
          </div>
        )}
        {!!loadErr && (
          <div
            style={{
              background: `${C.rd}14`,
              border: `1px solid ${C.rd}33`,
              borderRadius: 9,
              padding: "9px 12px",
              color: C.rd,
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            {loadErr}
          </div>
        )}
        <div style={{ marginBottom: 18 }}>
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
            stats={{ recipes: userPub.length, likes: totalLikes, rating: avgRating || "—" }}
          />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
            <span
              style={{
                fontSize: 11,
                color: C.mu,
                background: C.dim,
                border: `1px solid ${C.bd}`,
                borderRadius: 999,
                padding: "4px 10px",
              }}
            >
              👥 {followerCount} {pl ? "obserwujących" : "followers"}
            </span>
          </div>
          {socialItems.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 7,
                justifyContent: "center",
                marginTop: 9,
              }}
            >
              {socialItems.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: 11,
                    color: C.bl,
                    background: `${C.bl}12`,
                    border: `1px solid ${C.bl}33`,
                    borderRadius: 999,
                    padding: "4px 10px",
                    textDecoration: "none",
                  }}
                >
                  {s.icon} {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
        {(normalizedProf.featuredRecipeIds || []).length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, marginBottom: 8 }}>
              {pl ? "⭐ Wyróżnione przepisy" : "⭐ Featured recipes"}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))",
                gap: 10,
              }}
            >
              {(normalizedProf.featuredRecipeIds || [])
                .map((id) => userPub.find((r) => r.id === id))
                .filter(Boolean)
                .slice(0, 3 + Math.max(0, Number(normalizedProf.showcaseSlotsBonus || 0)))
                .map((r) => (
                  <div
                    key={r.id}
                    style={{
                      background: C.card,
                      border: `1px solid ${C.bd}`,
                      borderRadius: 10,
                      padding: "8px 10px",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 12,
                        color: C.tx,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {getRecipeTitleForLang(r, lang)}
                    </div>
                    <div style={{ fontSize: 10, color: C.mu, marginTop: 4 }}>
                      ⏱ {r.timeMinutes}m · ❤️ {r.likes?.length || 0} · ★ {avgR(r.ratings) || "—"}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
        {publicCollections.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, marginBottom: 8 }}>
              {pl ? "📚 Publiczne kolekcje" : "📚 Public collections"}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))",
                gap: 10,
              }}
            >
              {publicCollections.map((col) => {
                const recs = (col.recipeIds || [])
                  .map((id) => userPub.find((r) => r.id === id))
                  .filter(Boolean);
                return (
                  <div
                    key={col.id || col.name}
                    style={{
                      background: C.card,
                      border: `1px solid ${C.bd}`,
                      borderRadius: 10,
                      padding: "8px 10px",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 12,
                        color: C.tx,
                        marginBottom: 4,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {col.name || "Collection"}
                    </div>
                    {recs.length === 0 ? (
                      <div style={{ fontSize: 10, color: C.mu }}>
                        {pl
                          ? "Brak publicznych przepisów w kolekcji."
                          : "No public recipes in this collection."}
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {recs.slice(0, 3).map((r) => (
                          <div
                            key={r.id}
                            style={{
                              fontSize: 11,
                              color: C.tx,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            • {getRecipeTitleForLang(r, lang)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {userPub.length === 0 ? (
          <div style={{ textAlign: "center", color: C.mu, padding: 40, fontSize: 14 }}>
            {pl ? "Brak publicznych przepisów." : "No public recipes yet."}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
              gap: 12,
            }}
          >
            {userPub.map((r) => (
              <div
                key={r.id}
                style={{
                  background: C.card,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                {r.photo ? (
                  <img
                    src={r.photo}
                    alt=""
                    style={{ width: "100%", height: 110, objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      height: 60,
                      background: C.dim,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 32,
                    }}
                  >
                    {ME[r.meatType] || "🍽️"}
                  </div>
                )}
                <div style={{ padding: "10px 12px" }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      color: C.tx,
                      marginBottom: 4,
                      lineHeight: 1.3,
                    }}
                  >
                    {r.title}
                  </div>
                  <div style={{ fontSize: 11, color: C.mu }}>
                    ⏱{r.timeMinutes}m · ❤️{r.likes?.length || 0} · ★{avgR(r.ratings) || "—"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
