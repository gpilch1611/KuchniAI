import { useEffect, useState } from "react";
import { FB, LAYOUT, TIERS } from "../../constants.js";
import { getScopedProfApp, saveScopedProfApp } from "../../lib/profileAppScopedStorage.js";
import {
  getProfileMeta,
  setBanStatus,
  setModerator,
  updateFollowRelation,
} from "../../services/profile.js";
import {
  createReport,
  getFriendStatusWith,
  respondFriendRequest,
  sendFriendRequest,
} from "../../services/social.js";
import { getReportsLocal, saveReportsLocal } from "../../lib/reportsLocal.js";
import { gId, normalizeProfileMeta } from "../../utils/coreHelpers.js";
import { debugAgentLog } from "../../lib/debugAgentLog.js";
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
          // #region agent log
          debugAgentLog({ location: 'UserProfilePreview.jsx:getProfileMeta', message: 'other_user', data: { uid, sessId: sess?.id, theme: remote.profileTheme, keyCount: Object.keys(raw || {}).length }, hypothesisId: 'H3' });
          // #endregion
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
  const [friendStatus, setFriendStatus] = useState({
    outgoing_pending: false,
    incoming_pending: false,
    friends: false,
  });
  const [friendBusy, setFriendBusy] = useState(false);
  const isFollowing = Array.isArray(remProf?.followers) ? remProf.followers.includes(sess?.id) : false;

  useEffect(() => {
    if (!sess?.id || !uid || sess.id === uid) {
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

  const onSendFriend = async () => {
    if (!sess?.id || !uid || friendBusy || isMe) return;
    setFriendBusy(true);
    try {
      await sendFriendRequest(uid);
      setFriendStatus((prev) => ({ ...prev, outgoing_pending: true }));
      setProfileMsg({ type: "ok", text: pl ? "Zaproszenie wysłane." : "Friend request sent." });
    } catch (e) {
      const c = e?.code;
      if (c === "friend_blocked")
        setProfileMsg({ type: "warn", text: pl ? "Nie możesz wysłać zaproszenia (blokada)." : "Cannot send request (blocked)." });
      else if (c === "already_friends")
        setProfileMsg({ type: "ok", text: pl ? "Już jesteście znajomymi." : "Already friends." });
      else if (c === "incoming_pending_respond_first")
        setProfileMsg({
          type: "warn",
          text: pl
            ? "Ta osoba zaprosiła Cię wcześniej — zaakceptuj lub odrzuć zaproszenie."
            : "They already sent you a request — accept or decline first.",
        });
      else setProfileMsg({ type: "warn", text: pl ? "Nie udało się wysłać zaproszenia." : "Could not send friend request." });
    } finally {
      setFriendBusy(false);
    }
  };

  const onRespondFriend = async (accept) => {
    if (!sess?.id || !uid || friendBusy || isMe) return;
    setFriendBusy(true);
    try {
      await respondFriendRequest(uid, accept);
      setFriendStatus({
        outgoing_pending: false,
        incoming_pending: false,
        friends: !!accept,
      });
      setProfileMsg({
        type: "ok",
        text: accept ? (pl ? "Jesteście teraz znajomymi!" : "You are now friends.") : pl ? "Zaproszenie odrzucone." : "Request declined.",
      });
    } catch {
      setProfileMsg({ type: "warn", text: pl ? "Nie udało się przetworzyć zaproszenia." : "Could not process friend request." });
    } finally {
      setFriendBusy(false);
    }
  };

  const profileHeroActions =
    sess && !isMe ? (
      <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%", alignItems: "stretch" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
          <button
            type="button"
            onClick={toggleFollow}
            disabled={followBusy}
            style={{
              flex: "1 1 120px",
              minWidth: 0,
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
            {followBusy ? (pl ? "…" : "…") : isFollowing ? (pl ? "✓ Obserwujesz" : "✓ Following") : pl ? "＋ Obserwuj" : "＋ Follow"}
          </button>
          <button
            type="button"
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
              flex: "1 1 120px",
              minWidth: 0,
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
            {pl ? "✉️ PW" : "✉️ DM"}
          </button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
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
                textAlign: "center",
                width: "100%",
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
                  flex: 1,
                  background: `${C.gr}18`,
                  color: C.gr,
                  border: `1px solid ${C.gr}44`,
                  borderRadius: 8,
                  padding: "6px",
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
                  flex: 1,
                  background: `${C.mu}18`,
                  color: C.mu,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 8,
                  padding: "6px",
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
            <span style={{ fontSize: 12, fontWeight: 600, fontFamily: FB, color: C.mu, padding: "6px", textAlign: "center", width: "100%" }}>
              {pl ? "Zaproszenie wysłane" : "Request pending"}
            </span>
          ) : (
            <button
              type="button"
              onClick={onSendFriend}
              disabled={friendBusy}
              style={{
                width: "100%",
                background: `${C.pu}18`,
                color: C.pu,
                border: `1px solid ${C.pu}44`,
                borderRadius: 8,
                padding: "6px",
                cursor: friendBusy ? "not-allowed" : "pointer",
                fontWeight: 700,
                fontSize: 12,
                fontFamily: FB,
              }}
            >
              {friendBusy ? "…" : pl ? "＋ Znajomy" : "＋ Add friend"}
            </button>
          )}
        </div>
      </div>
    ) : null;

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

  const backdropBg = "rgba(0,0,0,0.76)";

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
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 16,
          padding: "16px",
          width: 420,
          maxWidth: "min(92vw, calc(100% - 24px))",
          maxHeight: "min(86vh, calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px))",
          overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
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
            followerCount={(remProf?.followers || []).length}
            stats={{ recipes: userPub.length, likes: totalLikes, rating: avgRating || "—" }}
            heroActions={profileHeroActions}
          />
        )}
        <button
          onClick={() => onViewFull && onViewFull()}
          disabled={!uid}
          style={{
            width: "100%",
            marginTop: 10,
            background: uid ? `${C.am}18` : C.dim,
            color: uid ? C.am : C.mu,
            border: uid ? `1px solid ${C.am}44` : `1px solid ${C.bd}`,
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
