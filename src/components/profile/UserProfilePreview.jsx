import { useEffect, useMemo, useState } from "react";
import { FB, LEAGUES, LAYOUT, ME, TIERS } from "../../constants.js";
import { getScopedProfApp, saveScopedProfApp } from "../../lib/profileAppScopedStorage.js";
import {
  getProfileMeta,
  setBanStatus,
  setModerator,
  updateFollowRelation,
} from "../../services/profile.js";
import { createReport } from "../../services/social.js";
import { getReportsLocal, saveReportsLocal } from "../../lib/reportsLocal.js";
import { gId, getLeagueForLikes, normalizeProfileMeta } from "../../utils/coreHelpers.js";
import { getProfileShellChrome } from "../../lib/profileShellChrome.js";
import ProfileHeroCard from "./ProfileHeroCard.jsx";

/** Light popup when clicking user nick / avatar. */
export default function UserProfilePreview({
  C,
  lang,
  uid,
  username,
  pub,
  onClose,
  onViewFull,
  sess,
  onOpenDMUser,
  onShellToast,
}) {
  const userPub = pub.filter((r) => r.authorId === uid);
  const totalLikes = userPub.reduce((s, r) => s + (r.likes?.length || 0), 0);
  const avgRatingVals = userPub.flatMap((r) => Object.values(r.ratings || {}));
  const avgRating = avgRatingVals.length
    ? (avgRatingVals.reduce((a, b) => a + b, 0) / avgRatingVals.length).toFixed(1)
    : null;
  const remoteTier = userPub.find((r) => r.authorTier)?.authorTier || "free";
  const remoteTierMeta = TIERS[remoteTier] || TIERS.free;
  const displayTierLabel = remoteTier === "family" ? "" : remoteTierMeta.label;
  const pl = lang === "pl";
  const [remProf, setRemProf] = useState(() => normalizeProfileMeta({}));
  const [remLoading, setRemLoading] = useState(false);
  const [remErr, setRemErr] = useState("");
  const [reported, setReported] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);
  useEffect(() => {
    if (!profileMsg?.text) return;
    const to = setTimeout(() => setProfileMsg(null), 3000);
    return () => clearTimeout(to);
  }, [profileMsg]);
  useEffect(() => {
    let mounted = true;
    if (!uid) {
      setRemErr(pl ? "Brak identyfikatora użytkownika." : "Missing user id.");
      return;
    }
    setRemProf(normalizeProfileMeta({}));
    setReported(false);
    setRemLoading(true);
    setRemErr("");
    getProfileMeta(uid)
      .then((d) => {
        if (!mounted) return;
        const raw = d && typeof d === "object" ? d : {};
        const remote = normalizeProfileMeta(raw);
        if (sess?.id === uid) {
          const local = normalizeProfileMeta(getScopedProfApp(sess.id) || {});
          const srv = (k) => Object.prototype.hasOwnProperty.call(raw, k) && raw[k] != null && raw[k] !== "";
          setRemProf(
            normalizeProfileMeta({
              ...local,
              ...remote,
              profileTheme: srv("profileTheme") ? remote.profileTheme : local.profileTheme,
              frameStyle: srv("frameStyle") ? remote.frameStyle : local.frameStyle,
              accentStyle: srv("accentStyle") ? remote.accentStyle : local.accentStyle,
              profileEmblem: srv("profileEmblem") ? remote.profileEmblem : local.profileEmblem,
              color: srv("color") ? remote.color : local.color,
              animation: srv("animation") ? remote.animation : local.animation,
              avatar: srv("avatar") ? remote.avatar : local.avatar,
              bio: srv("bio") ? remote.bio : local.bio,
              proIntro: srv("proIntro") ? remote.proIntro : local.proIntro,
              socialLinks: { ...local.socialLinks, ...remote.socialLinks },
              followers: Array.isArray(remote.followers) ? remote.followers : local.followers,
            }),
          );
        } else {
          setRemProf(remote);
        }
      })
      .catch(() => {
        if (mounted) setRemErr(pl ? "Nie udało się załadować profilu." : "Could not load profile.");
      })
      .finally(() => {
        if (mounted) setRemLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [uid, pl, sess?.id]);
  const league = getLeagueForLikes(totalLikes, LEAGUES);
  const isMe = sess?.id === uid;
  const mods = () => {
    try {
      return JSON.parse(localStorage.getItem("kai_moderators") || "[]");
    } catch {
      return [];
    }
  };
  const viewerIsMod = sess && (mods().includes(sess.id) || sess.isAdmin);
  const viewerIsAdmin = !!sess?.isAdmin;
  const targetIsAdmin = !!remProf?.isAdmin;
  const [followBusy, setFollowBusy] = useState(false);
  const isFollowing = Array.isArray(remProf?.followers) ? remProf.followers.includes(sess?.id) : false;
  const followerCount = (remProf?.followers || []).length;
  const shell = useMemo(() => getProfileShellChrome(normalizeProfileMeta(remProf || {}), C), [remProf, C]);

  const toggleFollow = async () => {
    if (!sess?.id || !uid || sess.id === uid || followBusy) return;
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
      setRemProf((prev) => normalizeProfileMeta({ ...prev, followers: nextFollowers }));
      setProfileMsg({
        type: "ok",
        text: nextFollow
          ? pl
            ? "Obserwujesz tego użytkownika."
            : "Now following this user."
          : pl
            ? "Przestałeś obserwować."
            : "Unfollowed.",
      });
    } catch {
      setProfileMsg({
        type: "warn",
        text: pl ? "Nie udało się zapisać obserwowania." : "Could not save follow state.",
      });
    } finally {
      setFollowBusy(false);
    }
  };
  const doReport = async () => {
    if (reported) return;
    const payload = {
      type: "user",
      targetId: uid,
      targetName: username,
      reason: "User report",
      reporterId: sess?.id,
      reporterName: sess?.username,
    };
    try {
      const ok = await createReport(payload);
      if (!ok) {
        const rep = { id: gId(), ...payload, date: new Date().toISOString(), status: "pending" };
        saveReportsLocal([rep, ...getReportsLocal()]);
      }
    } catch {
      const rep = { id: gId(), ...payload, date: new Date().toISOString(), status: "pending" };
      saveReportsLocal([rep, ...getReportsLocal()]);
      setProfileMsg({
        type: "warn",
        text: pl ? "Zgłoszenie zapisane lokalnie (offline)." : "Report saved locally (offline).",
      });
    }
    setReported(true);
    if (!profileMsg?.text) setProfileMsg({ type: "ok", text: pl ? "Zgłoszenie wysłane." : "Report sent." });
  };
  const doBan = async () => {
    if (!window.confirm(`Zbanować użytkownika ${username}?`)) return;
    if (!uid) return;
    try {
      await setBanStatus(uid, true);
      setProfileMsg({ type: "ok", text: pl ? "Użytkownik został zablokowany." : "User has been banned." });
    } catch {
      setProfileMsg({ type: "warn", text: pl ? "Nie udało się zablokować użytkownika." : "Could not ban user." });
    }
  };
  const doKick = () =>
    setProfileMsg({
      type: "ok",
      text: pl ? `Wyrzucono ${username} z czatu (lokalnie).` : `Kicked ${username} from chat (local).`,
    });

  const backdropBg = shell.hasTheme
    ? `linear-gradient(rgba(0,0,0,0.72), rgba(0,0,0,0.88)), ${shell.pageTintSoft}`
    : "rgba(0,0,0,0.76)";
  const metaNorm = normalizeProfileMeta(remProf || {});
  const bioText = (metaNorm.bio || "").trim();
  const introText = (metaNorm.proIntro || "").trim();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: LAYOUT.profileOverlayZ,
        background: backdropBg,
        backdropFilter: "blur(6px)",
        paddingTop: "max(12px, env(safe-area-inset-top))",
        paddingBottom: "max(12px, env(safe-area-inset-bottom))",
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          background: shell.modalPanelBg,
          border: shell.modalPanelBorder,
          borderRadius: 16,
          padding: "16px",
          width: 420,
          maxWidth: "min(92vw, calc(100% - 24px))",
          maxHeight: "min(86vh, calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px))",
          overflowY: "auto",
          boxShadow: shell.modalPanelShadow,
          zIndex: LAYOUT.profileOverlayZ + 1,
          WebkitOverflowScrolling: "touch",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={pl ? "Zamknij" : "Close"}
          style={{ position: "absolute", top: 10, right: 12, background: "none", border: "none", color: C.mu, cursor: "pointer", fontSize: 18, lineHeight: 1 }}
        >
          ✕
        </button>
        {remLoading && (
          <div
            style={{
              background: `${C.bl}12`,
              border: `1px solid ${C.bl}33`,
              borderRadius: 8,
              padding: "8px 10px",
              fontSize: 12,
              color: C.bl,
              marginBottom: 10,
            }}
          >
            ⏳ {pl ? "Ładowanie profilu..." : "Loading profile..."}
          </div>
        )}
        {!!remErr && (
          <div
            style={{
              background: `${C.rd}12`,
              border: `1px solid ${C.rd}33`,
              borderRadius: 8,
              padding: "8px 10px",
              fontSize: 12,
              color: C.rd,
              marginBottom: 10,
            }}
          >
            {remErr}
          </div>
        )}
        {!remLoading && (
          <ProfileHeroCard
            C={C}
            lang={lang}
            username={username || "User"}
            profile={remProf}
            compact
            tierLabel={displayTierLabel}
            tierColor={remoteTierMeta.color}
            isAdmin={targetIsAdmin}
            isModerator={mods().includes(uid)}
            isFamily={remoteTier === "family"}
            stats={{ recipes: userPub.length, likes: totalLikes, rating: avgRating || "—" }}
          />
        )}
        {!remLoading && !remErr && (introText || bioText) && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 12px",
              background: shell.surfaceMuted,
              borderRadius: 10,
              border: `1px solid ${shell.hasTheme ? shell.accentBorder : C.bd}`,
            }}
          >
            {introText ? (
              <div style={{ fontSize: 11, color: C.am, fontWeight: 700, marginBottom: bioText ? 6 : 0, fontFamily: FB }}>{introText}</div>
            ) : null}
            {bioText ? (
              <div style={{ fontSize: 12, color: C.tx, lineHeight: 1.45, whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: FB }}>{bioText}</div>
            ) : null}
          </div>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 8,
            margin: "8px 0 12px",
            padding: shell.hasTheme ? "8px 10px" : 0,
            background: shell.hasTheme ? shell.surfaceMuted : "transparent",
            borderRadius: shell.hasTheme ? 10 : 0,
            border: shell.hasTheme ? `1px solid ${shell.accentBorder}` : "none",
          }}
        >
          <div style={{ fontSize: 12, color: league.color, fontWeight: 600 }}>
            {league.icon} {league.name[lang] || league.name.pl}
          </div>
          {!isMe && (
            <span style={{ fontSize: 10, background: `${C.bl}18`, color: C.bl, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>
              👥 {followerCount}
            </span>
          )}
          {targetIsAdmin && (
            <span style={{ fontSize: 10, background: `${C.rd}22`, color: C.rd, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>ADMIN</span>
          )}
          {remoteTier === "family" && !targetIsAdmin && (
            <span style={{ fontSize: 10, background: "#c084fc22", color: "#c084fc", borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>FAMILY</span>
          )}
          {remoteTier !== "family" && !targetIsAdmin && mods().includes(uid) && (
            <span style={{ fontSize: 10, background: `${C.am}22`, color: C.am, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>MOD</span>
          )}
        </div>
        {userPub.slice(0, 3).map((r) => (
          <div
            key={r.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "5px 8px",
              background: shell.surfaceMuted,
              borderRadius: 7,
              marginBottom: 4,
              border: `1px solid ${shell.hasTheme ? shell.accentBorder : C.bd}`,
            }}
          >
            <span style={{ fontSize: 15 }}>{ME[r.meatType] || "🍽️"}</span>
            <span style={{ fontSize: 12, color: C.tx, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</span>
            <span style={{ fontSize: 10, color: C.mu }}>❤️{r.likes?.length || 0}</span>
          </div>
        ))}
        {!userPub.length && (
          <div
            style={{
              fontSize: 12,
              color: C.mu,
              textAlign: "center",
              padding: shell.hasTheme ? "10px 8px" : "8px 0 2px",
              background: shell.hasTheme ? shell.surfaceMuted : "transparent",
              borderRadius: shell.hasTheme ? 8 : 0,
              border: shell.hasTheme ? `1px dashed ${shell.accentBorder}` : "none",
            }}
          >
            {pl ? "Brak publicznych przepisów." : "No public recipes yet."}
          </div>
        )}
        <button
          onClick={() => onViewFull && onViewFull()}
          disabled={!uid}
          style={{
            width: "100%",
            marginTop: 10,
            background: uid ? shell.primaryCtaBg : C.dim,
            color: uid ? C.am : C.mu,
            border: uid ? shell.primaryCtaBorder : `1px solid ${C.bd}`,
            borderRadius: 9,
            padding: "8px",
            cursor: uid ? "pointer" : "not-allowed",
            fontWeight: 700,
            fontSize: 13,
            fontFamily: FB,
          }}
        >
          {pl ? "Pełny profil →" : "Full profile →"}
        </button>
        {sess && !isMe && (
          <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 5 }}>
            {!!profileMsg?.text && (
              <div
                style={{
                  fontSize: 11,
                  borderRadius: 7,
                  padding: "6px 8px",
                  background: profileMsg.type === "ok" ? `${C.gr}14` : `${C.mu}18`,
                  color: profileMsg.type === "ok" ? C.gr : C.mu,
                  border: `1px solid ${profileMsg.type === "ok" ? C.gr : C.mu}33`,
                }}
              >
                {profileMsg.text}
              </div>
            )}
            <button
              onClick={toggleFollow}
              disabled={followBusy}
              style={{
                width: "100%",
                background: isFollowing ? `${C.gr}14` : `${C.am}16`,
                color: isFollowing ? C.gr : C.am,
                border: `1px solid ${isFollowing ? C.gr + "44" : C.am + "44"}`,
                borderRadius: 8,
                padding: "6px",
                cursor: followBusy ? "not-allowed" : "pointer",
                fontSize: 12,
                fontFamily: FB,
                fontWeight: 700,
                opacity: followBusy ? 0.7 : 1,
              }}
            >
              {followBusy ? (pl ? "Zapisywanie..." : "Saving...") : isFollowing ? (pl ? "✓ Obserwujesz" : "✓ Following") : pl ? "＋ Obserwuj" : "＋ Follow"}
            </button>
            <button
              onClick={() => {
                onOpenDMUser &&
                  onOpenDMUser({
                    id: uid,
                    username,
                    starterText: pl
                      ? "Hej! Wpadłem na Twój profil i chętnie pogadam o przepisach 👋"
                      : "Hey! I found your profile and would love to chat about recipes 👋",
                  });
                setProfileMsg({ type: "ok", text: pl ? "Otwieram rozmowę PW." : "Opening DM." });
              }}
              style={{
                width: "100%",
                background: `${C.bl}14`,
                color: C.bl,
                border: `1px solid ${C.bl}33`,
                borderRadius: 8,
                padding: "6px",
                cursor: "pointer",
                fontSize: 12,
                fontFamily: FB,
                fontWeight: 600,
              }}
            >
              {pl ? "✉️ Napisz PW" : "✉️ Send DM"}
            </button>
            {!viewerIsMod && (
              <button
                onClick={doReport}
                style={{
                  width: "100%",
                  background: reported ? `${C.gr}18` : `${C.rd}12`,
                  color: reported ? C.gr : C.rd,
                  border: `1px solid ${reported ? C.gr + "44" : C.rd + "33"}`,
                  borderRadius: 8,
                  padding: "6px",
                  cursor: reported ? "default" : "pointer",
                  fontSize: 12,
                  fontFamily: FB,
                  fontWeight: 600,
                }}
              >
                {reported ? (pl ? "✓ Zgłoszono" : "✓ Reported") : pl ? "🚩 Zgłoś użytkownika" : "🚩 Report user"}
              </button>
            )}
            {viewerIsMod && !viewerIsAdmin && (
              <>
                <div style={{ fontSize: 10, color: C.am, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>
                  🛡️ {pl ? "Opcje moderatora" : "Moderator actions"}
                </div>
                <div style={{ display: "flex", gap: 5 }}>
                  <button
                    onClick={doReport}
                    style={{ flex: 1, background: `${C.rd}12`, color: C.rd, border: `1px solid ${C.rd}33`, borderRadius: 7, padding: "5px", cursor: "pointer", fontSize: 11, fontFamily: FB }}
                  >
                    {pl ? "🚩 Zgłoś" : "🚩 Report"}
                  </button>
                  <button
                    onClick={doKick}
                    style={{ flex: 1, background: `${C.am}12`, color: C.am, border: `1px solid ${C.am}33`, borderRadius: 7, padding: "5px", cursor: "pointer", fontSize: 11, fontFamily: FB }}
                  >
                    {pl ? "👢 Kick" : "👢 Kick"}
                  </button>
                  <button
                    onClick={doBan}
                    style={{ flex: 1, background: `${C.rd}18`, color: C.rd, border: `1px solid ${C.rd}44`, borderRadius: 7, padding: "5px", cursor: "pointer", fontSize: 11, fontFamily: FB }}
                  >
                    {pl ? "🔨 Ban" : "🔨 Ban"}
                  </button>
                </div>
              </>
            )}
            {viewerIsAdmin && (
              <>
                <div style={{ fontSize: 10, color: C.rd, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>
                  ⚙️ {pl ? "Panel admina" : "Admin panel"}
                </div>
                <div style={{ display: "flex", gap: 5 }}>
                  <button
                    onClick={doKick}
                    style={{ flex: 1, background: `${C.am}12`, color: C.am, border: `1px solid ${C.am}33`, borderRadius: 7, padding: "5px", cursor: "pointer", fontSize: 11, fontFamily: FB }}
                  >
                    {pl ? "👢 Kick" : "👢 Kick"}
                  </button>
                  <button
                    onClick={doBan}
                    style={{ flex: 1, background: `${C.rd}18`, color: C.rd, border: `1px solid ${C.rd}44`, borderRadius: 7, padding: "5px", cursor: "pointer", fontSize: 11, fontFamily: FB }}
                  >
                    {pl ? "🔨 Ban" : "🔨 Ban"}
                  </button>
                </div>
                <button
                  onClick={async () => {
                    const enabled = !mods().includes(uid);
                    try {
                      await setModerator(uid, enabled);
                    } catch {
                      /* ignore */
                    }
                    const m = mods();
                    const next = enabled ? [...m, uid] : m.filter((x) => x !== uid);
                    localStorage.setItem("kai_moderators", JSON.stringify(next));
                    onShellToast?.({
                      type: "ok",
                      text: next.includes(uid)
                        ? pl
                          ? `${username} jest teraz moderatorem.`
                          : `${username} is now a moderator.`
                        : pl
                          ? `${username} nie jest już moderatorem.`
                          : `${username} is no longer a moderator.`,
                    });
                  }}
                  style={{
                    width: "100%",
                    background: `${C.pu}12`,
                    color: C.pu,
                    border: `1px solid ${C.pu}33`,
                    borderRadius: 7,
                    padding: "5px",
                    cursor: "pointer",
                    fontSize: 11,
                    fontFamily: FB,
                    fontWeight: 600,
                  }}
                >
                  {mods().includes(uid) ? (pl ? "🛡️ Usuń moderatora" : "🛡️ Remove mod") : pl ? "🛡️ Nadaj moderatora" : "🛡️ Make mod"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
